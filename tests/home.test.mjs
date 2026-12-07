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
  assert.ok(workSummary([{ ...agent, done: true }, blocked], "owner").highlight);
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
