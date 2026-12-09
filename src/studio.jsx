import { Identity, ShopPreview } from "./boutique.jsx";
export { CustomerShop } from "./boutique.jsx";
import React, { useState } from "react";
import {
  Globe,
  Camera,
  Package,
  CreditCard,
  Megaphone,
  ArrowRight,
  ShoppingBag,
} from "lucide-react";
import { blocked, status } from "./briefs.js";
import { storefront, photoURL } from "./launch.js";
import "./studio.css";

const names = {
  brand: "Brand",
  collection: "Collection",
  site: "Shop",
  domain: "Domain",
  social: "Instagram",
  ads: "Ads account",
  creative: "Launch campaign",
  payments: "Payments",
  pack: "Packaging",
};
export const assetTask = (w, key) =>
  key === "brand" && !w.assets.brand?.approved ? "identity" : key;
export function ShopLink({ w }) {
  const url = location.origin + "/boutique/" + w.shopKey;
  return (
    <section className="shopLink">
      <a className="primary" href={url} target="_blank" rel="noreferrer">
        Visit shop <ArrowRight />
      </a>
      {["localhost", "127.0.0.1"].includes(location.hostname) && (
        <small>This link works on this computer only.</small>
      )}
      <input
        aria-label="Shop address"
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
      />
    </section>
  );
}
function label(w, k) {
  const a = w.assets;
  return {
    brand: a.brand?.approved ? "Approved" : "Proposed",
    collection:
      a.collection?.products.length === 1
        ? "1 design"
        : a.collection?.products.length + " designs",
    site: w.sale ? "Full" : w.live ? "Open" : "Preview",
    domain: a.domain?.name,
    social: a.social?.name,
    ads: a.ads?.state,
    payments: "Checkout",
    pack: a.pack?.state,
    creative: a.social?.published ? "Published" : "Draft",
  }[k];
}
export function Tiles({ w, visit }) {
  const a = w.assets;
  return Object.keys(names)
    .filter((k) => a[k])
    .map((k) => {
      const Icon =
        {
          domain: Globe,
          social: Camera,
          ads: Megaphone,
          payments: CreditCard,
          pack: Package,
        }[k] || ShoppingBag;
      return (
        <button
          key={k}
          className="assetTile"
          onClick={() => visit("asset:" + k)}
        >
          {k === "brand" ? (
            <Identity b={a.brand} mini />
          ) : ["collection", "site", "creative"].includes(k) ? (
            <img alt="" src={photoURL(w, a.collection.products[0].photo)} />
          ) : (
            <Icon />
          )}
          <span>
            {names[k]}
            <small>{label(w, k)}</small>
          </span>
        </button>
      );
    });
}
function Campaign({ w, postOnly = false }) {
  const a = w.assets,
    c = a.creative;
  return (
    <>
      <div className="creative">
        <b>{a.social?.name || a.brand.name}</b>
        <img src={photoURL(w, a.collection.products[0].photo)} alt="" />
        <p>{c.post}</p>
        <small>{a.social?.published ? "Posted" : "Instagram draft"}</small>
      </div>
      {!postOnly && (
        <>
          <div className="creative">
            <small>Sponsored · {a.ads?.state || "Draft"}</small>
            <img src={photoURL(w, a.collection.products.at(-1).photo)} alt="" />
            <h3>{c.headline}</h3>
            <p>{c.ad}</p>
          </div>
          <b>Audience</b>
          <p>{c.audience}</p>
        </>
      )}
    </>
  );
}
export function Asset({ w, k, open }) {
  const a = w.assets,
    b = a.brand;
  if (!a[k]) return null;
  return (
    <article className="detail enter">
      <span className="kicker">
        {names[k]} · {label(w, k)}
      </span>
      {k === "brand" ? (
        <>
          <Identity b={b} />
          <div className="swatches">
            {[b.ink, b.paper, b.accent].map((c, i) => (
              <i key={i} style={{ background: c }} />
            ))}
          </div>
          <p>{b.story}</p>
          {w.live && (
            <small>
              Color changes in brand chat appear in the shared shop.
            </small>
          )}
          {!b.approved && open && (
            <button className="primary" onClick={() => open("identity")}>
              Review brand
            </button>
          )}
        </>
      ) : k === "collection" ? (
        <>
          <p>{a.collection.reason}</p>
          {a.collection.products.map((p, i) => (
            <div className="creative" key={i}>
              <img alt={p.name} src={photoURL(w, p.photo)} />
              <h3>
                {p.name} · ${p.price}
              </h3>
              <p>{p.copy}</p>
            </div>
          ))}
        </>
      ) : k === "site" ? (
        <>
          {w.live && <ShopLink w={w} />}
          <ShopPreview shop={storefront(w)} />
        </>
      ) : k === "creative" ? (
        <Campaign w={w} />
      ) : k === "social" ? (
        <>
          <Identity b={b} />
          <h2>{a.social.name}</h2>
          <p>{a.social.bio}</p>
          {a.social.published ? (
            <Campaign w={w} postOnly />
          ) : (
            <p>No posts yet.</p>
          )}
        </>
      ) : k === "ads" ? (
        <>
          <h2>{a.ads.name}</h2>
          <p>{a.ads.state} · $0 spent</p>
          {a.creative && <Campaign w={w} />}
        </>
      ) : k === "pack" ? (
        <p>{a.pack.text}</p>
      ) : (
        <>
          <h2>{a[k].name}</h2>
          <p>
            {k === "domain"
              ? "Use the share link in Shop to visit your storefront."
              : "Checkout records orders without collecting payment details."}
          </p>
        </>
      )}
    </article>
  );
}
export function StudioTask({ w, t, open, visit, act, busy, back }) {
  const waiting = blocked(t, w.tasks),
    st = status(t, w.tasks),
    a = w.assets;
  const review = t.id === "identity",
    launch = t.id === "approve";
  const k =
    { open: "site", campaign: "creative", publish: "social", supplies: "pack" }[
      t.id
    ] || t.id;
  const ready = !waiting.length && !t.done;
  return (
    <article className="detail enter">
      <span className="kicker">
        {t.assignee === "owner" ? "For you" : "Claude"} · {st}
      </span>
      <h1>{t.title}</h1>
      <p>{t.description}</p>
      {waiting.length > 0 && (
        <>
          <h3>Waiting for</h3>
          {waiting.map((x) => (
            <button key={x.id} className="secondary" onClick={() => open(x.id)}>
              {x.title}
            </button>
          ))}
        </>
      )}
      {review && a.brand && (
        <>
          <Asset w={w} k="brand" />
          {ready && !w.sample && (
            <small>
              Want changes? Tell Claude in the chat below before approving.
            </small>
          )}
        </>
      )}
      {launch && !waiting.length && (
        <>
          {!t.done && (
            <p className="notice">
              Anyone with the link can see your photos and prices and place a
              test order. Accounts, ads, posts and purchases are simulated. No
              money changes hands.
            </p>
          )}
          <h3>Shop preview</h3>
          <ShopPreview shop={storefront(w)} />
          <h3>Launch campaign</h3>
          <Campaign w={w} />
          <h3>Packaging</h3>
          <p>{a.pack.text}</p>
        </>
      )}
      {a[k] && (
        <button className="secondary" onClick={() => visit("asset:" + k)}>
          View {names[k]}
        </button>
      )}
      {t.output && <p className="draft">{t.output}</p>}
      {t.done && <p>{t.result}</p>}
      {w.changed && (
        <p className="notice">
          The brief changed. Resolve it from Home to continue.
        </p>
      )}
      {ready && t.assignee === "owner" && (
        <button
          className="primary"
          disabled={busy || w.changed}
          onClick={async () => {
            if (await act("finish", { id: t.id, approve: true })) back();
          }}
        >
          {review
            ? "Approve brand"
            : launch
              ? "Launch my shop"
              : t.id === "knit"
                ? "Sweater finished"
                : "Mark packed"}
        </button>
      )}
      {st === "Retry" && (
        <p className="notice" role="status">
          {t.error || "This task was interrupted before it finished."}
        </p>
      )}
      {ready && t.assignee === "claude" && st !== "Drafting" && (
        <button
          className="secondary"
          disabled={busy || w.changed}
          onClick={() => act("draft", { id: t.id })}
        >
          {st === "Retry" ? "Retry" : "Start"}
        </button>
      )}
    </article>
  );
}

