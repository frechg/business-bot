import {
  requiredText as clean,
  requiredObject,
  textField,
  brandSchema,
} from "./model-schema.js";
// The demo fixes the operations it can perform. Claude chooses the positioning,
// creative work, pricing and extra preparation. Only the server changes authority.
const steps = [
  ["brand", "Design the brand", [], "Develop a name, wordmark and palette."],
  [
    "collection",
    "Build the collection and set prices",
    [],
    "Choose a focused offer, price it and write the listings.",
  ],
  ["pack", "Choose packaging", [], "Plan a small first supply order."],
  [
    "identity",
    "Review your brand",
    ["brand"],
    "Approve the identity before I use it across the shop.",
    "owner",
  ],
  [
    "domain",
    "Register the shop domain",
    ["identity"],
    "Choose a matching address for the shop.",
    "simulate",
  ],
  [
    "social",
    "Set up Instagram",
    ["identity"],
    "Prepare the profile and bio.",
    "simulate",
  ],
  [
    "ads",
    "Set up the ads account",
    ["identity"],
    "Prepare the advertising account.",
    "simulate",
  ],
  [
    "payments",
    "Set up payments",
    ["identity"],
    "Prepare checkout for the first order.",
    "simulate",
  ],
  [
    "site",
    "Build the storefront",
    ["identity", "collection"],
    "Bring the collection and identity together in a working shop.",
  ],
  [
    "creative",
    "Write the launch post and ad",
    ["identity", "collection"],
    "Create a social post and a separate ad for the first customer.",
  ],
  [
    "approve",
    "Review your shop and launch",
    ["site", "creative", "pack", "domain", "payments", "social", "ads"],
    "Check the shop, campaign and packaging before opening the shop.",
    "owner",
  ],
  [
    "supplies",
    "Order packaging",
    ["approve"],
    "Order supplies for the first parcel.",
    "simulate",
  ],
  [
    "publish",
    "Publish the launch post",
    ["approve"],
    "Share the approved post on Instagram.",
    "simulate",
  ],
  [
    "campaign",
    "Launch the campaign",
    ["publish"],
    "Start the campaign for the first commission.",
    "simulate",
  ],
  [
    "open",
    "Open checkout",
    ["campaign", "supplies"],
    "Accept one order through the shop link.",
  ],
];
const updates = {
  domain: "Your shop address is ready.",
  social: "Your Instagram profile is ready.",
  ads: "Your ads account is ready.",
  payments: "Checkout is ready.",
  supplies: "Packaging ordered for the first parcel.",
  publish: "The launch post is up on Instagram.",
  campaign: "The campaign is running.",
  open: "Your shop is open for its first commission.",
  approve: "Launch approved. I’m opening the shop and starting the campaign.",
  "pack-order": "Your first order is packed.",
  reply: "Your confirmation draft is ready to review.",
};
// Existing launches store interface copy alongside the work. Refresh only
// built-in labels for display, preserving generated writing and chat history.
export function currentLaunchCopy(w) {
  if (!w?.journey || !w.tasks) return w;
  const assets = { ...w.assets };
  if (assets.pack?.state === "Ordered · simulation")
    assets.pack = { ...assets.pack, state: "Ordered" };
  if (assets.payments?.name === "Demo checkout")
    assets.payments = { name: "Checkout", state: "Ready" };
  return {
    ...w,
    assets,
    tasks: w.tasks.map((t) => {
      const step = steps.find(([id]) => id === t.id);
      const message = t.done && Object.hasOwn(updates, t.id) && updates[t.id];
      return {
        ...t,
        ...(step && {
          title: step[1],
          description: step[3],
          completion: step[3],
        }),
        ...(message && { result: message, update: message }),
      };
    }),
    events: w.events.map((e) => ({
      ...e,
      message: Object.hasOwn(updates, e.type)
        ? updates[e.type]
        : e.type === "order_received" && w.sale
          ? orderUpdate(w.sale)
          : e.message,
    })),
  };
}
const orderUpdate = (sale) =>
  sale.customer +
  " ordered " +
  sale.item +
  ". Checkout closed and the campaign paused.";
