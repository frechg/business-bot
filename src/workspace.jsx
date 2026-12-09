import {
  ChangePreview,
  Asset,
  Tiles,
  StudioTask,
  ShopLink,
  assetTask,
} from "./studio.jsx";
import { photoURL, launchPhase } from "./launch.js";
import React, { useState as useS, useEffect, useRef } from "react";
import {
  Home,
  UserRound,
  UsersRound,
  ShoppingBag,
  LayoutGrid,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Plus,
  Mic,
  X,
  Ellipsis,
  Check,
  BookOpen,
  Menu,
  LoaderCircle,
  Circle,
  FileText,
  MessageCircle,
  LockKeyhole,
  RotateCcw,
} from "lucide-react";
import { ideas, fields, blocked, planExpired, status } from "./briefs.js";
import { customers, latest, workGroups, workSummary } from "./home.js";
import "./workspace.css";

function Modal({ children, close, label, chat = false }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    const viewport = window.visualViewport;
    function fit() {
      if (chat && viewport) {
        el.style.height =
          Math.min(window.innerHeight * 0.94, viewport.height) + "px";
        el.style.bottom =
          Math.max(
            0,
            window.innerHeight - viewport.height - viewport.offsetTop,
          ) + "px";
      }
    }
    fit();
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    return () => {
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      el.close();
    };
  }, []);
  return (
    <dialog
      aria-label={label}
      ref={ref}
      className={chat ? "conversation" : "options"}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">{children}</div>
    </dialog>
  );
}
function Close({ on }) {
  return (
    <button type="button" className="round" aria-label="Close" onClick={on}>
      <X />
    </button>
  );
}
function Landing({ choose, w, busy }) {
  return (
    <section className="welcome enter">
      <h1>
        What would you
        <br />
        love to do?
      </h1>
      <p>
        Here are two ways to turn your love of knitting into a business of your
        own.
      </p>
      {Object.entries(ideas).map(([key, b]) => (
        <button
          className="idea"
          key={key}
          disabled={busy}
          onClick={() => choose(key)}
        >
          <img src={key === "studio" ? "/coast.jpg" : "/rust.jpg"} alt="" />
          <span>
            <strong>{w?.idea === key ? w.brief.title : b.title}</strong>
            <small>
              {w?.idea === key
                ? "Continue your brief"
                : key === "studio"
                  ? "Launch your own label, one commission at a time."
                  : "Teach a beginner on Saturday mornings."}
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
      <button className="idea discover" disabled>
        <span className="star">✳</span>
        <span>
          <strong>Find another idea</strong>
          <small>Explore possibilities with Claude</small>
        </span>
      </button>
    </section>
  );
}
function Brief({ b, changed, w }) {
  return (
    <article className="paper">
      <span className="kicker">Business brief</span>
      <h2>{b.title}</h2>
      <p>{b.offer}</p>
      {changed && (
        <p className="notice">
          Your existing plan still follows the original brief. New conversations
          use this version.
        </p>
      )}
      {Object.entries(fields)
        .slice(2)
        .map(([k, v]) => (
          <section key={k}>
            <b>{v}</b>
            <p>{b[k]}</p>
          </section>
        ))}
      {w.journey && (
        <>
          <section>
            <b>Making and selling</b>
            <p>
              {w.details ||
                "Tell Claude about your pieces, materials, time and preferences. You can also start with the example sweaters."}
            </p>
          </section>
          <section>
            <b>Product photos</b>
            {w.photos.length ? (
              w.photos.map((_, i) => (
                <img
                  key={i}
                  className="briefPhoto"
                  src={photoURL(w, String(i))}
                  alt={"Product " + (i + 1)}
                />
              ))
            ) : (
              <>
                <div className="exampleKnits">
                  <img src="/cream.jpg" alt="Cream example knit" />
                  <img src="/rust.jpg" alt="Rust example knit" />
                </div>
                <p>
                  Example knits. You can share your own photos before starting.
                </p>
              </>
            )}
          </section>
          {w.strategy && (
            <section>
              <b>Launch approach</b>
              <p>{w.strategy}</p>
            </section>
          )}
          {w.assets.brand?.approved && (
            <section>
              <b>Approved identity</b>
              <p>
                {w.assets.brand.name} · {w.assets.brand.tagline}
              </p>
            </section>
          )}
          <section>
            <b>Demo boundaries</b>
            <p>
              One commission. You approve the brand and shop. Accounts, posts,
              ads, purchases and payment are simulated. Later edits do not
              change a live shop.
            </p>
          </section>
        </>
      )}
    </article>
  );
}
function TaskRow({ t, tasks, open, i = 0 }) {
  const st = status(t, tasks),
    wait = blocked(t, tasks),
    Icon =
      {
        Done: Check,
        Waiting: LockKeyhole,
        Drafting: LoaderCircle,
        "For review": FileText,
      }[st] || Circle;
  return (
    <button
      className="job"
      style={{ "--lag": Math.min(i, 7) * 65 + "ms" }}
      onClick={() => open(t.id)}
    >
      <span className={"badge " + st.split(" ")[0]}>
        <Icon />
      </span>
      <span>
        <b>{t.title}</b>
        <small>
          {t.kind === "simulate" ? "Simulation · " : ""}
          {wait.length
            ? (t.assignee === "claude" ? "Claude" : "You") +
              " · Waiting for “" +
              wait.map((x) => x.title).join("” and “") +
              "”"
            : t.automatic
              ? t.result?.length <= 170
                ? t.result
                : "Handled by Claude"
              : st}
        </small>
      </span>
      <ChevronRight />
    </button>
  );
}
function HomeCard({ who, w, visit, open }) {
  const mine = who === "owner",
    info = workSummary(w.tasks, who, w.changed);
  return (
    <section className={mine ? "mine" : "theirs"}>
      <div
        className={`taskStack${info.highlight ? " highlighted" : ""}`}
        data-depth={Math.min(info.count || 1, 3)}
      >
        <div className="cardFace">
          <button
            className="cardTop"
            onClick={() => visit(who)}
            aria-label={`${mine ? "For you" : "Claude"}, ${info.label}. View all tasks`}
          >
            <span className="cardWho">
              {mine ? (
                <UserRound aria-hidden="true" />
              ) : (
                <span
                  aria-hidden="true"
                  className={"star " + (info.moving ? "spin" : "")}
                >
                  ✳
                </span>
              )}
              {mine ? "For you" : "Claude"}
            </span>
            <small>{info.label}</small>
            <ChevronRight aria-hidden="true" />
          </button>
          <button
            className="homeCard"
            onClick={() => (info.task ? open(info.task) : visit(who))}
          >
            <span className="cardCopy">
              <span className="cardAction">{info.text}</span>
              <span className="cardHint">{info.hint}</span>
            </span>
            <span className="cardIcon" aria-hidden="true">
              {info.highlight && !w.journey ? (
                <MessageCircle />
              ) : (
                <ArrowRight />
              )}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
function Dashboard({ w, orders, visit, open, act, busy }) {
  const lesson = w.idea === "lessons",
    news = latest(w, orders),
    Link = news.page || news.task ? "button" : "div";
  return (
    <section className="dashboard enter" aria-label="Business home">
      <button className="studioBanner" onClick={() => visit("brief")}>
        <img
          alt=""
          src={
            w.assets?.collection
              ? photoURL(w, w.assets.collection.products[0].photo)
              : lesson
                ? "/rust.jpg"
                : "/coast.jpg"
          }
        />
        <span>
          <small>{w.sale ? "First order received ✓" : "First objective"}</small>
          <strong>
            {w.sale ? "Your first commission" : w.approved.objective}
          </strong>
        </span>
      </button>
      <div className="ledger">
        <button onClick={() => visit("customers")}>
          <UsersRound aria-hidden="true" />
          {lesson ? "Students" : "Customers"}
          <b>{customers(orders).length}</b>
        </button>
        <button onClick={() => visit("orders")}>
          <ShoppingBag aria-hidden="true" />
          {lesson ? "Bookings" : "Orders"}
          <b>{orders.length}</b>
        </button>
      </div>
      {!w.journey && w.changed && news.page !== "brief" && (
        <p className="notice">
          The brief changed. Automatic drafts are paused.
        </p>
      )}
      {w.journey && w.changed && (
        <section className="notice">
          <p>
            Work is paused. Start a new plan from this brief in the menu, or
            restore the approved brief to continue.
          </p>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => act("keepPlan")}
          >
            Restore approved brief
          </button>
        </section>
      )}
      {!(w.journey && w.changed) && (
        <Link
          className="dispatch"
          aria-live="polite"
          onClick={
            Link === "button"
              ? () => (news.task ? open(news.task) : visit(news.page))
              : undefined
          }
        >
          <span className="kicker">
            {news.label}
            {w.sample && !news.page ? " · Example" : ""}
          </span>
          <span className="dispatchText">
            <span>{news.text}</span>
            {Link === "button" && <ChevronRight aria-hidden="true" />}
          </span>
        </Link>
      )}
      {w.journey && w.live && !w.sale && <ShopLink w={w} />}
      <HomeCard who="owner" {...{ w, visit, open }} />
      <HomeCard who="claude" {...{ w, visit, open }} />
      {w.journey && (
        <p className="launchNote">
          {w.sample ? "Example launch. " : ""}Accounts, purchases, social posts,
          ads and payments are simulated. Only the demo shop accepts an order.
        </p>
      )}
    </section>
  );
}
function Records({ w, orders, page, chat, sample }) {
  const people = page === "customers",
    lesson = w.idea === "lessons",
    noun = lesson ? "booking" : "order";
  const title = people
    ? lesson
      ? "Students"
      : "Customers"
    : lesson
      ? "Bookings"
      : "Orders";
  return (
    <section className="detail enter">
      <h1>{title}</h1>
      <p>
        {orders.length
          ? "These are the " + noun + "s you’ve recorded."
          : "No " + noun + "s recorded yet."}{" "}
        {people ? "Matching names are grouped together." : ""}
      </p>
      {people
        ? customers(orders).map((person) => (
            <section key={person.name}>
              <h3>{person.name}</h3>
              {person.orders.map((o) => (
                <p key={o.id}>{o.item}</p>
              ))}
            </section>
          ))
        : orders
            .slice()
            .reverse()
            .map((o) => (
              <section key={o.id}>
                <h3>{o.customer}</h3>
                <p>{o.item}</p>
              </section>
            ))}
      {w.journey ? (
        <>
          {w.sale && (
            <>
              <p>Demo order · ${w.sale.price} · No payment taken</p>
              {w.tasks.find((t) => t.id === "reply")?.output && (
                <>
                  <h3>Confirmation draft · Unsent</h3>
                  <p>{w.tasks.find((t) => t.id === "reply").output}</p>
                </>
              )}
            </>
          )}
          {w.live && <ShopLink w={w} />}
        </>
      ) : sample ? (
        <small>Recording {noun}s requires live chat.</small>
      ) : (
        <>
          <button className="primary" onClick={() => chat()}>
            Tell Claude about {lesson ? "a booking" : "an order"}
          </button>
          <small>
            Use a first name or nickname and say what they{" "}
            {lesson ? "booked" : "ordered"}. Confirm the details in chat to
            save. No message or payment is sent.
          </small>
        </>
      )}
    </section>
  );
}
function WorkList({ w, who, open }) {
  const groups = workGroups(w.tasks, who);
  return (
    <section className="workView enter">
      <h1>{who === "owner" ? "For you" : "Claude’s work"}</h1>
      {!groups.length && <p>Nothing here yet.</p>}
      {groups.map(([name, rows]) => (
        <section key={name}>
          <h3>
            {name} <small>{rows.length}</small>
          </h3>
          <div className="list">
            {rows.map((t, i) => (
              <TaskRow key={t.id} {...{ t, i, tasks: w.tasks, open }} />
            ))}
          </div>
        </section>
      ))}
      <footer>
        {w.journey
          ? "External operations are simulated. Only the demo checkout is interactive."
          : w.sample
            ? "Example tasks and sample drafts."
            : "Claude starts drafts as prerequisites are completed."}{" "}
        {!w.journey && "Nothing is published, sent or purchased."}
      </footer>
    </section>
  );
}
function Work({ w, open, act, busy, starting, visit, orders }) {
  const tasks = w.tasks || [],
    failed = w.error || planExpired(w.planning);
  if (tasks.length)
    return <Dashboard {...{ w, open, visit, orders, act, busy }} />;
  return (
    <section className="workView">
      {failed ? (
        <div className="notice">
          <p>{w.error || "Planning was interrupted."}</p>
          <button
            className="primary"
            disabled={busy}
            onClick={() => act("plan")}
          >
            Try again
          </button>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => act("plan", { sample: true })}
          >
            Use an example plan
          </button>
        </div>
      ) : (
        <div className="planning" role="status">
          <span className="star" aria-hidden="true">
            ✳
          </span>
          <h2>
            {starting ? "Starting your business…" : "Creating the plan..."}
          </h2>
        </div>
      )}
    </section>
  );
}
function Detail({ t, tasks, open, act, busy, sample }) {
  const waiting = blocked(t, tasks),
    next = tasks.filter((x) => x.dependsOn.includes(t.id)),
    st = status(t, tasks);
  return (
    <article className="detail enter">
      <span className="kicker">
        {t.assignee === "owner" ? "Your task" : "Claude’s task"} · {st}
      </span>
      <h1>{t.title}</h1>
      <p>{t.description}</p>
      <h3>Done when</h3>
      <p>{t.completion}</p>
      {t.output && (
        <div className="draft">
          <span className="kicker">
            {sample ? "Example" : "Claude’s work"} ·{" "}
            {t.done ? "Completed" : "For review"}
          </span>
          <p>{t.output}</p>
        </div>
      )}
      {t.result && !t.automatic && t.result !== t.output && (
        <>
          <h3>Your result</h3>
          <p>{t.result}</p>
        </>
      )}
      {st === "Drafting" && (
        <p role="status">
          <LoaderCircle className="spin" /> Preparing a draft…
        </p>
      )}
      {st === "Retry" && (
        <p className="notice">
          {t.error || "Draft interrupted. You can try again."}
        </p>
      )}
      {["Ready", "Retry"].includes(st) && t.assignee === "claude" && (
        <button
          className="secondary"
          disabled={busy}
          onClick={() => act("draft", { id: t.id })}
        >
          Prepare draft
        </button>
      )}
      {!t.done && !waiting.length && st !== "Drafting" && (
        <>
          <button
            className="primary"
            disabled={busy}
            onClick={() => act("finish", { id: t.id })}
          >
            Mark complete
          </button>
        </>
      )}
      {[
        [tasks.filter((x) => t.dependsOn.includes(x.id)), "Depends on"],
        [next, "Unlocks"],
      ].map(([rows, title]) =>
        rows.length ? (
          <section key={title}>
            <h3>{title}</h3>
            <div className="list">
              {rows.map((x) => (
                <TaskRow key={x.id} t={x} {...{ tasks, open }} />
              ))}
            </div>
          </section>
        ) : null,
      )}
    </article>
  );
}
async function jpeg(file) {
  const img = await createImageBitmap(file),
    canvas = document.createElement("canvas"),
    scale = Math.min(1, 900 / Math.max(img.width, img.height));
  canvas.width = Math.max(1, img.width * scale);
  canvas.height = Math.max(1, img.height * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  for (const quality of [0.72, 0.58, 0.42]) {
    const data = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (data && data.length <= 550000) return data;
  }
  throw Error("Image too large");
}
function Thinking() {
  return (
    <div
      className="bubble assistant dots"
      role="status"
      aria-label="Claude is responding"
    >
      <i />
      <i />
      <i />
    </div>
  );
}
function Composer({
  submit,
  busy,
  disabled,
  initial,
  scope,
  textOnly,
  savePhoto,
  onDraft,
}) {
  const [text, set] = useS(""),
    [image, pic] = useS(""),
    [note, N] = useS(""),
    [listening, L] = useS(false);
  const file = useRef(),
    input = useRef(),
    speech = useRef();
  useEffect(() => {
    if (initial === "file") file.current.click();
    if (initial === "mic") voice();
    if (initial === "type") input.current.focus();
    return () => speech.current?.abort();
  }, []);
  useEffect(() => {
    onDraft(!!(text.trim() || image));
    return () => onDraft(false);
  }, [text, image, onDraft]);
  function voice() {
    if (listening) {
      speech.current?.stop();
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR)
      return N(
        "Voice input isn’t available in this browser. Try keyboard dictation.",
      );
    const rec = (speech.current = new SR());
    rec.onresult = (e) =>
      set((v) => (v + " " + e.results[0][0].transcript).trim());
    rec.onerror = () =>
      N(
        "Dictation unavailable. Check microphone permission or use your keyboard.",
      );
    rec.onend = () => L(false);
    try {
      N("");
      rec.start();
      L(true);
    } catch {
      N("Couldn’t start dictation.");
    }
  }
  async function send(e) {
    e.preventDefault();
    if (disabled || busy || (!text.trim() && !image)) return;
    const sent = text.trim() || "Please look at this photo.";
    set("");
    pic("");
    N("");
    if (!(await submit(sent, image))) {
      set(text);
      pic(image);
    }
  }
  return (
    <form className="compose" onSubmit={send}>
      {note && <small role="status">{note}</small>}
      {image && (
        <div className="line">
          <img
            width="48"
            alt="Attached"
            src={"data:image/jpeg;base64," + image}
          />
          <small>
            {savePhoto
              ? "Saved with your brief for use in the demo shop"
              : "Sent with this message only"}
          </small>
          <Close on={() => pic("")} />
        </div>
      )}
      <div className="pill">
        <input
          hidden
          type="file"
          ref={file}
          accept="image/*"
          onChange={async (e) => {
            let f = e.target.files[0];
            e.target.value = "";
            if (f)
              try {
                pic(await jpeg(f));
                N("");
              } catch {
                N("Choose a smaller JPEG or PNG.");
              }
          }}
        />
        <button
          type="button"
          disabled={busy || disabled || textOnly}
          aria-label="Attach photo"
          onClick={() => file.current.click()}
        >
          <Plus />
        </button>
        <textarea
          ref={input}
          rows="1"
          aria-label="Message Claude"
          readOnly={busy || disabled}
          placeholder={
            scope === "the brief"
              ? "Ask Claude to change the brief…"
              : scope === "reply"
                ? "Reply to Claude…"
                : "Ask about " + scope
          }
          value={text}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing)
              send(e);
          }}
        />
        {text.trim() || image ? (
          <button
            className="send"
            aria-label="Send message"
            disabled={busy || disabled}
          >
            <ArrowUp />
          </button>
        ) : (
          <button
            type="button"
            disabled={busy || disabled}
            aria-label="Dictate"
            aria-pressed={listening}
            onClick={voice}
          >
            <Mic />
          </button>
        )}
      </div>
    </form>
  );
}
export function Workspace({ s, send, update, refresh }) {
  const w = s.workspace,
    started = !!w?.approved,
    sample = s.mode === "Sample";
  const [unsent, setUnsent] = useS(false);
  const [pending, setPending] = useS(null);
  const [example, setExample] = useS(false);
  const [tab, T] = useS("work"),
    [page, P] = useS(""),
    [sheet, S] = useS(null),
    [inside, I] = useS(false),
    [settings, M] = useS(false),
    [busy, B] = useS(""),
    [error, E] = useS(""),
    [starting, A] = useS(false),
    [closing, C] = useS(false);
  const lock = useRef(false),
    threadEnd = useRef(),
    history = useRef([]);
  const task = w?.tasks?.find((t) => "task:" + t.id === page),
    key = sheet?.key,
    conversation = w?.tasks?.find((t) => "task:" + t.id === key),
    ownerTask =
      !w?.journey && conversation?.assignee === "owner" ? conversation : null,
    waitingOn = ownerTask ? blocked(ownerTask, w.tasks) : [],
    brief = key === "brief",
    messages = w?.threads[key] || [],
    responding =
      pending?.thread === key && !!pending && messages.length === pending.count,
    scope =
      brief || inside
        ? "the brief"
        : key === "main"
          ? "your business"
          : "this task";
  function go(p) {
    P(p);
    window.scrollTo(0, 0);
    E("");
  }
  function visit(next) {
    history.current.push(page);
    go(next);
  }
  function open(id) {
    const selected = w.tasks.find((t) => t.id === id);
    if (!w.journey && selected?.assignee === "owner") {
      const thread = "task:" + id;
      chat("none", thread);
      if (
        !selected.done &&
        !blocked(selected, w.tasks).length &&
        !w.threads[thread]?.length
      )
        act("openTask", { id });
      return;
    }
    history.current.push(page);
    go("task:" + id);
  }
  function switchTab(t) {
    history.current = [];
    T(t);
    go("");
  }
  function dismiss() {
    C(true);
    setTimeout(
      () => {
        S(null);
        C(false);
        I(false);
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 230,
    );
  }
  function chat(
    initial = "type",
    k = task
      ? "task:" + task.id
      : page.startsWith("asset:")
        ? "task:" + assetTask(w, page.slice(6))
        : page === "brief"
          ? "brief"
          : "main",
  ) {
    E("");
    I(false);
    S({ key: k, initial });
  }
  async function act(action, data = {}) {
    if (lock.current) return false;
    lock.current = true;
    B(action);
    E("");
    try {
      let v;
      try {
        v = await send({ action, version: s.version, ...data });
      } catch (e) {
        // A parallel draft may have advanced the row version while this task was open.
        if (
          !["finish", "draft", "openTask", "chat", "recordOrder"].includes(
            action,
          ) ||
          !e.message.includes("changed")
        )
          throw e;
        const current = await send();
        const target = (x) => x.workspace?.tasks?.find((t) => t.id === data.id);
        if (
          current.id !== s.id ||
          (data.approve &&
            (current.workspace?.shopKey !== w.shopKey ||
              JSON.stringify(
                data.id === "identity"
                  ? current.workspace?.assets.brand
                  : current.workspace?.assets,
              ) !==
                JSON.stringify(
                  data.id === "identity" ? w.assets.brand : w.assets,
                ))) ||
          (action === "chat" &&
            ((["task:identity", "task:brand"].includes(data.thread) &&
              (current.workspace?.shopKey !== w.shopKey ||
                JSON.stringify(current.workspace?.assets?.brand) !==
                  JSON.stringify(w.assets?.brand))) ||
              JSON.stringify(current.workspace?.brief) !==
                JSON.stringify(w.brief) ||
              JSON.stringify(current.workspace?.threads[data.thread]) !==
                JSON.stringify(w.threads[data.thread]))) ||
          JSON.stringify(target(current)) !== JSON.stringify(target(s))
        )
          throw e;
        v = await send({ action, version: current.version, ...data });
      }
      update(v);
      return true;
    } catch (e) {
      E(e.message);
      refresh();
      return false;
    } finally {
      lock.current = false;
      B("");
    }
  }
  async function choose(idea) {
    if (
      w &&
      w.idea !== idea &&
      !confirm(
        "Replace this draft brief and its conversation with the other idea?",
      )
    )
      return;
    if (
      await act("choose", {
        idea,
        journey: !new URLSearchParams(location.search).has("planner"),
      })
    )
      chat("none", "brief");
  }
  async function start() {
    if (busy) return;
    switchTab("work");
    const began = performance.now();
    A(true);
    dismiss();
    if (await act("plan", { sample: example })) {
      // Give the opening message time to be read while planning runs.
      const remaining = 1500 - (performance.now() - began);
      if (remaining > 0) await new Promise((r) => setTimeout(r, remaining));
    }
    A(false);
  }
  useEffect(() => {
    if (!inside && threadEnd.current) {
      const thread = threadEnd.current.parentElement;
      thread.scrollTop = thread.scrollHeight;
    }
  }, [messages.length, inside, key, responding]);
  const err = error && (
    <div className="error" role="alert">
      {error}
    </div>
  );
  const briefView = w && <Brief b={w.brief} changed={w.changed} w={w} />;
  const detail = !!page;
  const orders = w?.journey ? (w.sale ? [w.sale] : []) : s.orders || [];
  const tabRoot = (started || starting) && !detail;
  return (
    <main className={"mobile " + (sheet && !closing ? "chatOpen" : "")}>
      <header className={tabRoot ? "mast tabHeader" : "mast"}>
        {tabRoot ? (
          <>
            <button
              className="round"
              aria-label="Open menu"
              aria-haspopup="dialog"
              onClick={() => M(true)}
            >
              <Menu />
            </button>
            <strong className="businessName">
              {w.assets?.brand?.approved ? w.assets.brand.name : w.brief.title}
            </strong>
          </>
        ) : (
          <>
            {detail ? (
              <button
                className="round"
                aria-label="Back"
                onClick={() => go(history.current.pop() || "")}
              >
                <ArrowLeft />
              </button>
            ) : (
              <span className="star" aria-hidden="true">
                ✳
              </span>
            )}
            <button
              className="round"
              aria-label="Demo settings"
              onClick={() => M(true)}
            >
              <Ellipsis />
            </button>
          </>
        )}
      </header>
      {!sheet && !settings && err}
      {!started && !starting ? (
        <Landing {...{ choose, w, busy }} />
      ) : page.startsWith("asset:") ? (
        <Asset w={w} k={page.slice(6)} open={open} />
      ) : task && w.journey ? (
        <StudioTask
          {...{ w, t: task, open, visit, act, busy }}
          back={() => switchTab("work")}
        />
      ) : task ? (
        <Detail
          key={task.id}
          t={task}
          tasks={w.tasks}
          {...{ open, act, busy }}
          sample={w.sample}
        />
      ) : page === "brief" ? (
        briefView
      ) : tab === "work" ? (
        (page === "owner" || page === "claude") && w.tasks ? (
          <WorkList who={page} {...{ w, open }} />
        ) : page === "orders" || page === "customers" ? (
          <Records {...{ w, orders, page, chat, sample }} />
        ) : (
          <Work {...{ w, open, act, busy, starting, visit, orders }} />
        )
      ) : (
        <section className="assets enter" aria-label="Business assets">
          <div className="grid">
            <button
              onClick={() => {
                history.current.push(page);
                go("brief");
              }}
            >
              <BookOpen />
              <span>
                Business brief<small>Current agreement</small>
              </span>
            </button>
            {w.journey && <Tiles w={w} visit={visit} />}
          </div>
        </section>
      )}
      {(started || starting) && (
        <div className="dock">
          <div className="pill">
            <button aria-label="Add photo" onClick={() => chat("file")}>
              <Plus />
            </button>
            <button className="hint" onClick={() => chat()}>
              Ask Claude
              {page.startsWith("asset:")
                ? " about this asset"
                : task
                  ? " about this task"
                  : page === "brief"
                    ? " about the brief"
                    : "…"}
            </button>
            <button aria-label="Voice input" onClick={() => chat("mic")}>
              <Mic />
            </button>
          </div>
          <nav aria-label="Main tabs">
            {[
              ["work", Home, "Work"],
              ["business", LayoutGrid, "Business"],
            ].map(([id, Icon, label]) => (
              <button
                key={id}
                aria-label={label}
                aria-current={tab === id ? "page" : undefined}
                onClick={() => {
                  switchTab(id);
                }}
              >
                <Icon aria-hidden="true" />
              </button>
            ))}
          </nav>
        </div>
      )}
      {settings && (
        <Modal label="Demo settings" close={() => M(false)}>
          <div className="pad">
            <div className="line">
              <b>Demo settings</b>
              <Close on={() => M(false)} />
            </div>
            <p>
              {sample
                ? "Sample mode uses fixed briefs and example tasks."
                : "Claude creates a plan and starts drafting wherever it can."}
            </p>
            <p>No external messages, purchases or payments.</p>
            {w?.journey && (
              <details className="experiment">
                <summary>{launchPhase(w)} · Activity</summary>
                {w.events.length ? (
                  w.events
                    .slice()
                    .reverse()
                    .map((e, i) => <p key={i}>{e.message}</p>)
                ) : (
                  <p>Business updates will appear here.</p>
                )}
              </details>
            )}
            {w?.journey && w.tasks && !sample && (
              <ChangePreview send={send} version={s.version} />
            )}
            {w?.tasks && !w.journey && (
              <>
                <small>
                  Start a separate knitwear walkthrough. Your current plan stays
                  available under Previous plans.
                </small>
                <button
                  className="secondary"
                  disabled={!!busy}
                  onClick={async () => {
                    if (await act("tryLaunch")) {
                      M(false);
                      switchTab("work");
                      chat("none", "brief");
                    }
                  }}
                >
                  Try the knitwear launch
                </button>
              </>
            )}
            {!started && !sample && (
              <label className="exampleChoice">
                <input
                  type="checkbox"
                  checked={example}
                  onChange={(e) => setExample(e.target.checked)}
                />
                Use a fixed example plan and sample drafts for this run
              </label>
            )}
            {w?.tasks && (
              <a
                className="secondary"
                download="business-plan.json"
                href={
                  "data:application/json;charset=utf-8," +
                  encodeURIComponent(
                    JSON.stringify(
                      {
                        brief: w.brief,
                        details: w.details,
                        approved: w.approved,
                        approvedDetails: w.approvedDetails,
                        strategy: w.strategy,
                        sample: w.sample,
                        tasks: w.tasks,
                      },
                      null,
                      2,
                    ),
                  )
                }
              >
                Download brief and plan
              </a>
            )}
            {w?.tasks && !w.live && (!sample || w.journey) && (
              <>
                <button
                  className="secondary"
                  disabled={!!busy}
                  onClick={async () => {
                    if (await act("replan")) {
                      M(false);
                      switchTab("work");
                    }
                  }}
                >
                  Make a new plan from this brief
                </button>
                <small>
                  Start fresh with the current brief. This plan and its
                  conversations will stay available here.
                </small>
              </>
            )}
            {s.savedPlans?.length > 0 && (
              <>
                <h3>Previous plans</h3>
                {w?.live && (
                  <small>
                    Switching pauses this demo shop link until you restore its
                    plan.
                  </small>
                )}
                {s.savedPlans.map((plan, index) => (
                  <button
                    key={index}
                    className="secondary"
                    disabled={!!busy}
                    onClick={async () => {
                      if (await act("restorePlan", { index })) {
                        M(false);
                        switchTab("work");
                      }
                    }}
                  >
                    {plan.title} · {plan.count} tasks
                  </button>
                ))}
              </>
            )}
            {w && (
              <button
                className="secondary"
                onClick={async () => {
                  if (
                    confirm(
                      "Start fresh? This browser will leave the current business and its chats. Existing demo shop links stay active.",
                    ) &&
                    (await act("reset"))
                  ) {
                    M(false);
                    setExample(false);
                    switchTab("work");
                  }
                }}
              >
                <RotateCcw /> Start a fresh demo
              </button>
            )}
            {err}
          </div>
        </Modal>
      )}
      {sheet && w && (
        <Modal label="Claude conversation" chat close={dismiss}>
          <section className={closing ? "closing" : ""}>
            <div className="handle" />
            <header className="sheetHead">
              {inside ? (
                <button
                  className="round"
                  aria-label="Back to chat"
                  onClick={() => {
                    I(false);
                  }}
                >
                  <ArrowLeft />
                </button>
              ) : (
                <span className="star">✳</span>
              )}
              <b>
                {inside
                  ? "Business brief"
                  : brief
                    ? "Your idea"
                    : conversation?.title || "Your business"}
              </b>
              <Close on={dismiss} />
            </header>
            {ownerTask && !inside && (
              <div className="launch">
                {ownerTask.done ? (
                  <small>
                    <Check /> Completed
                  </small>
                ) : waitingOn.length ? (
                  <small>
                    Waiting for {waitingOn.map((t) => t.title).join(", ")}
                  </small>
                ) : (
                  <button
                    className="primary"
                    disabled={!!busy || unsent}
                    onClick={async () => {
                      if (await act("finish", { id: ownerTask.id })) dismiss();
                    }}
                  >
                    Mark complete
                  </button>
                )}
              </div>
            )}
            {brief && (!inside || !started) && (
              <div className="launch">
                {!inside && (
                  <button
                    className="briefCard"
                    aria-label="View brief"
                    onClick={() => I(true)}
                  >
                    <BookOpen />
                    <span>
                      <small>Business brief</small>
                      <strong>{w.brief.title}</strong>
                      <small>{w.brief.objective}</small>
                    </span>
                    <ChevronRight />
                  </button>
                )}
                {!started && !starting && (
                  <button
                    className="primary"
                    disabled={!!busy || unsent}
                    onClick={start}
                  >
                    {unsent
                      ? "Send or clear your message first"
                      : "Get started"}{" "}
                    <ArrowRight />
                  </button>
                )}
              </div>
            )}
            <div className="viewport">
              <div className={"track " + (inside ? "shift" : "")}>
                <div className="thread" inert={inside}>
                  {sample && <span className="kicker">Sample mode</span>}
                  {ownerTask ? (
                    !messages.length &&
                    (ownerTask.done ? (
                      <div className="bubble assistant">
                        {ownerTask.result || "This task is complete."}
                      </div>
                    ) : waitingOn.length ? (
                      <div className="bubble assistant">
                        I’ll come back to you when the earlier work is ready.
                      </div>
                    ) : busy === "openTask" ? (
                      <Thinking />
                    ) : (
                      <button
                        className="secondary"
                        onClick={() => act("openTask", { id: ownerTask.id })}
                      >
                        Start conversation
                      </button>
                    ))
                  ) : (
                    <div className="bubble assistant">
                      {brief
                        ? w.journey && !started
                          ? sample
                            ? "Try a one-commission studio with the example sweaters. I’ll prepare a brand and shop for you to review. All external operations are simulated."
                            : "I’d start with a small, made-to-order collection. I can handle pricing, the brand, the shop and finding your first customer. You’ll review the brand and launch.\n\nWhich sweater would you love to make again? Share a photo if you have one, or start with the example knits. I’ll add what we decide to your brief. Accounts, spending and promotion are simulated here."
                          : sample
                            ? "Open the brief to review it before getting started."
                            : started
                              ? "Tell me what you’d like to change in the brief. Your existing tasks will stay as they are."
                              : "I’ve put together a first brief. Tell me what you’d like to change and I’ll update it here."
                        : conversation
                          ? "What would you like to discuss about this work?"
                          : "What would you like to work on? I can see your brief, plan and recorded results."}
                    </div>
                  )}
                  {messages.map((m, i) => (
                    <div key={i} className={"bubble " + m.role}>
                      {m.photo !== undefined ? (
                        <img
                          className="savedPhoto"
                          alt="Saved product"
                          src={photoURL(w, String(m.photo))}
                        />
                      ) : (
                        m.image && <small>Photo shared for this turn</small>
                      )}
                      {m.text}
                      {m.palette && (
                        <div
                          className="swatches"
                          role="img"
                          aria-label={"Brand colors " + m.palette.join(", ")}
                        >
                          {m.palette.map((color, i) => (
                            <i key={i} style={{ background: color }} />
                          ))}
                        </div>
                      )}
                      {m.order && (
                        <div className="orderProposal">
                          <b>{m.order.customer}</b>
                          <div>{m.order.item}</div>
                          {orders.some((o) => o.id === m.order.id) ? (
                            <small>
                              <Check /> Recorded
                            </small>
                          ) : (
                            <button
                              className="secondary"
                              disabled={!!busy}
                              onClick={() =>
                                act("recordOrder", {
                                  thread: key,
                                  id: m.order.id,
                                })
                              }
                            >
                              Record{" "}
                              {w.idea === "lessons" ? "booking" : "order"}
                            </button>
                          )}
                        </div>
                      )}
                      {m.updated && (
                        <button className="textBtn" onClick={() => I(true)}>
                          {m.changedFields?.length && (
                            <small>
                              Updated ·{" "}
                              {m.changedFields.map((k) => fields[k]).join(", ")}
                            </small>
                          )}
                          View updated brief <ChevronRight />
                        </button>
                      )}
                    </div>
                  ))}
                  {responding && (
                    <>
                      <div className="bubble user">
                        {pending.image && <small>Photo attached</small>}
                        {pending.message}
                      </div>
                      <Thinking />
                    </>
                  )}
                  <div ref={threadEnd} />
                </div>
                <div className="briefPane" inert={!inside}>
                  {(brief || inside) && briefView}
                </div>
              </div>
            </div>
            {ownerTask && unsent && (
              <small className="feedback">
                Send your reply before marking this complete.
              </small>
            )}
            {inside && responding && (
              <div className="inlineThinking">
                <Thinking />
              </div>
            )}
            {inside && !responding && messages.length > 0 && (
              <button className="feedback" onClick={() => I(false)}>
                {messages.at(-1).updated
                  ? "Updated " +
                    (messages
                      .at(-1)
                      .changedFields?.map((k) => fields[k].toLowerCase())
                      .join(", ") || "brief") +
                    " · "
                  : ""}
                Read conversation <ChevronRight />
              </button>
            )}
            {sample && (
              <small className="feedback">
                {brief
                  ? "The brief is read-only in sample mode."
                  : ownerTask
                    ? "Example conversation · Answers are saved locally."
                    : "Chat is unavailable in sample mode."}
              </small>
            )}
            {err}
            {(!ownerTask || (!ownerTask.done && !waitingOn.length)) && (
              <Composer
                savePhoto={w.journey && brief && !started}
                onDraft={setUnsent}
                initial={sheet.initial}
                scope={ownerTask ? "reply" : scope}
                busy={!!busy}
                disabled={ownerTask ? !messages.length : sample}
                textOnly={sample && !!ownerTask}
                submit={async (message, image) => {
                  setPending({
                    thread: key,
                    message,
                    image: !!image,
                    count: messages.length,
                  });
                  try {
                    return await act("chat", { thread: key, message, image });
                  } finally {
                    setPending(null);
                  }
                }}
              />
            )}
          </section>
        </Modal>
      )}
    </main>
  );
}
