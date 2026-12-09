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
const simulated = ["domain", "social", "ads", "payments", "pack"];
export const assetTask = (w, key) =>
  key === "brand" && !w.assets.brand?.approved ? "identity" : key;
const mark = {
  loop: "M24 39C7 32 5 14 15 12C27 9 28 33 17 35M24 39C41 32 43 14 33 12C21 9 20 33 31 35M24 39V44",
  ridge: "M4 34L18 11L32 34M16 34L30 11L44 34M11 34L18 23L25 34",
  star: "M24 3V45M3 24H45M9 9L39 39M39 9L9 39M24 3L29 12M24 3L19 12M24 45L19 36M24 45L29 36",
};
function Identity({ b, mini = false }) {
  return (
    <div
      className={"identity" + (mini ? " mini" : "")}
      style={{
        background: b.paper,
        color: b.ink,
        fontFamily: b.style === "sans" ? "system-ui" : "Georgia",
      }}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path
          d={mark[b.mark]}
          stroke={b.accent}
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      <strong>{b.name}</strong>
      {!mini && <div>{b.tagline}</div>}
    </div>
  );
}
function Shop({ shop, select }) {
  return (
    <section className="boutique" style={{ "--inkShop": shop.brand.ink }}>
      <Identity b={shop.brand} />
      <div className="shopIntro">
        <h2>{shop.site.headline}</h2>
        <p>{shop.site.intro}</p>
        <b>{shop.closed ? "Commissions full" : "One commission available"}</b>
      </div>
      {shop.products.map((p, i) => (
        <article key={i}>
          <img src={p.photo} alt={p.name} />
          <h3>
            {p.name} · ${p.price}
          </h3>
          <p>{p.copy}</p>
          {select && (
            <button
              className="primary"
              disabled={shop.closed}
              onClick={() => select(i)}
            >
              Order {p.name}
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
export function CustomerShop({ shop, send, refresh }) {
  const [pick, set] = useState(null),
    [state, S] = useState("");
  const p = shop.products[pick];
  return (
    <main className="mobile customerShop">
      <p className="notice">Demo shop · No payment or shipping</p>
      {state === "done" ? (
        <>
          <h1>Your order is in!</h1>
          <p>The maker now has your demo commission. No payment was taken.</p>
        </>
      ) : p ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            S("busy");
            try {
              await send({
                product: pick,
                name: f.get("name"),
                size: f.get("size"),
              });
              S("done");
            } catch (err) {
              S(err.message);
            }
            refresh();
          }}
        >
          <h2>
            {p.name} · ${p.price}
          </h2>
          <label>
            First name or nickname
            <input name="name" required maxLength="120" />
          </label>
          <label>
            Size
            <select name="size" defaultValue="M">
              {["XS", "S", "M", "L", "XL"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <p>
            Use a fictional name. The maker sees this order. In live mode Claude
            uses it to draft a reply.
          </p>
          {state && state !== "busy" && <p role="alert">{state}</p>}
          <button
            className="primary"
            disabled={shop.closed || state === "busy"}
          >
            Place demo order
          </button>
          <button
            type="button"
            className="secondary"
            disabled={state === "busy"}
            onClick={() => {
              set(null);
              S("");
            }}
          >
            Back to shop
          </button>
        </form>
      ) : (
        <Shop shop={shop} select={set} />
      )}
    </main>
  );
}
export function ShopLink({ w }) {
  const url = location.origin + "/boutique/" + w.shopKey;
  return (
    <section className="shopLink">
      <a className="primary" href={url} target="_blank" rel="noreferrer">
        {w.sale ? "Visit demo shop" : "Visit shop and place a demo order"}{" "}
        <ArrowRight />
      </a>
      <small>
        Share this demo link. A local preview only works on this computer.
      </small>
      <input
        aria-label="Demo shop address"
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
    site: w.sale ? "Full" : w.live ? "Open · demo" : "Preview",
    domain: a.domain?.name,
    social: a.social?.name,
    ads: a.ads?.state,
    payments: "Test mode",
    pack: a.pack?.state,
    creative: a.social?.published ? "Published · simulation" : "Draft",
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
            {simulated.includes(k) && <small>Simulation</small>}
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
        <small>
          {a.social?.published ? "Posted · simulation" : "Instagram draft"}
        </small>
      </div>
      {!postOnly && (
        <>
          <div className="creative">
            <small>Sponsored · {a.ads?.state || "Draft"} · Simulation</small>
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
      {simulated.includes(k) && (
        <p className="notice">
          Simulation only. No external account, purchase or payment.
        </p>
      )}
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
              Color changes in brand chat appear in the shared demo shop.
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
          <Shop shop={storefront(w)} />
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
              ? "Reserved in this demo. Use the shop link to visit the storefront."
              : "Checkout accepts a demo order without collecting payment details."}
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
        {t.kind === "simulate" ? " · Simulation" : ""}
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
          <p className="notice">
            Opening makes the shop, product photos and prices visible to anyone
            with the demo link. Instagram, ads, payments and packaging orders
            are simulated. No money is spent and no real campaign is published.
          </p>
          <h3>Shop preview</h3>
          <Shop shop={storefront(w)} />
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
              ? "Open demo shop and simulate launch"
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
