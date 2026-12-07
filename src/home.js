import { status } from "./briefs.js";

export function customers(orders) {
  const people = new Map();
  for (const order of orders) {
    const key = order.customer.trim().toLowerCase();
    if (!people.has(key)) people.set(key, { name: order.customer, orders: [] });
    people.get(key).orders.push(order);
  }
  return [...people.values()];
}

export function workGroups(tasks, who) {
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
  return Object.entries(rows).filter(([, items]) => items.length);
}

export function workSummary(tasks, who, paused) {
  const groups = Object.fromEntries(workGroups(tasks, who));
  const active = groups["In progress"] || [],
    ready = groups.Ready || [],
    attention = groups["Needs attention"] || [];
  const mine = who === "owner";
  if (active.length)
    return {
      label: active.length + " in progress",
      text: active[0].title,
      moving: true,
    };
  if (attention.length)
    return { label: attention.length + " to check", text: attention[0].title };
  if (ready.length)
    return {
      label: !mine && paused ? "Paused" : ready.length + " ready",
      text: ready[0].title,
      highlight: mine,
    };
  if (mine)
    return { label: "All caught up", text: "Nothing needs you right now." };
  if (groups.Waiting)
    return {
      label: "Waiting",
      text: groups.Waiting[0].title,
    };
  const finished =
    (groups["Handled by Claude"] || []).length +
    (groups.Completed || []).length;
  return {
    label: "Caught up",
    text: finished
      ? finished + (finished === 1 ? " task complete" : " tasks complete")
      : "Nothing on my side yet.",
  };
}

export function latest(w, orders) {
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
    t.update || (t.automatic && t.result?.length <= 170 ? t.result : null);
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
