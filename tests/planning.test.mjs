import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { api } from "../src/api.js";
import { readPlan } from "../src/planning.js";
import { ideas, status } from "../src/briefs.js";
const task = (id, dependsOn = [], assignee = "claude") => ({
  id,
  title: id,
  description: "Prepare " + id,
  completion: "Reviewed",
  assignee,
  dependsOn,
});
test("accepts unordered dependencies and rejects invalid plans", () => {
  assert.equal(readPlan([task("b", ["a"]), task("a")]).length, 2);
  for (const plan of [
    [],
    [task("a", ["b"])],
    [task("a"), task("a")],
    [task("a", ["b"]), task("b", ["a"])],
    [task("a", [], "unknown")],
    [{ ...task("a"), title: null }],
  ])
    assert.throws(() => readPlan(plan));
});
function session(model, overrides = {}) {
  const db = new DatabaseSync(":memory:");
  const env = {
    ...overrides,
    localClaude: async (prompt) => JSON.stringify(await model(prompt)),
    DB: {
      prepare(sql) {
        const stmt = db.prepare(sql);
        return {
          bind(...args) {
            return {
              first: () => stmt.get(...args),
              run: () => ({ meta: stmt.run(...args) }),
            };
          },
          run: () => stmt.run(),
        };
      },
    },
  };
  let cookie = "",
    version = 0;
  const call = async (action, data = {}, code = 200) => {
    const r = await api(
      new Request("http://localhost/api/run", {
        method: action ? "POST" : "GET",
        headers: { cookie, "content-type": "application/json" },
        body: action ? JSON.stringify({ action, version, ...data }) : undefined,
      }),
      env,
    );
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    const body = await r.json();
    assert.equal(r.status, code, body.error);
    if (r.ok) {
      version = body.version;
      call.orders = body.orders || [];
    }
    return body.workspace;
  };
  return call;
}
async function until(call, check) {
  for (let i = 0; i < 80; i++) {
    const w = await call();
    if (check(w)) return w;
    await new Promise((r) => setTimeout(r, 5));
  }
  assert.fail("Timed out waiting for workspace");
}
test("live planning requires text titles and distinguishes interrupted responses from invalid tasks", async (t) => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (_, options) => {
    requests.push(JSON.parse(options.body));
    if (requests.length === 1)
      return new Response(null, {
        status: 429,
        headers: { "retry-after": "60" },
      });
    if (requests.length <= 3)
      return Response.json({ stop_reason: "max_tokens" });
    const tasks = [task("photo", [], "owner"), task("copy", ["photo"])];
    return Response.json({
      content: [{ type: "text", text: JSON.stringify({ tasks }) }],
    });
  });
  const call = session(null, { ANTHROPIC_API_KEY: "test" });
  await call();
  await call("choose", { idea: "studio" });
  await call("plan");
  assert.match((await until(call, (w) => w.error)).error, /429/);
  const format = requests[0].output_config.format;
  assert.equal(format.type, "json_schema");
  const row = format.schema.properties.tasks.items;
  assert.ok(row.required.includes("title"));
  assert.equal(row.properties.title.type, "string");
  await call("plan");
  assert.match((await until(call, (w) => w.error)).error, /cut off/);
  await call("plan");
  assert.equal((await until(call, (w) => w.tasks)).tasks.length, 2);
});
test("parallel drafts merge, wait for review and use recorded decisions downstream", async () => {
  const pending = [],
    prompts = [];
  const call = session(async (prompt) => {
    if (prompt.startsWith("Plan"))
      return {
        tasks: [task("a"), task("b"), task("c", ["a", "b"]), task("d", ["c"])],
      };
    prompts.push(prompt);
    return new Promise((resolve) => pending.push(resolve));
  });
  await call();
  await call("choose", { idea: "studio" });
  await call("plan");
  await until(call, (w) => pending.length === 2 && w.tasks[1].running);
  pending[1]({ draft: "second" });
  await until(call, (w) => w.tasks[1].output);
  pending[0]({ draft: "first" });
  let w = await until(call, (w) => w.tasks[0].output);
  assert.equal(w.tasks[1].output, "second");
  assert.equal(status(w.tasks[2], w.tasks), "Waiting");
  await call("finish", { id: "c" }, 400);
  await call("finish", { id: "a", result: "Use cream wool" });
  await call("finish", { id: "b" });
  await until(call, () => pending.length === 3);
  assert.match(prompts[2], /Use cream wool/);
  pending[2]({ draft: "combined" });
  await until(call, (w) => w.tasks[2].output);
  await call("finish", { id: "c" });
  await until(call, () => pending.length === 4);
  pending[3]({ draft: "automatic" });
  await until(call, (w) => w.tasks[3].output === "automatic");
});
test("brief edits reach planning, conversations remain scoped, malformed plans can retry", async () => {
  const brief = { ...ideas.studio, limits: "Eight hours" };
  let attempts = 0;
  const call = session((prompt) => {
    if (prompt.startsWith("Plan")) {
      assert.match(prompt, /Eight hours/);
      return {
        tasks: attempts++
          ? [task("brief", [], "owner")]
          : [task("a", ["missing"])],
      };
    }
    return { reply: "OK", changes: { limits: brief.limits } };
  });
  await call();
  await call("choose", { idea: "studio" });
  await call("chat", { thread: "brief", message: "Eight hours please" });
  await call("plan");
  await until(call, (w) => w.error);
  await call("plan");
  await until(call, (w) => w.tasks);
  const w = await call("chat", { thread: "task:brief", message: "Help" });
  assert.equal(w.threads.brief.length, 2);
  assert.equal(w.threads["task:brief"].length, 2);
  assert.equal(w.approved.limits, "Eight hours");
  await call("chat", { thread: "task:unknown", message: "Help" }, 400);
});

