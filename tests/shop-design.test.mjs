import test from "node:test";
import assert from "node:assert/strict";
import { designFor } from "../src/shop-design.js";
import { createWork, storefront } from "../src/launch.js";
const brand = {
  name: "Willow",
  tagline: "A single thread",
  style: "serif",
  mark: "loop",
  ink: "#161616",
  paper: "#ffffff",
  accent: "#256544",
  story: "private brand notes",
};
const products = [
  { name: "Blue", photo: "0", price: 180, copy: "Blue wool" },
  { name: "Red", photo: "1", price: 240, copy: "Red wool" },
];
const w = {
  assets: { brand, collection: { products, reason: "private cost" } },
  photos: ["BLUE", "RED", "UNUSED"],
  details: "private brief",
};
test("Claude directs the page with public material while checkout retains the original product order", async () => {
  const design = {
    cover: "poster",
    type: "italic",
    featured: 1,
    image: "portrait",
    collection: "lookbook",
    notePosition: "before",
    collectionTitle: "Winter",
    noteTitle: "Wool",
    note: "A pair of knits.",
  };
  const site = await createWork(
    w,
    { id: "site" },
    async (prompt, image, schema) => {
      assert.doesNotMatch(prompt, /private|UNUSED/);
      assert.ok(schema.properties.design);
      return {
        headline: "Two in wool",
        intro: "Choose your knit",
        design: { ...design, script: "ignored" },
        html: "ignored",
      };
    },
  );
  assert.deepEqual(site.design, design);
  assert.equal(site.html, undefined);
  const buyer = storefront({ ...w, assets: { ...w.assets, site } });
  assert.equal(buyer.products[0].price, 180);
  assert.match(buyer.products[site.design.featured].photo, /RED$/);
  assert.doesNotMatch(JSON.stringify(buyer), /UNUSED|private/);
});
test("old shops and unsuitable image choices get a design using only their own pieces", () => {
  assert.equal(designFor({}, [{ photo: "/cream.jpg" }], brand).image, "coast");
  const d = designFor(
    { design: { featured: 99, image: "coast", cover: "invalid" } },
    products,
    brand,
  );
  assert.equal(d.featured, 0);
  assert.equal(d.image, "texture");
  assert.equal(d.cover, "panorama");
});
test("a failed design request leaves a usable storefront and the launch can proceed", async () => {
  const site = await createWork(w, { id: "site" }, async () => {
    throw Error("timeout");
  });
  assert.equal(site.fallback, true);
  assert.equal(site.headline, brand.tagline);
  assert.equal(designFor(site, products, brand).image, "texture");
});
