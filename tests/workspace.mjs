import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = process.env.TEST_URL || "http://127.0.0.1:4319";
const browser = await chromium.launch();
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: process.env.MOTION || "reduce",
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(9000);
const click = (name) => p.getByRole("button", { name, exact: true }).click();
const shot = async (name) => {
  if (process.env.SHOTS)
    await p.screenshot({
      path: process.env.SHOTS + "/" + name + ".png",
      animations: "disabled",
    });
};
try {
  await p.goto(new URL("/?planner=1", base).href);
  await p.getByText("A knitwear studio", { exact: true }).waitFor();
  assert.equal(await p.title(), "Your business");
  assert.equal((await p.locator(".mast").innerText()).trim(), "✳");
  assert.equal(await p.getByText("Your first business").count(), 0);
  await shot("landing");
  await p.getByText("A knitwear studio", { exact: true }).click();
  await p.getByRole("button", { name: "View brief" }).waitFor();
  await p
    .locator("dialog")
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  await shot("chat");
  const composer = p.getByLabel("Message Claude");
  const y = (await composer.boundingBox()).y;
  await p.getByRole("button", { name: "View brief" }).click();
  await p.locator(".briefPane").getByText("First objective").waitFor();
  assert.equal(await p.locator(".paper button, .paper textarea").count(), 0);
  await p
    .locator(".track")
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  assert.equal((await composer.boundingBox()).y, y);
  await shot("brief");
  await click("Back to chat");
  await click("Close");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await p.getByText("Continue your brief").click();
  await click("Get started");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await p.locator(".planning").waitFor();
  assert.equal(await p.locator(".workView .kicker").count(), 0);
  await shot("planning");
  await p.getByText("Choose your first collection", { exact: true }).waitFor();
  await p
    .locator(".dashboard")
    .getByText("First objective", { exact: true })
    .waitFor();
  const checkHeader = async (label) => {
    const name = p.locator(".businessName");
    assert.equal(await name.innerText(), "A knitwear studio");
    const box = await name.boundingBox();
    assert.equal(box.x + box.width / 2, p.viewportSize().width / 2);
    const selected = p.locator("nav [aria-current=page]");
    assert.equal(await selected.getAttribute("aria-label"), label);
    assert.equal(
      await selected.locator("svg").evaluate((el) => getComputedStyle(el).fill),
      "none",
    );
    assert.notEqual(
      await selected.evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgba(0, 0, 0, 0)",
    );
  };
  await checkHeader("Work");
  await p.locator(".theirs .spin").waitFor();
  assert.equal(
    await p.locator(".theirs .taskStack").getAttribute("data-depth"),
    "2",
  );
  assert.equal(
    await p.locator(".mine .taskStack").getAttribute("data-depth"),
    "1",
  );
  await shot("active");
  await p.locator(".theirs .spin").waitFor({ state: "hidden" });
  assert.equal(await p.locator(".job").count(), 0);
  assert.equal(await p.locator(".homeCard").count(), 2);
  assert.equal((await p.locator("nav").innerText()).trim(), "");
  assert.equal(
    await p.locator(".mine .cardHint").innerText(),
    "Unlocks 2 tasks",
  );
  assert.equal(
    await p.locator(".theirs .cardHint").innerText(),
    "Waiting on 1 task from you",
  );
  await shot("work");
  await p.locator(".ledger button").last().click();
  await p.getByText("No orders recorded yet.").waitFor();
  await click("Back");
  await p.locator(".theirs .cardTop small").click();
  await p.getByRole("heading", { name: /Handled by Claude/ }).waitFor();
  await click("Back");
  await p.locator(".theirs .homeCard").click();
  await p.getByRole("heading", { name: "Write the first listing" }).waitFor();
  assert.equal(await p.getByText("Discuss this task").count(), 0);
  await click("Ask Claude about this task");
  await p
    .locator("dialog .sheetHead")
    .getByText("Write the first listing")
    .waitFor();
  await click("Close");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await click("Back");
  await p.locator(".mine .cardHint").click();
  await p.getByText(/Which sweater would you most enjoy/).waitFor();
  await shot("task");
  assert.equal(await p.locator(".detail").count(), 0);
  await composer.fill("Only cream sweaters");
  await click("Send message");
  await p.getByText("Answer saved for this example.").waitFor();
  await click("Close");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await p.getByText("Choose your first collection", { exact: true }).click();
  await p.getByText("Only cream sweaters").waitFor();
  await click("Mark complete");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await p
    .locator(".mine .homeCard")
    .filter({ hasText: "Photograph the collection" })
    .waitFor();
  await p.locator(".mine .cardTop").click();
  await p
    .locator(".job")
    .filter({ hasText: "Photograph the collection" })
    .filter({ hasText: "Ready" })
    .waitFor();
  await click("Business");
  await checkHeader("Business");
  assert.equal(await p.locator(".assets h1,.assets h3,.assets a").count(), 0);
  await shot("assets");
  await p.getByText("Current agreement").click();
  await p.getByText("Ask Claude about the brief").click();
  await p.getByRole("button", { name: "View brief" }).waitFor();
  await click("Close");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await click("Work");
  await p.reload();
  await p.getByText("Get my first sweater order", { exact: true }).waitFor();
  await click("Open menu");
  await p.getByText("Demo settings", { exact: true }).waitFor();
  assert.equal(await p.locator('dialog a[href="/studio"]').count(), 0);
  assert.doesNotMatch(await p.locator("dialog").innerText(), /Marlow/i);
  p.once("dialog", (d) => d.accept());
  await click("Start a fresh demo");
  await p.getByText("Knitting lessons", { exact: true }).click();
  await click("Get started");
  await p.getByText("Choose a first project", { exact: true }).waitFor();
  await p.getByText("Bookings", { exact: false }).first().waitFor();
  await p.locator(".theirs .cardTop").click();
  await p.getByRole("heading", { name: /Handled by Claude/ }).waitFor();
  await p
    .getByText("Drafting", { exact: true })
    .first()
    .waitFor({ state: "hidden" });
  // Exercise several ready owner tasks without changing the saved example.
  await p.route("**/api/run", async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    json.workspace.tasks.find((t) => t.id === "invite").title =
      "Write an invitation for your first students";
    json.workspace.tasks.unshift(
      { id: "date", title: "Choose a date", assignee: "owner", dependsOn: [] },
      {
        id: "venue",
        title: "Choose a venue",
        assignee: "owner",
        dependsOn: [],
      },
    );
    await route.fulfill({ response, json });
  });
  await p.reload();
  await p.locator('.mine [data-depth="3"]').waitFor();
  assert.match(await p.locator(".mine .cardTop").innerText(), /3 ready/);
  assert.equal(
    await p.locator(".mine .cardAction").innerText(),
    "Choose a first project",
  );
  for (const [width, height] of [
    [390, 844],
    [320, 680],
  ]) {
    await p.setViewportSize({ width, height });
    const sizes = await p.locator(".homeCard").evaluateAll((cards) =>
      cards.map((card) => ({
        height: card.offsetHeight,
        title: card.querySelector(".cardAction").offsetHeight,
      })),
    );
    assert.equal(sizes[0].height, sizes[1].height);
    if (width === 390) assert.ok(sizes[0].title < sizes[1].title);
    if (width === 320) {
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const card = await p.locator(".theirs .homeCard").boundingBox();
      const dock = await p.locator(".dock").boundingBox();
      assert.ok(card.y + card.height <= dock.y);
    }
    await shot("stack" + width);
  }
  await p.locator(".mine .cardTop").click();
  assert.match(
    await p.locator(".job").first().innerText(),
    /Choose a first project/,
  );
  await p.unroute("**/api/run");
  await click("Back");
  await click("Open menu");
  await click("Try the knitwear launch");
  await p.getByText(/Try a one-commission studio/).waitFor();
  await click("Close");
  await click("Demo settings");
  await p.getByRole("button", { name: /Knitting lessons · 5 tasks/ }).click();
  await p.getByText("Choose a first project", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log("Mobile workspace passed");
} finally {
  await browser.close();
}