test("a large plan starts every eligible draft and preserves simultaneous results", async () => {
  const tasks = Array.from({ length: 24 }, (_, i) => task("item-" + i));
  const call = session((prompt) =>
    prompt.startsWith("Plan") ? { tasks } : { draft: "Ready to review" },
  );
  await call();
  await call("choose", { idea: "studio" });
  await call("plan");
  const w = await until(call, (w) => w.tasks?.every((t) => t.output));
  assert.equal(w.tasks.length, 24);
});
test("chat merges just the changed brief fields, including from main, and reports only saved edits", async () => {
  const call = session((prompt) => ({
    reply: "OK",
    changes: prompt.includes("A hypothetical question")
      ? {}
      : { goal: "Earn $1,000 per month." },
  }));
  await call();
  await call("choose", { idea: "studio" });
  const w = await call("chat", {
    thread: "main",
    message: "Update the brief goal",
  });
  assert.deepEqual(w.brief, {
    ...ideas.studio,
    goal: "Earn $1,000 per month.",
  });
  assert.deepEqual(w.threads.main.at(-1).changedFields, ["goal"]);
  const same = await call("chat", {
    thread: "brief",
    message: "A hypothetical question",
  });
  assert.equal(same.threads.brief.at(-1).updated, false);
});

test("owner chat carries corrections forward only on completion, while private decisions unlock work without sign-off", async () => {
  let openings = 0;
  const call = session((prompt) => {
    if (prompt.startsWith("Plan"))
      return {
        tasks: [
          task("offering", [], "owner"),
          { ...task("channel"), internal: true },
          { ...task("copy", ["offering", "channel"]), internal: true },
          task("permission", ["copy"], "owner"),
          { ...task("publish", ["permission"]), internal: false },
        ],
      };
    if (prompt.startsWith("Open a conversation")) {
      openings++;
      return { question: "Which sweater would you enjoy making?" };
    }
    if (prompt.startsWith("You are Claude"))
      return {
        reply: "Got it.",
        notes: prompt.includes("Actually cream") ? "Cream only" : "Rust only",
      };
    if (prompt.includes('"id":"copy","title":"copy","description"')) {
      assert.match(prompt, /Cream only/);
      assert.match(prompt, /Use the local knitting circle/);
    }
    return {
      draft: "Prepared",
      decision: "Use the local knitting circle",
      complete: true,
    };
  });
  await call();
  await call("choose", { idea: "studio" });
  await call("plan");
  await until(call, (w) => w.tasks?.[1].automatic);
  await call("openTask", { id: "permission" }, 400);
  await call("openTask", { id: "offering" });
  await call("openTask", { id: "offering" });
  assert.equal(openings, 1);
  await call("chat", { thread: "task:offering", message: "Rust" });
  let w = await call("chat", {
    thread: "task:offering",
    message: "Actually cream",
  });
  assert.equal(w.tasks[0].done, undefined);
  assert.equal(status(w.tasks[2], w.tasks), "Waiting");
  await call("finish", { id: "offering" });
  w = await until(call, (w) => w.tasks[2].automatic);
  assert.equal(w.tasks[0].result, "Cream only");
  assert.equal(status(w.tasks[3], w.tasks), "Ready");
  assert.equal(w.tasks[4].output, undefined);
  await call("finish", { id: "permission" });
  w = await until(call, (w) => w.tasks[4].output);
  assert.equal(w.tasks[4].done, undefined);
  await call("chat", { thread: "task:offering", message: "late" }, 400);
});
test("trying a new plan keeps the brief and restores the original task conversation", async () => {
  let plans = 0;
  const call = session((prompt) =>
    prompt.startsWith("Plan")
      ? { tasks: [task("ask-" + ++plans, [], "owner")] }
      : { question: "What would you like to make?" },
  );
  await call();
  await call("choose", { idea: "studio" });
  await call("plan");
  await until(call, (w) => w.tasks);
  await call("openTask", { id: "ask-1" });
  await call("replan");
  let w = await until(call, (w) => w.tasks);
  assert.deepEqual(w.brief, ideas.studio);
  assert.equal(w.tasks[0].id, "ask-2");
  assert.equal(w.threads["task:ask-1"], undefined);
  w = await call("restorePlan", { index: 0 });
  assert.equal(w.tasks[0].id, "ask-1");
  assert.match(w.threads["task:ask-1"][0].text, /make/);
  w = await call("restorePlan", { index: 0 });
  assert.equal(w.tasks[0].id, "ask-2");
});
test("orders require an explicit confirmation and repeated confirmation is idempotent", async () => {
  const call = session((prompt) =>
    prompt.startsWith("Plan")
      ? { tasks: [task("make", [], "owner")] }
      : {
          reply: "Check the details",
          order: { customer: "Wayne", item: "Cream sweater" },
        },
  );
  await call();
  await call("choose", { idea: "studio" });
  await call("plan");
  await until(call, (w) => w.tasks);
  const w = await call("chat", {
    thread: "main",
    message: "Wayne ordered a cream sweater",
  });
  const id = w.threads.main.at(-1).order.id;
  assert.equal(call.orders.length, 0);
  await call("recordOrder", { thread: "main", id: "unknown" }, 400);
  await call("recordOrder", { thread: "main", id });
  await call("recordOrder", { thread: "main", id });
  assert.equal(call.orders.length, 1);
  assert.equal(call.orders[0].customer, "Wayne");
  await call("replan");
  assert.equal(call.orders.length, 1);
});
test("the knitwear brief retains photos and details, gates approval, and isolates change previews", async () => {
  const call = session((prompt) => {
    if (Array.isArray(prompt)) prompt = prompt.at(-1).text;
    if (prompt.startsWith("Respond briefly")) {
      if (!prompt.includes('"message":"yes"'))
        return { reply: "Try forest green?", revise: false };
      assert.match(prompt, /Try forest green/);
      return {
        reply: "Updated",
        revise: true,
        brand: {
          name: "Ignore this rename",
          approved: false,
          ink: "#111111",
          paper: "#ffffff",
          accent: "#276445",
          story: "Forest green",
        },
      };
    }
    if (prompt.startsWith("Explore"))
      return {
        impact: "Delay",
        actions: ["Adjust dates"],
        owner: "Confirm return",
      };
    if (prompt.startsWith("Plan"))
      return { strategy: "Local knitwear", extra: [] };
    if (prompt.startsWith("Design"))
      return {
        name: "Fern",
        tagline: "Slow",
        ink: "#111111",
        paper: "#ffffff",
        accent: "#008800",
        style: "serif",
        mark: "loop",
        story: "Natural",
      };
    if (prompt.startsWith("Choose"))
      return {
        reason: "Time",
        products: [{ name: "Crew", price: 255, copy: "Soft", photo: "0" }],
      };
    if (prompt.startsWith("Write the public"))
      return { headline: "Fern", intro: "Knitwear" };
    if (prompt.startsWith("Write distinct"))
      return {
        post: "Fern",
        headline: "Knitwear",
        ad: "Open",
        audience: "Local",
      };
    if (prompt.startsWith("Return")) return { text: "One parcel" };
    return {
      reply: "Saved",
      details: prompt.includes("new pace")
        ? "Eight hours"
        : "Twelve hours per sweater",
      edits: [],
    };
  });
  await call();
  await call("choose", { idea: "studio", journey: true });
  await call("chat", { thread: "brief", message: "My sweater", image: "YWJj" });
  const brief = await call();
  assert.equal(brief.photos.length, 1);
  assert.match(brief.details, /Twelve/);
  await call("plan");
  const w = await until(
    call,
    (x) => x.tasks?.filter((t) => t.done).length === 3,
  );
  assert.equal(w.approvedDetails, brief.details);
  await call("finish", { id: "approve", approve: true }, 400);
  await call("finish", { id: "identity" }, 400);
  await call("finish", { id: "domain", approve: true }, 400);
  await call("exploreChange", { change: "Vacation" });
  assert.deepEqual(await call(), w);
  await call("chat", { thread: "brief", message: "new pace" });
  assert.equal((await call()).changed, true);
  await call("finish", { id: "identity", approve: true }, 400);
  await call("keepPlan");
  assert.equal((await call()).details, brief.details);
  await call("finish", { id: "identity", approve: true });
  await until(call, (w) => w.assets.site && w.assets.creative);
  const thread = "task:brand";
  const discussion = await call("chat", {
    thread,
    message: "What color would you suggest?",
  });
  assert.equal(discussion.assets.brand.accent, "#008800");
  const changed = await call("chat", { thread, message: "yes" });
  assert.deepEqual(changed.assets.brand, {
    ...discussion.assets.brand,
    accent: "#276445",
    story: "Forest green",
  });
  assert.equal(changed.assets.brand.approved, true);
  assert.deepEqual(changed.threads[thread].at(-1).palette, [
    "#111111",
    "#ffffff",
    "#276445",
  ]);
  assert.equal(changed.tasks.length, discussion.tasks.length);
  assert.equal(changed.live, discussion.live);
});
test("a failed sizing task uses task chat on retry and keeps a detailed guide", async () => {
  let attempts = 0,
    retryPrompt;
  const call = session((prompt) => {
    if (prompt.startsWith("Plan"))
      return {
        strategy: "One sweater",
        extra: [
          {
            title: "Sizing guide",
            description: "Prepare measurements",
            feeds: "collection",
          },
        ],
      };
    if (prompt.startsWith("Do the requested")) {
      if (!attempts++)
        throw Object.assign(Error("private detail"), { status: 529 });
      retryPrompt = prompt;
      return { text: "Chest 22 inches. " + "Sizing notes. ".repeat(140) };
    }
    if (prompt.includes("Answer the owner"))
      return { reply: "Recorded", edits: [] };
    return new Promise(() => {});
  });
  await call();
  await call("choose", { idea: "studio", journey: true });
  await call("plan");
  const find = (w) => w.tasks?.find((t) => t.id === "prep-0");
  const failed = find(await until(call, (w) => find(w)?.error));
  assert.match(failed.error, /529/);
  assert.doesNotMatch(failed.error, /private detail/);
  await call("chat", { thread: "task:prep-0", message: "Chest 22 inches" });
  await call("draft", { id: failed.id });
  const done = find(await until(call, (w) => find(w)?.done));
  assert.match(retryPrompt, /Chest 22 inches/);
  assert.ok(done.output.length > 1500);
  assert.equal(done.error, null);
});
test("temporary Claude overload retries generation once and saves one chat turn", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () =>
    ++calls === 1
      ? new Response(null, { status: 529, headers: { "retry-after": "0" } })
      : Response.json({
          content: [
            {
              type: "text",
              text: JSON.stringify({ reply: "Hello", edits: [] }),
            },
          ],
        }),
  );
  const call = session(null, { ANTHROPIC_API_KEY: "test" });
  await call();
  await call("choose", { idea: "studio", journey: true });
  const w = await call("chat", { thread: "main", message: "Hello" });
  assert.equal(calls, 2);
  assert.equal(w.threads.main.length, 2);
});

