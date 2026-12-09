import { blocked, status } from "./briefs.js";

export function customers(orders) {
  const people = new Map();
  for (const order of orders) {
    const key = order.customer.trim().toLowerCase();
    if (!people.has(key)) people.set(key, { name: order.customer, orders: [] });
    people.get(key).orders.push(order);
  }
  return [...people.values()];
}

function unlockCounts(tasks) {
  // A task releases work immediately when it is the last unfinished prerequisite.
  const unfinished = new Set(tasks.filter((t) => !t.done).map((t) => t.id));
  const releases = new Map();
  for (const t of tasks) {
    if (t.done) continue;
    const pending = t.dependsOn.filter((id) => unfinished.has(id));
    if (pending.length === 1)
      releases.set(pending[0], (releases.get(pending[0]) || 0) + 1);
  }
  return releases;
}

export function workGroups(tasks, who, releases = unlockCounts(tasks)) {
  const mine = who === "owner";
  const groups = mine
    ? ["Ready", "Waiting", "Completed"]
    : [
        "In progress",
        "Needs attention",
        "Ready",
        "Waiting",
        "Handled by Claude",
        "Completed",
      ];
  const rows = Object.fromEntries(groups.map((g) => [g, []]));
  for (const t of tasks.filter((t) => t.assignee === who)) {
    const st = status(t, tasks);
    const group = t.done
      ? t.automatic
        ? "Handled by Claude"
        : "Completed"
      : st === "Drafting"
        ? "In progress"
        : ["Retry", "For review"].includes(st)
          ? "Needs attention"
          : st;
    rows[group].push(t);
  }
  for (const name of ["Ready", "In progress", "Needs attention"])
    rows[name]?.sort(
      (a, b) => (releases.get(b.id) || 0) - (releases.get(a.id) || 0),
    );
  return Object.entries(rows).filter(([, items]) => items.length);
}

function taskHint(task, tasks, paused, unlocks) {
  if (task.id === "identity" && task.kind === "owner")
    return "Review the name, logo and colors";
  if (task.id === "approve" && task.kind === "owner")
    return "Preview the shop and campaign";
  if (task.kind === "simulate") return "Simulated operation";
  if (task.kind === "owner") return "View the commission";
  const state = status(task, tasks);
  if (state === "Retry") return "Open to retry";
  if (state === "For review") return "Review Claude’s draft";
  if (task.assignee === "claude" && paused && state === "Ready")
    return "Paused after brief changes";
  if (unlocks)
    return "Unlocks " + unlocks + (unlocks === 1 ? " task" : " tasks");
  if (task.assignee === "owner") return "Talk it through with Claude";
  return state === "Drafting"
    ? "Claude is preparing a draft"
    : "View task details";
}

export function workSummary(tasks, who, paused) {
  const releases = unlockCounts(tasks);
  const groups = Object.fromEntries(workGroups(tasks, who, releases));
  const active = groups["In progress"] || [],
    ready = groups.Ready || [],
    attention = groups["Needs attention"] || [];
  const mine = who === "owner";
  const current = [...active, ...attention, ...ready];
  if (current.length) {
    const first = current[0];
    const count = active.length || attention.length || ready.length;
    const state = active.length
      ? "in progress"
      : attention.length
        ? "to check"
        : !mine && paused
          ? "paused"
          : "ready";
    const more = current.length - count;
    return {
      hint: taskHint(first, tasks, paused, releases.get(first.id)),
      label: count + " " + state + (more ? " · " + more + " more" : ""),
      text: first.title,
      task: first.id,
      count: current.length,
      moving: active.length > 0,
      highlight: mine,
    };
  }
  if (mine)
    return {
      label: "All caught up",
      text: "Nothing needs you right now.",
      hint: "View your tasks",
    };
  if (groups.Waiting) {
    const pending = blocked(groups.Waiting[0], tasks);
    const fromYou = pending.every((t) => t.assignee === "owner");
    return {
      hint:
        "Waiting on " +
        pending.length +
        (pending.length === 1 ? " task" : " tasks") +
        (fromYou ? " from you" : ""),
      label: groups.Waiting.length + " waiting",
      text: groups.Waiting[0].title,
      task: groups.Waiting[0].id,
      count: groups.Waiting.length,
    };
  }
  const finished =
    (groups["Handled by Claude"] || []).length +
    (groups.Completed || []).length;
  return {
    label: "Caught up",
    hint: "View Claude’s work",
    text: finished
      ? finished + (finished === 1 ? " task complete" : " tasks complete")
      : "Nothing on my side yet.",
  };
}

export function latest(w, orders) {
  if (w.sale)
    return {
      text:
        w.sale.customer +
        " ordered " +
        w.sale.item +
        ". I closed the commission slot and paused the simulated campaign.",
      page: "orders",
      label: "Your first order",
    };
  const order = orders.at(-1);
  const recent = w.tasks
    .filter((t) => t.updatedAt)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
  if (order && (!recent || order.at >= recent.updatedAt))
    return {
      text: order.customer + " · " + order.item,
      page: "orders",
      label: w.idea === "lessons" ? "Latest booking" : "Latest order",
    };
  if (w.changed)
    return {
      text: "Your brief has changed. Automatic work is paused until you return to the original brief or make a new plan.",
      page: "brief",
      label: "Brief updated",
    };
  const t = recent || w.tasks.find((x) => x.output || x.result);
  if (!t)
    return {
      text: "Your plan is ready. I’ll pick up new work as you make decisions.",
      label: "Studio update",
    };
  const summary =
    (t.update?.length <= 180 && t.update) ||
    (t.automatic && t.result?.length <= 170 ? t.result : null);
  const text =
    summary ||
    (t.error
      ? "Claude couldn’t finish “" + t.title + "”. Tap to retry."
      : t.done
        ? "Completed · " + t.title
        : "Ready to review · " + t.title);
  return {
    text,
    task: t.id,
    label: recent ? "Latest update" : "From your studio",
  };
}
