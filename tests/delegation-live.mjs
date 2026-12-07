// Uses the configured Claude API in a fresh browser session.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.TEST_URL;
if (!base) throw Error("Set TEST_URL to an API-enabled local preview");
const b = await chromium.launch();
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(200000);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const read = async () =>
    (await (await p.request.get(new URL("/api/run", base).href)).json())
      .workspace;
  await p.goto(new URL("/?planner=1",base).href);
  await p.getByText("A knitwear studio", { exact: true }).click();
  await click("Get started");
  await p
    .getByRole("heading", { name: "Starting your business…", exact: true })
    .waitFor();
  await p
    .getByRole("heading", { name: "Creating the plan...", exact: true })
    .waitFor();
  await p.locator(".mine .cardTop").click();
  const initial = await read();
  console.log(
    initial.tasks.map((t) => [t.title, t.assignee, t.internal, t.dependsOn]),
  );
  const task = initial.tasks.find(
    (t) => t.assignee === "owner" && !t.dependsOn.length,
  );
  assert.ok(task, "Expected a ready owner task in this knitwear experiment");
  await p.getByText(task.title, { exact: true }).click();
  await p.locator(".thread .assistant:not(.dots)").first().waitFor();
  console.log(await p.locator(".thread").innerText());
  if (process.env.SHOTS)
    await p.screenshot({ path: process.env.SHOTS + "/live-task.png" });
  await p
    .getByLabel("Message Claude")
    .fill(
      "My favorite is a cream merino crewneck. I already have a sample. It takes 15 hours and $45 of yarn. I can make sizes S to L, in cream only.",
    );
  await click("Send message");
  await p.locator(".thread .assistant:not(.dots)").nth(1).waitFor();
  await click("Mark complete");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await click("Back");
  let w = await read();
  for (let i = 0; i < 110 && w.tasks.some((t) => t.running); i++) {
    await p.waitForTimeout(1000);
    w = await read();
  }
  const done = w.tasks.find((t) => t.id === task.id);
  assert.ok(done.done && done.result);
  console.log("Owner result", done.result);
  console.log(
    "Automatic decisions",
    w.tasks
      .filter((t) => t.automatic)
      .map((t) => [t.title, t.result.slice(0, 190)]),
  );
  console.log(
    "Errors",
    w.tasks.filter((t) => t.error).map((t) => t.title),
  );
  if (process.env.SHOTS)
    await p.screenshot({ path: process.env.SHOTS + "/live-work.png" });
} finally {
  await b.close();
}