export function job(id, title, dependsOn, description, kind = "create") {
  return {
    id,
    title,
    dependsOn,
    description,
    completion: description,
    kind,
    assignee: kind === "owner" ? "owner" : "claude",
    internal: kind !== "owner",
  };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function operatingContext(w) {
  return {
    preparation: w.tasks
      ?.filter((t) => t.kind === "private" && t.output)
      .map((t) => ({ title: t.title, result: t.output })),
    brief: w.approved || w.brief,
    details: w.approvedDetails ?? w.details,
    photos: w.photos?.length || 0,
    strategy: w.strategy,
    assets: w.assets,
    sale: w.sale,
  };
}
export async function launchPlan(w, ask) {
  const p = w.sample
    ? {
        strategy:
          "Open one commission at a time. Start with people who already love natural knitwear.",
        extra: [],
      }
    : await ask(
        'Plan a one-slot independent knitwear launch. Return JSON {"strategy":"specific audience, positioning and launch decisions","extra":[{"title":"short action","description":"specific private writing or decision","feeds":"site, creative, collection, pack or none"}]}. The app already builds a brand, collection, pricing, shop, packaging and simulated domain, Instagram, payments and ad campaign with brand and launch approvals. Add only useful independent private preparation Claude can complete from the brief. Never assign Claude physical measurements or missing owner facts. Prepare a provisional guide with unknowns clearly marked when necessary. Choose which later deliverable should use each result via feeds. Use none when independent. Avoid redundant work. No external actions. Respect the brief. ' +
          JSON.stringify(operatingContext(w)),
      );
  const tasks = steps.map((args) => job(...args));
  for (const [i, x] of (p.extra || []).entries()) {
    tasks.push(
      job("prep-" + i, clean(x.title), [], clean(x.description), "private"),
    );
    if (["site", "creative", "collection", "pack"].includes(x.feeds))
      tasks.find((t) => t.id === x.feeds).dependsOn.push("prep-" + i);
  }
  return {
    tasks,
    strategy: clean(p.strategy),
    assets: {},
    events: [],
    shopKey: crypto.randomUUID(),
  };
}
const sample = {
  brand: {
    name: "Alder & Loop",
    tagline: "Slow knits for everyday rituals",
    ink: "#344838",
    paper: "#f3e9d7",
    accent: "#be633a",
    style: "serif",
    mark: "loop",
    story:
      "A loop of yarn and a woodland palette echo the natural fibers. The open lettering feels like the label inside a favorite sweater.",
  },
  collection: {
    reason:
      "Example prices allow for materials and knitting time. Check the margin against your own costs before launch.",
    products: [
      {
        name: "The Coast crew",
        price: 285,
        copy: "A soft cream crewneck with a generous collar, knitted one stitch at a time.",
        photo: "cream",
      },
      {
        name: "The Orchard knit",
        price: 265,
        copy: "Warm rust, a relaxed silhouette and a textured finish for cool mornings.",
        photo: "rust",
      },
    ],
  },
  pack: {
    text: "One recycled mailer, tissue and a handwritten care card. Allow about $6 for this first parcel.",
  },
  site: {
    headline: "Made slowly, just for you.",
    intro:
      "Choose a piece and I’ll knit it to order. I make one sweater at a time.",
  },
  creative: {
    post: "The first commission is open. Choose a knit and I’ll make it just for you. Find the collection in the shop.",
    headline: "One sweater. Yours.",
    ad: "A hand-knit layer for years of wear. Explore our first made-to-order collection.",
    audience: "People who follow independent makers and slow fashion.",
  },
  reply: {
    text: "Thank you for choosing a hand-knit piece. Your commission is reserved. I’ll confirm the timing with you shortly.",
  },
};
const noteSchema = requiredObject({ text: textField });
const workSchemas = {
  private: noteSchema,
  pack: noteSchema,
  reply: noteSchema,
  brand: brandSchema,
  collection: requiredObject({
    reason: textField,
    products: {
      type: "array",
      items: requiredObject({
        name: textField,
        price: { type: "number" },
        copy: textField,
        photo: textField,
      }),
    },
  }),
  site: requiredObject({ headline: textField, intro: textField }),
  creative: requiredObject({
    post: textField,
    headline: textField,
    ad: textField,
    audience: textField,
  }),
};
const prompts = {
  brand:
    'Design a distinctive identity. Return {"name":"short brand name","tagline":"short line","ink":"dark #rrggbb","paper":"light #rrggbb","accent":"#rrggbb","style":"serif or sans","mark":"loop, star or ridge","story":"two sentences about the choices"}.',
  collection:
    'Choose the collection and prices. Return {"reason":"explain price, costs, capacity and any assumptions privately","products":[{"name":"product","price":285,"copy":"customer-facing description","photo":"cream, rust or uploaded photo index as a string starting at 0"}]}. Use the owner’s pieces and photos when provided. Otherwise use the example cream or rust sweater photos. Never invent verified material claims. Omit unconfirmed measurements, including reference sizes, from customer copy.',
  pack: 'Return {"text":"a small packaging order with quantities and estimated cost"}. Keep it under 180 words. Do not claim an order was placed.',
  site: 'Write the public storefront in the brand voice. Return {"headline":"short hero","intro":"one or two welcoming sentences"}. One open commission only.',
  creative:
    'Write distinct public Instagram and advertising copy for this collection. Return {"post":"organic post","headline":"short ad headline","ad":"ad copy","audience":"private targeting rationale"}. No invented links, discounts or claims.',
  reply:
    'Draft an unsent confirmation for this customer. No invented dates or promises. Return {"text":"message"}.',
  private:
    'Do the requested private work now in under 400 words. Use confirmed facts from task chat. Never invent measurements or claim physical actions. Mark missing facts as unconfirmed and prepare what you can. Return {"text":"concise result"}.',
};
const pick = (v, options) => (options.includes(v) ? v : options[0]);
export function validateBrand(x) {
  const color = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : clean(null));
  return {
    name: clean(x.name),
    tagline: clean(x.tagline),
    story: clean(x.story),
    ink: color(x.ink),
    paper: color(x.paper),
    accent: color(x.accent),
    style: pick(x.style, ["serif", "sans"]),
    mark: pick(x.mark, ["loop", "star", "ridge"]),
  };
}
export async function createWork(w, t, ask) {
  const id = t.kind === "private" ? "private" : t.id;
  if (t.kind === "simulate" || id === "open" || w.sample)
    await wait(
      t.kind === "simulate" ? 2600 + t.id.length * 110 : w.sample ? 1250 : 800,
    );
  if (!prompts[id]) return {};
  const x = w.sample
    ? sample[id]
    : await ask(
        prompts[id] +
          " Return JSON only. Use the business as context. Never put private costs, owner notes or income goals into public copy. " +
          JSON.stringify({
            business: operatingContext(w),
            task: t.description,
            conversation: w.threads?.["task:" + t.id]?.slice(-12),
          }),
        undefined,
        workSchemas[id],
      );
  if (id === "brand") return validateBrand(x);
  if (id === "collection") {
    if (!Array.isArray(x.products) || !x.products.length)
      throw Error("Invalid collection");
    return {
      reason: clean(x.reason),
      products: x.products.map((p, i) => {
        const price = Number(p.price);
        if (!Number.isFinite(price) || price <= 0) throw Error("Invalid price");
        const photo = String(p.photo);
        return {
          name: clean(p.name),
          copy: clean(p.copy),
          price: Math.round(price * 100) / 100,
          photo: w.photos?.[Number(photo)]
            ? String(Number(photo))
            : w.photos?.length
              ? String(i % w.photos.length)
              : pick(photo, ["cream", "rust"]),
        };
      }),
    };
  }
  if (id === "site")
    return { headline: clean(x.headline), intro: clean(x.intro) };
  if (id === "creative")
    return Object.fromEntries(
      ["post", "headline", "ad", "audience"].map((k) => [k, clean(x[k])]),
    );
  return { text: clean(x.text) };
}
export function complete(w, t, message) {
  Object.assign(t, {
    running: null,
    done: true,
    automatic: t.assignee === "claude",
    result: message,
    update: message,
    updatedAt: Date.now(),
  });
  w.events.push({ type: t.id, at: t.updatedAt, message });
}
export function applyWork(w, t, value) {
  const a = w.assets;
  const slug =
    a.brand?.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 28) || "knitstudio";
  let message;
  switch (t.id) {
    case "brand":
      a.brand = value;
      message = "Your brand is ready to review.";
      break;
    case "collection":
      a.collection = value;
      message = "The collection is priced and ready to preview.";
      break;
    case "pack":
      a.pack = { ...value, state: "Proposed" };
      message = "I’ve picked packaging for your first parcel.";
      break;
    case "domain":
      a.domain = { name: slug + ".example" };
      message = updates["domain"];
      break;
    case "social":
      a.social = { name: "@" + slug, bio: a.brand.tagline };
      message = updates["social"];
      break;
    case "ads":
      a.ads = { name: a.brand.name + " · Meta Ads", state: "Ready" };
      message = updates["ads"];
      break;
    case "payments":
      a.payments = { name: "Checkout", state: "Ready" };
      message = updates["payments"];
      break;
    case "site":
      a.site = value;
      message = "Your storefront is ready to preview.";
      break;
    case "creative":
      a.creative = value;
      message = "The launch post and ad are ready to review.";
      break;
    case "supplies":
      a.pack.state = "Ordered";
      message = updates["supplies"];
      break;
    case "publish":
      a.social.published = true;
      message = updates["publish"];
      break;
    case "campaign":
      a.ads.state = "Running";
      message = updates["campaign"];
      break;
    case "open":
      w.live = true;
      message = updates["open"];
      break;
    default:
      t.output = value.text;
      message = t.id === "reply" ? updates["reply"] : "Finished · " + t.title;
  }
  complete(w, t, message);
}
export function approve(w, t) {
  if (w.changed || t.assignee !== "owner") return false;
  if (t.id === "identity") {
    w.assets.brand.approved = true;
    complete(w, t, "Brand approved. I’m setting up your shop and accounts.");
  } else if (t.id === "approve") {
    complete(w, t, updates["approve"]);
  } else if (t.id === "knit") {
    complete(w, t, "Your first sweater is ready to pack.");
    w.tasks.push(
      job(
        "pack-order",
        "Pack the sweater for " + w.sale.customer,
        ["knit"],
        "Pack the finished sweater and arrange delivery.",
        "owner",
      ),
    );
  } else if (t.id === "pack-order") complete(w, t, updates["pack-order"]);
  else return false;
  return true;
}
export function photoURL(w, key) {
  return /^\d+$/.test(key) && w.photos?.[Number(key)]
    ? "data:image/jpeg;base64," + w.photos[Number(key)]
    : "/" + (key === "rust" ? "rust" : "cream") + ".jpg";
}
export function storefront(w) {
  const { brand, site, collection } = w.assets;
  const { name, tagline, ink, paper, accent, mark, style } = brand;
  return {
    brand: { name, tagline, ink, paper, accent, mark, style },
    site,
    closed: !!w.sale,
    products: collection.products.map((p) => ({
      ...p,
      photo: photoURL(w, p.photo),
    })),
  };
}
export function receive(w, data) {
  const p = w.assets.collection.products[data.product];
  const customer = typeof data.name === "string" ? data.name.trim() : "";
  if (
    !w.live ||
    w.sale ||
    !Number.isInteger(data.product) ||
    !p ||
    !customer ||
    customer.length > 120 ||
    !["XS", "S", "M", "L", "XL"].includes(data.size)
  )
    return false;
  const sale = (w.sale = {
    id: crypto.randomUUID(),
    customer,
    item: p.name + " · " + data.size,
    price: p.price,
    at: Date.now(),
  });
  w.assets.ads.state = "Paused · commission full";
  w.events.push({
    type: "order_received",
    at: sale.at,
    message: orderUpdate(sale),
  });
  w.tasks.push(
    job(
      "knit",
      "Knit " + customer + "’s sweater",
      ["open"],
      sale.item + " · $" + sale.price + ". Your first commission is reserved.",
      "owner",
    ),
    job(
      "reply",
      "Prepare the order confirmation",
      ["open"],
      "Draft an unsent reply for the maker.",
    ),
  );
  return true;
}

// Derive the phase from committed facts. Parallel tasks retain independent states.
export function launchPhase(w) {
  if (w.tasks?.find((t) => t.id === "pack-order")?.done)
    return "First order packed";
  if (w.sale) return "Fulfilling the first order";
  if (w.live) return "Open for a commission";
  if (w.changed) return "Reviewing a brief change";
  if (w.tasks?.find((t) => t.id === "approve")?.done) return "Opening the shop";
  if (w.assets?.brand?.approved) return "Preparing to launch";
  if (w.tasks) return "Building the business";
  if (w.planning) return "Creating the plan";
  return "Shaping the brief";
}
