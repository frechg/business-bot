// Exercise a deployed copy in clean browser contexts. Never log invitation URLs.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = new URL(process.env.TEST_URL).origin;
const invite = process.env.DEMO_INVITE;
assert.ok(invite && base.startsWith("https://"));
const browser = await chromium.launch();
const page = () =>
  browser.newPage({
    viewport: { width: 390, height: 844 },
    ignoreHTTPSErrors: base.startsWith("https://localhost:"),
    reducedMotion: "reduce",
  });
try {
  const first = await page(),
    second = await page();
  assert.equal((await first.request.get(base + "/healthz")).status(), 200);
  assert.equal((await first.request.get(base + "/api/run")).status(), 403);
  assert.equal(
    (
      await first.request.post(base + "/api/run", { data: { action: "reset" } })
    ).status(),
    403,
  );
  await first.goto(base + "/#invite=wrong");
  await first.getByText(/invitation could not be opened/).waitFor();
  for (const p of [first, second]) {
    // Navigate from a different document so the server entry script runs.
    await p.goto("about:blank");
    await p.goto(base + "/#invite=" + encodeURIComponent(invite));
    await p.getByText("A knitwear studio", { exact: true }).waitFor();
    assert.equal(new URL(p.url()).hash, "");
  }
  const read = async (p) => (await p.request.get(base + "/api/run")).json();
  const a = await read(first),
    b = await read(second);
  assert.notEqual(a.id, b.id);
  assert.equal(a.mode, process.env.EXPECT_MODE || "API");
  await first.getByText("A knitwear studio", { exact: true }).click();
  await first.getByRole("button", { name: "Get started" }).waitFor();
  await first.reload();
  await first.getByText("Continue your brief").waitFor();
  assert.equal((await read(first)).id, a.id);
  assert.equal((await read(second)).workspace, undefined);
  console.log(
    "Verified invitation, blocked anonymous owner access, separate sessions, reload and " +
      a.mode +
      " mode.",
  );
} finally {
  await browser.close();
}
