import { requiredObject, textField as text } from "./model-schema.js";

// Claude art-directs the page. Only the app supplies images, order controls,
// availability and prices. No generated code runs in a buyer's browser.
const options = {
  cover: ["panorama", "split", "poster"],
  type: ["book", "italic", "modern"],
  collection: ["gallery", "lookbook"],
  notePosition: ["after", "before"],
  image: ["portrait", "texture", "coast"],
};
const choices = Object.fromEntries(
  Object.entries(options).map(([k, values]) => [
    k,
    { type: "string", enum: values },
  ]),
);
const schema = requiredObject({
  headline: text,
  intro: text,
  design: requiredObject({
    ...choices,
    featured: { type: "integer" },
    collectionTitle: text,
    noteTitle: text,
    note: text,
  }),
});
const line = (v, fallback) =>
  typeof v === "string" && v.trim() ? v.trim() : fallback;

// Also renders shops saved before the design fields existed.
export function designFor(site, products, brand) {
  const d = site?.design || {};
  const choice = (k, fallback) => (options[k].includes(d[k]) ? d[k] : fallback);
  const featured =
    Number.isInteger(d.featured) && products[d.featured] ? d.featured : 0;
  const coast = products.some(
    (p) => p.photo === "/cream.jpg" || p.photo === "cream",
  );
  let image = choice("image", coast ? "coast" : "texture");
  if (image === "coast" && !coast) image = "texture";
  return {
    featured,
    image,
    cover: choice("cover", image === "portrait" ? "split" : "panorama"),
    type: choice("type", brand.style === "sans" ? "modern" : "book"),
    collection: choice(
      "collection",
      products.length > 1 ? "gallery" : "lookbook",
    ),
    notePosition: choice("notePosition", "after"),
    collectionTitle: line(
      d.collectionTitle,
      products.length === 1 ? "The knit" : "The collection",
    ),
    noteTitle: line(d.noteTitle, "One at a time"),
    note: line(
      d.note,
      "Each piece is knitted to order. While a commission is on the needles, the studio closes its books to new orders.",
    ),
  };
}

export async function designShop(w, ask) {
  const { brand, collection } = w.assets;
  const products = collection?.products || [];
  try {
    const x = await ask(
      `Write the public storefront and art-direct a distinctive independent knitwear website around this specific brand. Everything you write will be visible to buyers. Use the voice of the label. No generic luxury slogans, invented provenance, materials, reviews, lead times, measurements, links or promises. One commission at a time. Availability and prices appear separately and change over time. Do not announce whether orders are open. Avoid repeating the tagline, product descriptions or each other across sections.
Compose the page. headline is a striking short cover line, intro a welcoming sentence. featured is a zero-based product index. image portrait shows its product photo, texture uses a magnified knit detail, coast is a coastal lifestyle photograph of the sample cream knit and is available only if the collection includes photo "cream". Choose panorama for a full bleed photographic cover with overlaid type (best for coast or texture), split for a photo beside a color panel, poster for oversized type above a wide image. Choose book, italic or modern display lettering to complement the wordmark. Use gallery for a product grid or lookbook for alternating full spreads. Write a short collectionTitle. Write noteTitle and a brief, specific studio note about the pieces or making process grounded in the supplied public facts. Place the note before or after the collection. Give the owner a page that feels designed for their pieces. ` +
        JSON.stringify({
          brand: {
            name: brand?.name,
            tagline: brand?.tagline,
            style: brand?.style,
            colors: [brand?.ink, brand?.paper, brand?.accent],
          },
          products,
        }),
      undefined,
      schema,
    );
    const site = {
      headline: line(x?.headline, brand?.tagline || "Knit to order"),
      intro: line(x?.intro, "Hand-knit pieces, made one at a time."),
    };
    if (x?.design) site.design = designFor(x, products, brand);
    return site;
  } catch {
    // Optional art direction must never block opening a working shop.
    console.warn("Storefront design unavailable. Using the standard layout.");
    return {
      headline: brand?.tagline || "Knit to order",
      intro: "Hand-knit pieces, made one at a time.",
      fallback: true,
    };
  }
}
