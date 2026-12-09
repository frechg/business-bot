import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = process.env.TEST_URL || "http://127.0.0.1:4319",
  live = !!process.env.LIVE;
const browser = await chromium.launch();
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
p.setDefaultTimeout(live ? 210000 : 22000);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on("response", async (r) => {
  if (!r.ok() && r.request().method() === "POST")
    console.log(r.status(), (await r.text()).slice(0, 160));
});
const click = async (name) => {
  console.log(name);
  await p.getByRole("button", { name, exact: true }).click();
};
const read = async () =>
  (await (await p.request.get(base + "/api/run")).json()).workspace;
const shot = async (name) => {
  if (process.env.SHOTS)
    await p.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
};
try {
  await p.goto(
    process.env.DEMO_INVITE
      ? base + "/#invite=" + encodeURIComponent(process.env.DEMO_INVITE)
      : base,
  );
  await p.getByText("A knitwear studio", { exact: true }).click();
  if (live) {
    await p
      .getByLabel("Message Claude")
      .fill(
        "I make a cream crewneck in 15 hours with $42 of yarn. Use the example cream photo. I like forest green and Scandinavian design. Remember these details.",
      );
    await click("Send message");
    await p
      .getByText("View updated brief", { exact: false })
      .or(p.getByRole("alert"))
      .first()
      .waitFor();
    assert.equal(await p.getByRole("alert").count(), 0);
    assert.match((await read()).details, /42/);
  }
  await click("Get started");
  await p
    .locator(".mine .homeCard")
    .filter({ hasText: "Review your brand" })
    .click();
  await shot("brand");
  const initial = await read();
  assert.ok(!initial.assets.domain);
  assert.equal(
    (await p.request.get(base + "/api/boutique/" + initial.shopKey)).status(),
    404,
  );
  if (live) {
    await click("Ask Claude about this task");
    await shot("brandchat");
    await p
      .getByLabel("Message Claude")
      .fill(
        "Please rename the brand to Moss & Morning, keeping the green palette.",
      );
    await click("Send message");
    await p
      .locator(".thread .assistant:not(.dots)")
      .nth(1)
      .or(p.getByRole("alert"))
      .first()
      .waitFor();
    assert.equal(await p.getByRole("alert").count(), 0, "Brand chat failed");
    await click("Close");
    assert.equal((await read()).assets.brand.name, "Moss & Morning");
  }
  await click("Approve brand");
  await p
    .locator(".mine .homeCard")
    .filter({ hasText: "Review your shop and launch" })
    .waitFor();
  await click("Business");
  await shot("assets");
  assert.equal(await p.locator(".assetTile").count(), 9);
  if (live) {
    const before = await read();
    const accent =
      before.assets.brand.accent.toLowerCase() === "#276445"
        ? "#275533"
        : "#276445";
    await p.locator(".assetTile").filter({ hasText: "Brand" }).click();
    await click("Ask Claude about this asset");
    await p
      .getByLabel("Message Claude")
      .fill(
        "Please change just the approved accent to forest green " +
          accent +
          " now.",
      );
    // Lose the response after a real save. The client should recover the
    // saved turn, show the swatches and leave the composer empty.
    let writes = 0;
    const drop = async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      writes++;
      const saved = await route.fetch({ timeout: 120000 });
      if (!saved.ok()) return route.fulfill({ response: saved });
      await route.fulfill({
        status: 502,
        contentType: "text/html",
        body: "<!DOCTYPE html>",
      });
    };
    await p.route("**/api/run", drop);
    await click("Send message");
    await p.locator(".bubble .swatches").waitFor();
    await p.unroute("**/api/run", drop);
    assert.equal(writes, 1);
    assert.equal(await p.getByLabel("Message Claude").inputValue(), "");
    const after = await read();
    assert.equal(after.assets.brand.accent.toLowerCase(), accent);
    assert.equal(after.assets.brand.approved, true);
    assert.equal(after.assets.brand.name, before.assets.brand.name);
    assert.deepEqual(after.tasks, before.tasks);
    assert.equal(await p.getByRole("alert").count(), 0);
    await click("Close");
    await click("Back");
    console.log(
      "Verified approved palette change and recovered a deliberately dropped response.",
    );
  }
  await click("Work");
  await p.locator(".mine .homeCard").click();
  if (live)
    assert.equal(
      (
        await p.locator(".boutique .identity path").getAttribute("stroke")
      ).toLowerCase(),
      (await read()).assets.brand.accent.toLowerCase(),
    );
  await click("View full website");
  const preview = p.getByRole("dialog", { name: "Shop preview" });
  await preview.locator(".shopCover").waitFor();
  await preview
    .getByRole("button", { name: "Collection", exact: true })
    .click();
  await click("Close preview");
  await preview.waitFor({ state: "hidden" });
  if (live) {
    const site = (await read()).assets.site;
    assert.ok(site.design, "Expected live art direction in this walkthrough");
    console.log(
      "Claude storefront",
      site.design.cover,
      site.design.type,
      site.design.collection,
    );
  }
  await shot("review");
  await click("Launch my shop");
  const url = await p.getByLabel("Shop address").inputValue();
  await shot("live");
  const buyer = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  await buyer.goto(url);
  await buyer.locator(".coverImage img").evaluate((img) => img.decode());
  if (process.env.SHOTS)
    await buyer.screenshot({
      path: process.env.SHOTS + "/storefront.png",
      fullPage: true,
    });
  if (live)
    assert.equal(
      (
        await buyer.locator(".boutique .identity path").getAttribute("stroke")
      ).toLowerCase(),
      (await read()).assets.brand.accent.toLowerCase(),
    );
  await buyer
    .getByRole("button", { name: /^Order / })
    .first()
    .click();
  await buyer.getByLabel("First name or nickname").fill("Emma");
  await buyer.getByRole("button", { name: "Place test order" }).click();
  await buyer.getByText("Your order is in!").waitFor();
  await p.locator(".mine .homeCard").filter({ hasText: "Knit Emma" }).waitFor();
  await p.reload();
  await p.getByText("Your first commission", { exact: true }).waitFor();
  await shot("sale");
  const w = await read();
  assert.equal(w.assets.ads.state, "Paused · commission full");
  assert.equal(w.events.filter((e) => e.type === "order_received").length, 1);
  const endpoint = base + "/api/boutique/" + w.shopKey;
  const shop = await (await p.request.get(endpoint)).json();
  assert.ok(shop.closed);
  assert.ok(!JSON.stringify(shop).includes("Emma"));
  assert.ok(!shop.brief && !shop.brand.story);
  assert.equal(
    (
      await p.request.post(endpoint, {
        data: { product: 0, name: "Other", size: "M" },
      })
    ).status(),
    409,
  );
  await p.locator(".theirs .spin").waitFor({ state: "hidden" });
  const final = await read();
  assert.ok(final.tasks.find((t) => t.id === "reply").output);
  if (live) {
    await click("Open menu");
    await p.getByText(/Explore a change/).click();
    await p
      .getByLabel("What changed?")
      .fill("I have to travel for two weeks and cannot knit.");
    await click("Preview the impact");
    await p.getByText("What’s affected").waitFor();
    assert.deepEqual(await read(), final);
    const state = await (await p.request.get(base + "/api/run")).json();
    const changed = await p.request.post(base + "/api/run", {
      data: {
        action: "chat",
        thread: "task:brand",
        version: state.version,
        message:
          "Please set the live demo shop accent to #336644 now. Keep all other colors.",
      },
    });
    assert.equal(changed.status(), 200);
    const later = await read();
    assert.deepEqual(later.sale, final.sale);
    assert.deepEqual(later.tasks, final.tasks);
    assert.deepEqual(later.assets.ads, final.assets.ads);
    await buyer.reload();
    assert.equal(
      (
        await buyer.locator(".boutique .identity path").getAttribute("stroke")
      ).toLowerCase(),
      "#336644",
    );
    await buyer.getByText("Commissions full").waitFor();
    console.log(
      "Verified live palette edit after checkout with the order and capacity preserved.",
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed launch, approval, checkout, capacity and follow-up",
    final.tasks.length,
    "tasks",
  );
} catch (e) {
  await shot("failure");
  console.log(errors);
  throw e;
} finally {
  await browser.close();
}
