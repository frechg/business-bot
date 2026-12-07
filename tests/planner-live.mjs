// Explicitly opt in. Uses API credits for a brief edit, one plan and up to three drafts.
import { chromium } from "playwright";
import assert from "node:assert/strict";
if (!process.env.TEST_URL)
  throw Error("Set TEST_URL to a local API-enabled preview");
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(95000);
  await p.goto(process.env.TEST_URL);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.getByText("A knitwear studio", { exact: true }).click();
  await p.getByText("View brief").click();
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
  await p.getByText("View updated brief").waitFor();
  await click("Start business");
  await p.locator(".job,.notice").first().waitFor();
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
} finally {
  await b.close();
}
