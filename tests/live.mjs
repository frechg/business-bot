import assert from "node:assert/strict";
const base = "http://127.0.0.1:4317/api/",
  r = await fetch(base + "run"),
  cookie = r.headers.get("set-cookie").split(";")[0];
let s = await r.json();
const shop = base + "shop/" + s.id,
  post = (url, data, c = "") =>
    fetch(url, {
      method: "POST",
      headers: { cookie: c, "content-type": "application/json" },
      body: JSON.stringify(data),
    });
async function act(action, extra = {}) {
  s = await (
    await post(base + "run", { action, version: s.version, ...extra }, cookie)
  ).json();
  console.log(action, s.source, s.error, s.replySource);
  assert.ok(!s.error);
}
await act("start");
await act("brand");
await act("photos", { ids: ["cream", "rust"] });
await act("generate");
assert.equal((await fetch(shop)).status, 404);
await act("publish");
assert.ok((await (await fetch(shop)).json()).html.includes("data-order"));
let buy = () => post(shop, { name: "Emma", size: "M", product: "cream" });
assert.equal((await buy()).status, 200);
assert.equal((await buy()).status, 409);
s = await (await fetch(base + "run", { headers: { cookie } })).json();
assert.equal(s.order.name, "Emma");
await act("inquiry");
console.log("passed");
