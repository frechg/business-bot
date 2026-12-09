import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUpRight, X } from "lucide-react";
import { designFor } from "./shop-design.js";
import "./boutique.css";
const mark = {
  loop: "M24 39C7 32 5 14 15 12C27 9 28 33 17 35M24 39C41 32 43 14 33 12C21 9 20 33 31 35M24 39V44",
  ridge: "M4 34L18 11L32 34M16 34L30 11L44 34M11 34L18 23L25 34",
  star: "M24 3V45M3 24H45M9 9L39 39M39 9L9 39M24 3L29 12M24 3L19 12M24 45L19 36M24 45L29 36",
};
export function Identity({ b, mini = false }) {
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

function theme(b) {
  return { "--cloth": b.paper, "--thread": b.ink, "--dye": b.accent };
}
function jump(ref) {
  ref.current?.scrollIntoView({ block: "start" });
  ref.current?.focus({ preventScroll: true });
}
function Shop({ shop, select }) {
  const { brand, site, products, closed } = shop;
  const d = designFor(site, products, brand);
  const collection = useRef(null),
    studio = useRef(null),
    top = useRef(null);
  const featured = products[d.featured];
  const order = [
    d.featured,
    ...products.map((_, i) => i).filter((i) => i !== d.featured),
  ];
  const note = (
    <section className="shopNote" ref={studio} tabIndex={-1}>
      <span className="shopLabel">From the studio</span>
      <h2>{d.noteTitle}</h2>
      <p>{d.note}</p>
    </section>
  );
  return (
    <section
      className={"boutique type-" + d.type}
      style={theme(brand)}
      ref={top}
      tabIndex={-1}
    >
      <div className="shopAvailability">
        {closed ? "Commissions full" : "One commission available"}
      </div>
      <header className="shopMast">
        <button onClick={() => jump(collection)}>Collection</button>
        <Identity b={brand} mini />
        <button onClick={() => jump(studio)}>Studio</button>
      </header>
      <div className={"shopCover cover-" + d.cover}>
        <div className={"coverImage image-" + d.image} aria-hidden="true">
          <img
            alt=""
            fetchPriority="high"
            src={d.image === "coast" ? "/coast.jpg" : featured.photo}
          />
        </div>
        <div className="coverWords">
          <span className="shopLabel">Hand knit to order</span>
          <h2>{site.headline}</h2>
          <button onClick={() => jump(collection)}>
            View collection <ArrowDown size={15} />
          </button>
        </div>
      </div>
      <p className="shopWelcome">{site.intro}</p>
      {d.notePosition === "before" && note}
      <section ref={collection} tabIndex={-1} className="shopCollection">
        <div className="collectionHeading">
          <h2>{d.collectionTitle}</h2>
          <span className="shopLabel">
            {products.length} {products.length === 1 ? "piece" : "pieces"}
          </span>
        </div>
        <div
          className={
            "pieces " + (products.length === 1 ? "lookbook" : d.collection)
          }
        >
          {order.map((i) => {
            const p = products[i];
            // Keep the buying control near the product. Preserve every paragraph.
            const paragraphs = p.copy.split(/\n\s*\n/);
            const short = p.copy.length > 420 && paragraphs.length > 1;

            return (
              <article key={i}>
                <img src={p.photo} alt={p.name} />
                <div className="pieceWords">
                  <h3>{p.name}</h3>
                  <span className="piecePrice">
                    ${p.price.toLocaleString("en-US")} USD
                  </span>
                  <p>{short ? paragraphs[0] : p.copy}</p>
                  {closed ? (
                    <span className="shopLabel">Books closed</span>
                  ) : select ? (
                    <button
                      className="shopOrder"
                      aria-label={"Order " + p.name}
                      onClick={() => select(i)}
                    >
                      Choose size <ArrowUpRight />
                    </button>
                  ) : (
                    <span className="shopLabel">Sizes XS – XL</span>
                  )}
                  {short && (
                    <details className="pieceDetails">
                      <summary>Details and fit</summary>
                      <p>{paragraphs.slice(1).join("\n\n")}</p>
                    </details>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
      {d.notePosition === "after" && note}
      <div className="shopEnd">
        <strong>{brand.name}</strong>
        <span>{brand.tagline}</span>
        <button onClick={() => jump(top)}>Back to top ↑</button>
      </div>
    </section>
  );
}
export function ShopPreview({ shop }) {
  const [expanded, set] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (expanded) ref.current?.showModal();
  }, [expanded]);
  return (
    <>
      <button className="expandShop" onClick={() => set(true)}>
        View full website <ArrowUpRight />
      </button>
      <Shop shop={shop} />
      {expanded && (
        <dialog
          className="shopWindow"
          ref={ref}
          aria-label="Shop preview"
          onClose={() => set(false)}
        >
          <div className="windowBar">
            Shop preview{" "}
            <button
              aria-label="Close preview"
              onClick={() => ref.current.close()}
            >
              <X />
            </button>
          </div>
          <Shop shop={shop} />
        </dialog>
      )}
    </>
  );
}
export function CustomerShop({ shop, send, refresh }) {
  const [pick, set] = useState(null),
    [state, S] = useState("");
  const lastScroll = useRef(0);
  const p = shop.products[pick];
  useEffect(() => {
    document.title = shop.brand.name + " · Knitwear";
  }, [shop.brand.name]);
  function back() {
    set(null);
    S("");
    requestAnimationFrame(() => window.scrollTo(0, lastScroll.current));
  }
  return (
    <main className="customerShop" style={theme(shop.brand)}>
      {state === "done" ? (
        <section className="shopCheckout" role="status">
          <Identity b={shop.brand} mini />
          <h1>Your order is in!</h1>
          <p>The maker received your request.</p>
          <button className="shopOrder" onClick={back}>
            Back to shop
          </button>
        </section>
      ) : p ? (
        <form
          className="shopCheckout"
          onSubmit={async (e) => {
            e.preventDefault();
            if (state === "busy" || shop.closed) return;
            const f = new FormData(e.currentTarget);
            S("busy");
            try {
              await send({
                product: pick,
                name: f.get("name"),
                size: f.get("size"),
              });
              S("done");
              window.scrollTo(0, 0);
            } catch (err) {
              S(err.message);
            }
            refresh();
          }}
        >
          <button
            type="button"
            className="shopBack"
            disabled={state === "busy"}
            onClick={back}
          >
            <ArrowLeft /> Back to shop
          </button>
          <h1>Reserve your knit</h1>
          <div className="checkoutPiece">
            <img src={p.photo} alt="" />
            <div>
              {p.name}
              <br />${p.price.toLocaleString("en-US")} USD
            </div>
          </div>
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
            Use a nickname. This sends a test order to the maker. No payment or
            shipping.
          </p>
          {state && state !== "busy" && <p role="alert">{state}</p>}
          <button
            className="shopOrder"
            disabled={shop.closed || state === "busy"}
          >
            {shop.closed
              ? "Commissions full"
              : state === "busy"
                ? "Placing order…"
                : "Place test order"}
          </button>
        </form>
      ) : (
        <Shop
          shop={shop}
          select={(i) => {
            lastScroll.current = window.scrollY;
            set(i);
            window.scrollTo(0, 0);
          }}
        />
      )}
    </main>
  );
}