// A deliberately read-only experiment. The response never enters the scheduler.
export function ChangePreview({ send, version }) {
  const [change, C] = useState(""),
    [preview, P] = useState(null),
    [busy, B] = useState(false),
    [error, E] = useState("");
  return (
    <details className="experiment">
      <summary>Explore a change · experiment</summary>
      <p>
        See what Claude would change given your current business. This preview
        leaves the brief, shop and tasks untouched.
      </p>
      <textarea
        aria-label="What changed?"
        placeholder="I’ll be away for two weeks starting tomorrow."
        value={change}
        disabled={busy}
        onChange={(e) => {
          C(e.target.value);
          P(null);
          E("");
        }}
      />
      <button
        className="secondary"
        disabled={busy || !change.trim()}
        onClick={async () => {
          B(true);
          E("");
          P(null);
          try {
            P(
              (await send({ action: "exploreChange", change, version }))
                .preview,
            );
          } catch (e) {
            E(e.message);
          } finally {
            B(false);
          }
        }}
      >
        {busy ? "Considering the change…" : "Preview the impact"}
      </button>
      {error && <p role="alert">{error}</p>}
      {preview && (
        <section aria-live="polite">
          <h3>What’s affected</h3>
          <p>{preview.impact}</p>
          <h3>What I’d do</h3>
          <ul>
            {preview.actions.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
          <h3>What I’d need from you</h3>
          <p>{preview.owner}</p>
        </section>
      )}
    </details>
  );
}
