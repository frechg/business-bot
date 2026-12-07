// Explicitly opt in. Uses API credits for two brief edits, one plan and eligible drafts.
import { chromium } from "playwright";
import assert from "node:assert/strict";
if (!process.env.TEST_URL)
  throw Error("Set TEST_URL to a local API-enabled preview");
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(95000);
  await p.goto(new URL("/?planner=1",process.env.TEST_URL).href);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.getByText("A knitwear studio", { exact: true }).click();
  const card = p.getByRole("button", { name: "View brief" });
  await card.waitFor();
  await p
    .getByLabel("Message Claude")
    .fill("I want to aim for $1,000 extra per month");
  await click("Send message");
  await p.getByRole("status", { name: "Claude is responding" }).waitFor();
  if (process.env.SHOTS)
    await p.screenshot({ path: process.env.SHOTS + "/thinking.png" });
  await p.getByText(/Updated · Longer-term goal/).waitFor();
  if (process.env.SHOTS)
    await p.screenshot({ path: process.env.SHOTS + "/reply.png" });
  await card.click();
  await p
    .locator(".briefPane")
    .getByText(/1,?000/)
    .waitFor();
  await p
    .locator(".briefPane")
    .getByText(/Ten hours a week/)
    .waitFor();
  await p
    .getByLabel("Message Claude")
    .fill(
      "Change my weekly time limit to eight hours. Keep everything else the same.",
    );
  await click("Send message");
  await p
    .locator(".briefPane")
    .getByText(/(eight|8) hours/i)
    .waitFor();
  await click("Back to chat");
  await p.getByText("View updated brief").last().waitFor();
  if (process.env.CHAT_ONLY) {
    await p.reload();
    await p.getByText("Continue your brief").click();
    await card.click();
    await p
      .locator(".briefPane")
      .getByText(/1,?000/)
      .waitFor();
    await p
      .locator(".briefPane")
      .getByText(/(eight|8) hours/i)
      .waitFor();
    console.log("Both conversational edits persisted after reload");
  } else {
    await click("Get started");
    await p.locator(".dashboard,.notice").first().waitFor();
    const read = async () =>
      (await (await p.request.get(new URL("/api/run", p.url()).href)).json())
        .workspace;
    let w = await read();
    assert.ok(w.tasks, w.error);
    console.log(w.tasks.map((t) => [t.assignee, t.title, t.dependsOn]));
    for (let i = 0; i < 95 && w.tasks.some((t) => t.running); i++) {
      await p.waitForTimeout(1000);
      w = await read();
    }
    assert.ok(!w.tasks.some((t) => t.error || t.running));
    console.log("Drafts prepared", w.tasks.filter((t) => t.output).length);
  }
} finally {
  await b.close();
}