test("packaging accepts a detailed supply list and requests structured text", async () => {
  const { createWork } = await import("../src/launch.js");
  const text = "One box, tissue, and care instructions. ".repeat(50);
  const result = await createWork(
    { assets: {}, tasks: [] },
    { id: "pack" },
    async (_, image, schema) => {
      assert.deepEqual(schema.required, ["text"]);
      return { text };
    },
  );
  assert.equal(result.text, text.trim());
});

const longText =
  "A detailed note about this piece. ".repeat(420) + "Final decision.";

test("long messages, replies, details and brief edits survive reload intact", async () => {
  const call = session(() => ({
    reply: longText,
    details: longText,
    edits: [{ field: "limits", value: longText }],
  }));
  await call();
  await call("choose", { idea: "studio", journey: true });
  await call("chat", { thread: "brief", message: longText });
  const w = await call();
  assert.equal(w.brief.limits, longText);
  assert.equal(w.details, longText);
  assert.deepEqual(
    w.threads.brief.slice(-2).map((m) => m.text),
    [longText, longText],
  );
});

test("long plans, drafts and decisions reach dependent tasks in full", async () => {
  let downstream;
  const call = session((prompt) => {
    if (prompt.startsWith("Plan"))
      return {
        tasks: [
          {
            ...task("first"),
            title: longText,
            description: longText,
            completion: longText,
          },
          task("second", ["first"]),
        ],
      };
    if (
      prompt.includes('"id":"first","title"') &&
      prompt.includes("Approved final wording")
    )
      downstream = prompt;
    return { draft: longText };
  });
  await call();
  await call("choose", { idea: "studio" });
  await call("plan");
  const w = await until(call, (w) => w.tasks?.[0].output);
  assert.equal(w.tasks[0].output, longText);
  await call("finish", {
    id: "first",
    result: longText + " Approved final wording",
  });
  const ready = await until(call, (w) => w.tasks[1].output);
  assert.equal(ready.tasks[0].result, longText + " Approved final wording");
  assert.ok(downstream.includes(longText + " Approved final wording"));
});

