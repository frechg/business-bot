import test from "node:test";
import assert from "node:assert/strict";
import {
  launchPlan,
  launchPhase,
  approve,
  applyWork,
  receive,
  storefront,
  operatingContext,
} from "../src/launch.js";
import { blocked } from "../src/briefs.js";
test("Claude can add preparation that feeds a particular deliverable", async () => {
  const w = await launchPlan({ details: "Only local wool" }, async (prompt) => {
    assert.match(prompt, /Only local wool/);
    return {
      strategy: "Local makers",
      extra: [
        {
          title: "Choose a story",
          description: "Decide what to emphasize",
          feeds: "creative",
        },
      ],
    };
  });
  const prep = w.tasks.find((t) => t.kind === "private");
  const campaign = w.tasks.find((t) => t.id === "creative");
  assert.ok(blocked(campaign, w.tasks).includes(prep));
  assert.ok(!w.tasks.find((t) => t.id === "brand").dependsOn.length);
  applyWork(w, prep, { text: "Focus on the mill" });
  assert.equal(operatingContext(w).preparation[0].result, "Focus on the mill");
  assert.ok(!blocked(campaign, w.tasks).includes(prep));
});
test("the first sale changes capacity, campaign, objective and owner work together", () => {
  const w = {
    live: true,
    events: [],
    tasks: [],
    photos: ["SELECTED", "PRIVATE"],
    assets: {
      brand: { name: "Maker", story: "internal" },
      site: { headline: "Shop" },
      collection: {
        reason: "private pricing",
        products: [{ name: "Crew", price: 200, photo: "0" }],
      },
      ads: { state: "Running" },
    },
  };
  const order = { product: 0, name: "Emma", size: "M" };
  assert.equal(launchPhase(w), "Open for a commission");
  assert.equal(receive(w, { ...order, product: 4 }), false);
  assert.equal(receive(w, order), true);
  assert.equal(receive(w, order), false);
  assert.equal(w.tasks.filter((t) => t.id === "knit").length, 1);
  assert.equal(w.assets.ads.state, "Paused · commission full");
  assert.equal(launchPhase(w), "Fulfilling the first order");
  const publicView = storefront(w);
  assert.ok(publicView.closed);
  assert.match(publicView.products[0].photo, /SELECTED/);
  assert.doesNotMatch(
    JSON.stringify(publicView),
    /PRIVATE|Emma|internal|private pricing/,
  );
});
test("a changed brief blocks approval without disturbing the proposed brand", () => {
  const w = { changed: true, assets: { brand: { name: "Fern" } }, events: [] };
  assert.equal(approve(w, { assignee: "owner", id: "identity" }), false);
  assert.equal(w.assets.brand.approved, undefined);
  assert.equal(launchPhase(w), "Reviewing a brief change");
});
