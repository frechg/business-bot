import { chromium } from "playwright";
const b = await chromium.launch(),
  p = await b.newPage({ viewport: { width: 390, height: 844 } }),
  click = (t) => p.getByText(t, { exact: true }).click(),
  shot = (n) =>
    p.screenshot({ path: "/tmp/studio-" + n + ".png", animations: "disabled" });
try {
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto((process.env.TEST_URL || "http://127.0.0.1:4317") + "/studio");
  await p.getByText("Start my business").waitFor();
  await shot(1);
  await click("Start my business");
  await p.getByText("Review your brand").waitFor();
  await shot(2);
  await click("Review your brand");
  await click("Approve brand");
  await click("Add sweater photos");
  await click("Use selected photos");
  console.log("generating");
  await p
    .locator("text=/Review and launch|Retry generation/")
    .first()
    .waitFor({ timeout: 110000 });
  console.log(await p.locator("main").innerText());
  await click("Review and launch");
  await shot(3);
  await click("Launch my shop");
  const url = await p.getByLabel("Shop address").inputValue();
  let q = await b.newPage({ viewport: { width: 390, height: 844 } });
  await q.goto(url);
  let btn = q.frameLocator("iframe").locator("[data-order]").first();
  await btn.waitFor();
  await q.screenshot({ path: "/tmp/studio-shop.png" });
  await btn.click();
  await q.locator("input").fill("Emma");
  await q.getByText("Place demo order").click();
  await p.getByText("Your first sale!").waitFor();
  await shot(4);
  await click("Simulate a rush inquiry");
  await p.getByText(/Unsent/).waitFor();
  console.log(await p.locator("dialog").innerText());
} finally {
  await b.close();
}
