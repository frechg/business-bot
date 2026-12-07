import React, { useState as useS, useEffect, useRef } from "react";
import {
  Home,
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
  Store,
  LoaderCircle,
  Circle,
  FileText,
  MessageCircle,
  LockKeyhole,
  RotateCcw,
} from "lucide-react";
import { ideas, fields, blocked, expired, status } from "./briefs.js";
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
                  ? "Sell sweaters, one commission at a time."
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
          <small>Explore possibilities with Claude · Coming later</small>
        </span>
      </button>
    </section>
  );
}
function Brief({ b, save, busy, changed, editing }) {
  const [edit, setEdit] = useS(null);
  function set(v) {
    setEdit(v);
    editing(!!v);
  }
  return (
    <article className="paper">
      {edit ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await save(edit)) set(null);
          }}
        >
          <h2>Edit brief</h2>
          {Object.entries(fields).map(([k, v]) => (
            <label key={k}>
              {v}
              <textarea
                required
                maxLength={k === "title" ? 100 : 700}
                value={edit[k]}
                onChange={(e) => set({ ...edit, [k]: e.target.value })}
              />
            </label>
          ))}
          <button className="primary" disabled={busy}>
            Save brief
          </button>
          <button type="button" className="secondary" onClick={() => set(null)}>
            Cancel
          </button>
        </form>
      ) : (
        <>
          <div className="line">
            <span className="kicker">Business brief</span>
            <button
              className="textBtn"
              disabled={busy}
              onClick={() => set({ ...b })}
            >
              Edit brief
            </button>
          </div>
          <h2>{b.title}</h2>
          <p>{b.offer}</p>
          {changed && (
            <p className="notice">
              Your existing plan still follows the original brief. New
              conversations use this version.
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
          {wait.length
            ? (t.assignee === "claude" ? "Claude" : "You") +
              " · Waiting for “" +
              wait.map((x) => x.title).join("” and “") +
              "”"
            : st}
        </small>
      </span>
      <ChevronRight />
    </button>
  );
}
function Work({ w, open, act, busy, starting }) {
  const tasks = w.tasks || [],
    failed = w.error || expired(w.planning),
    groups = [
      [
        "For you",
        (t) =>
          !t.done &&
          !blocked(t, tasks).length &&
          (t.assignee === "owner" || t.output),
      ],
      [
        "Claude’s work",
        (t) =>
          !t.done &&
          !blocked(t, tasks).length &&
          t.assignee === "claude" &&
          !t.output,
      ],
      ["Waiting", (t) => !t.done && blocked(t, tasks).length],
      ["Completed", (t) => t.done],
    ];
  return (
    <section className="workView">
      <span className="kicker">First objective</span>
      <h1>{(w.approved || w.brief).objective}</h1>
      <small>{w.brief.title}</small>
      {!tasks.length ? (
        failed ? (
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
            <span className="star">✳</span>
            <h2>
              {starting
                ? "Starting your business…"
                : w.sample
                  ? "Preparing an example plan…"
                  : "Claude is making a plan…"}
            </h2>
            <p>
              Organizing the work around your first objective and figuring out
              what can start together.
            </p>
          </div>
        )
      ) : (
        <>
          <div className="progressLine">
            <span>
              {tasks.filter((t) => t.done).length} of {tasks.length} tasks
              complete
            </span>
            <span>{w.sample ? "Example plan" : "Planned by Claude"}</span>
          </div>
          {tasks.some((t) => t.assignee === "claude" && !t.done) &&
            tasks
              .filter((t) => t.assignee === "claude" && !t.done)
              .every((t) => blocked(t, tasks).length > 0) && (
              <p className="waitingNote">
                Claude is waiting on earlier tasks. Open a task to see what it
                unlocks.
              </p>
            )}
          {w.changed && (
            <p className="notice">
              The brief has changed. This plan is unchanged and automatic drafts
              are paused.
            </p>
          )}
          {groups.map(([name, filter]) => {
            const rows = tasks.filter(filter);
            return rows.length ? (
              <section key={name}>
                <h3>
                  {name} <small>{rows.length}</small>
                </h3>
                <div className="list">
                  {rows.map((t, i) => (
                    <TaskRow key={t.id} {...{ t, i, tasks, open }} />
                  ))}
                </div>
              </section>
            ) : null;
          })}
          <footer>
            {w.sample
              ? "Example tasks and sample drafts."
              : "Claude starts drafts as prerequisites are completed."}{" "}
            Nothing is published, sent or purchased.
          </footer>
        </>
      )}
    </section>
  );
}
function Detail({ t, tasks, open, act, busy, sample, chat }) {
  const [result, set] = useS(""),
    waiting = blocked(t, tasks),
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
            {sample ? "Sample draft" : "Claude’s draft"} · For review
          </span>
          <p>{t.output}</p>
        </div>
      )}
      {t.result && (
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
        <p className="notice">Draft interrupted. You can try again.</p>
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
      <button className="textBtn" onClick={chat}>
        <MessageCircle /> Discuss this task
      </button>
      {!t.done && !waiting.length && st !== "Drafting" && (
        <>
          <label className="result">
            Record a decision or result
            <textarea
              maxLength={1200}
              value={result}
              onChange={(e) => set(e.target.value)}
              placeholder="What should the next task know?"
            />
          </label>
          <button
            className="primary"
            disabled={busy}
            onClick={() => act("finish", { id: t.id, result })}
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
  const data = canvas.toDataURL("image/jpeg", 0.72).split(",")[1];
  if (data.length > 550000) throw Error();
  return data;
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
function Composer({ submit, busy, disabled, initial, scope }) {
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
          <small>Sent with this message only</small>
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
          disabled={busy || disabled}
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
              : "Ask about " + scope
          }
          maxLength={2000}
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
    [closing, C] = useS(false),
    [editing, F] = useS(false);
  const lock = useRef(false),
    threadEnd = useRef(),
    history = useRef([]);
  const task = w?.tasks?.find((t) => "task:" + t.id === page),
    key = sheet?.key,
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
  function open(id) {
    history.current.push(page);
    go("task:" + id);
  }
  function switchTab(t) {
    history.current = [];
    T(t);
    go("");
  }
  function dismiss() {
    if (editing && !confirm("Discard unsaved brief edits?")) return;
    F(false);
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
    k = task ? "task:" + task.id : page === "brief" ? "brief" : "main",
  ) {
    if (editing) {
      E("Save or cancel your edits before opening chat.");
      return;
    }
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
          !["finish", "draft"].includes(action) ||
          !e.message.includes("changed")
        )
          throw e;
        const current = await send();
        const target = (x) => x.workspace?.tasks?.find((t) => t.id === data.id);
        if (
          current.id !== s.id ||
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
    if (await act("choose", { idea })) chat("none", "brief");
  }
  async function start() {
    if (editing || busy) return;
    switchTab("work");
    A(true);
    dismiss();
    if (!(await act("plan", { sample: example }))) {
      A(false);
      return;
    }
    A(false);
  }
  useEffect(() => {
    if (!inside) threadEnd.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, inside, key, responding]);
  const err = error && (
    <div className="error" role="alert">
      {error}
    </div>
  );
  const briefView = w && (
    <Brief
      key={JSON.stringify(w.brief)}
      b={w.brief}
      busy={!!busy}
      changed={w.changed}
      editing={F}
      save={(b) => act("edit", { brief: b })}
    />
  );
  const detail = task || page === "brief";
  return (
    <main className={"mobile " + (sheet && !closing ? "chatOpen" : "")}>
      <header className="mast">
        {detail ? (
          <button
            className="round"
            aria-label="Back"
            onClick={() => {
              if (editing && !confirm("Discard edits?")) return;
              F(false);
              go(history.current.pop() || "");
            }}
          >
            <ArrowLeft />
          </button>
        ) : (
          <span className="word">
            <i>✳</i>{" "}
            {started || starting
              ? tab === "work"
                ? "Work"
                : "Business"
              : "Talus"}
          </span>
        )}
        <button
          className="round"
          aria-label="Demo settings"
          onClick={() => M(true)}
        >
          <Ellipsis />
        </button>
      </header>
      {!sheet && !settings && err}
      {!started && !starting ? (
        <Landing {...{ choose, w, busy }} />
      ) : task ? (
        <Detail
          key={task.id}
          t={task}
          tasks={w.tasks}
          {...{ open, act, busy }}
          sample={w.sample}
          chat={() => chat()}
        />
      ) : page === "brief" ? (
        briefView
      ) : tab === "work" ? (
        <Work {...{ w, open, act, busy, starting }} />
      ) : (
        <section className="assets enter">
          <span className="kicker">{w.brief.title}</span>
          <h1>Business assets</h1>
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
            {w.tasks
              ?.filter((t) => t.output || t.result)
              .map((t) => (
                <button key={t.id} onClick={() => open(t.id)}>
                  <FileText />
                  <span>
                    {t.title}
                    <small>{t.done ? "Completed" : "Draft"}</small>
                  </span>
                </button>
              ))}
          </div>
          <h3>Working prototype</h3>
          <a className="studioLink" href="/studio">
            <Store />
            <span>
              Marlow demo shop<small>Separate, fixed knitwear checkout</small>
            </span>
            <ChevronRight />
          </a>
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
              {task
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
                  if (editing && !confirm("Discard edits?")) return;
                  F(false);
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
                ? "Sample mode. Edit briefs directly and explore example tasks."
                : "Claude creates a plan and starts drafting wherever it can."}
            </p>
            <p>
              Nothing is sent to customers. The original Marlow shop runs
              separately from the planner.
            </p>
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
                      { brief: w.approved, sample: w.sample, tasks: w.tasks },
                      null,
                      2,
                    ),
                  )
                }
              >
                Download brief and plan
              </a>
            )}
            <a className="secondary" href="/studio">
              Open Marlow demo
            </a>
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
                    F(false);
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
                    if (editing && !confirm("Discard edits?")) return;
                    F(false);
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
                    : task?.title || "Your business"}
              </b>
              <Close on={dismiss} />
            </header>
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
                    disabled={!!busy || editing}
                    onClick={start}
                  >
                    Get started <ArrowRight />
                  </button>
                )}
              </div>
            )}
            <div className="viewport">
              <div className={"track " + (inside ? "shift" : "")}>
                <div className="thread" inert={inside}>
                  <span className="kicker">
                    {sample ? "Sample mode" : "Claude"}
                  </span>
                  <div className="bubble assistant">
                    {brief
                      ? sample
                        ? "Open the brief to review or edit it."
                        : started
                          ? "Tell me what you’d like to change in the brief. Your existing tasks will stay as they are."
                          : "I’ve put together a first brief. Tell me what you’d like to change and I’ll update it here."
                      : task
                        ? "Let’s work through “" +
                          task.title +
                          "”. Record the outcome on the task when you’re ready."
                        : "What would you like to work on? I can see your brief, plan and recorded results."}
                  </div>
                  {messages.map((m, i) => (
                    <div key={i} className={"bubble " + m.role}>
                      {m.image && <small>Photo shared for this turn</small>}
                      {m.text}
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
                  {(brief || inside) && (
                    <Brief
                      key={JSON.stringify(w.brief) + inside}
                      b={w.brief}
                      busy={!!busy}
                      changed={w.changed}
                      editing={F}
                      save={(b) => act("edit", { brief: b })}
                    />
                  )}
                </div>
              </div>
            </div>
            {inside && responding && (
              <div className="inlineThinking">
                <Thinking />
              </div>
            )}
            {inside && !responding && messages.length > 0 && (
              <button
                className="feedback"
                disabled={editing}
                onClick={() => I(false)}
              >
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
            {editing && (
              <small className="feedback">
                Save or cancel your manual edits to chat.
              </small>
            )}
            {sample && (
              <small className="feedback">
                Chat requires Claude API access.{" "}
                {brief ? "Use Edit brief to make changes." : ""}
              </small>
            )}
            {err}
            <Composer
              initial={sheet.initial}
              scope={scope}
              busy={!!busy}
              disabled={sample || editing}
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
          </section>
        </Modal>
      )}
    </main>
  );
}
