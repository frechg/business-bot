import test from "node:test";
import assert from "node:assert/strict";
import { customers, latest, workSummary, workGroups } from "../src/home.js";
const owner = {
  id: "photo",
  title: "Choose a photo",
  assignee: "owner",
  dependsOn: [],
};
const agent = {
  id: "copy",
  title: "Write listing",
  assignee: "claude",
  dependsOn: [],
};
test("only actionable owner work highlights the card", () => {
  const blocked = { ...owner, dependsOn: [agent.id] };
  assert.ok(!workSummary([agent, blocked], "owner").highlight);
  assert.ok(!workSummary([agent, blocked], "claude").highlight);
  assert.ok(
    workSummary([{ ...agent, done: true }, blocked], "owner").highlight,
  );
  assert.ok(!workSummary([{ ...owner, done: true }], "owner").highlight);
});
test("motion follows current work and stops on completion, interruption or waiting", () => {
  assert.equal(
    workSummary([{ ...agent, running: Date.now() }], "claude").moving,
    true,
  );
  for (const t of [
    { running: 1 },
    { done: true, automatic: true },
    { error: "retry" },
    { dependsOn: ["photo"] },
  ]) {
    assert.ok(!workSummary([owner, { ...agent, ...t }], "claude").moving);
  }
  assert.equal(
    workSummary([{ ...owner, done: true }], "owner").label,
    "All caught up",
  );
  assert.equal(workGroups([owner, agent], "owner")[0][1][0], owner);
});
test("home follows event time rather than plan order and groups returning customers", () => {
  const w = {
    tasks: [
      { ...agent, updatedAt: 3, update: "The listing is ready." },
      { ...owner, updatedAt: 1, done: true },
    ],
  };
  const orders = [{ customer: "Wayne", item: "Sweater", at: 2 }];
  assert.equal(latest(w, orders).text, "The listing is ready.");
  orders.push({ customer: "wayne ", item: "Cardigan", at: 4 });
  assert.equal(latest(w, orders).page, "orders");
  assert.equal(customers(orders).length, 1);
  assert.equal(customers(orders)[0].orders.length, 2);
});

test("the first ready card and list favor immediate unlocks and advance together", () => {
  const second = { ...owner, id: "design", title: "Choose the design" };
  const tasks = [
    owner,
    second,
    { ...agent, dependsOn: ["design"] },
    { ...agent, id: "both", dependsOn: ["photo", "design"] },
  ];
  const top = workSummary(tasks, "owner");
  assert.equal(top.task, "design");
  assert.equal(top.count, 2);
  assert.equal(workGroups(tasks, "owner")[0][1][0].id, top.task);
  second.done = true;
  const next = workSummary(tasks, "owner");
  assert.equal(next.task, "photo");
  assert.equal(next.count, 1);
  assert.equal(workSummary(tasks, "claude").task, "copy");
  assert.equal(workSummary(tasks, "claude").count, 1);
  assert.equal(
    workSummary([owner, { ...second, done: false }], "owner").task,
    "photo",
  );
});
test("Claude features live work first and keeps completed tasks out of the stack", () => {
  const tasks = [
    { ...agent, id: "finished", done: true },
    { ...agent, id: "review", output: "Draft" },
    { ...agent, running: Date.now() },
  ];
  const top = workSummary(tasks, "claude");
  assert.equal(top.task, "copy");
  assert.equal(top.count, 2);
  assert.equal(top.label, "1 in progress · 1 more");
});