test("long launch content survives validation while blank text is still rejected", async () => {
  const { launchPlan, createWork, validateBrand } =
    await import("../src/launch.js");
  const w = { assets: {}, threads: {} };
  const p = await launchPlan(w, async () => ({
    strategy: longText,
    extra: [{ title: longText, description: longText }],
  }));
  assert.equal(p.strategy, longText);
  assert.equal(p.tasks.at(-1).description, longText);
  const brand = {
    name: longText,
    tagline: longText,
    story: longText,
    ink: "#123456",
    paper: "#ffffff",
    accent: "#442211",
    style: "serif",
    mark: "loop",
  };
  assert.deepEqual(validateBrand(brand), brand);
  assert.throws(() => validateBrand({ ...brand, story: "  " }));
  for (const [id, value] of Object.entries({
    pack: { text: longText },
    site: { headline: longText, intro: longText },
    creative: {
      post: longText,
      ad: longText,
      headline: longText,
      audience: longText,
    },
    collection: {
      reason: longText,
      products: [
        { name: longText, copy: longText, price: 300, photo: "cream" },
      ],
    },
  }))
    assert.deepEqual(await createWork(w, { id }, async () => value), value);
});

test("a cut-off answer gets one compact retry and saves only the complete turn", async (t) => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (_, options) => {
    requests.push(JSON.parse(options.body));
    return requests.length === 1
      ? Response.json({
          stop_reason: "max_tokens",
          content: [{ type: "text", text: '{"reply":"partial' }],
        })
      : Response.json({
          content: [
            {
              type: "text",
              text: JSON.stringify({ reply: "Complete", edits: [] }),
            },
          ],
        });
  });
  const call = session(null, { ANTHROPIC_API_KEY: "test" });
  await call();
  await call("choose", { idea: "studio", journey: true });
  const w = await call("chat", { thread: "main", message: "Help" });
  assert.equal(requests.length, 2);
  assert.match(requests[1].system, /compact|concise/);
  assert.deepEqual(requests[1].messages, requests[0].messages);
  assert.deepEqual(
    w.threads.main.map((m) => m.text),
    ["Help", "Complete"],
  );
});
