import test from "node:test";
import assert from "node:assert/strict";
import { request } from "../src/request.js";

test("HTML gateway failures give recovery guidance without replaying a write", async (t) => {
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("<!DOCTYPE html>", { status: 502 }),
  );
  await assert.rejects(
    request("/api/run", { action: "chat" }),
    /HTTP 502.*before trying again/,
  );
  assert.equal(fetch.mock.callCount(), 2);
  assert.equal(fetch.mock.calls[0].arguments[1].method, "POST");
  assert.equal(fetch.mock.calls[1].arguments[1].method, "GET");
});
test("preserves application errors and explains empty oversized responses", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: "The business changed." }, { status: 409 }),
  );
  await assert.rejects(request("/api/run"), /The business changed/);
  fetch.mock.mockImplementation(
    async () => new Response(null, { status: 413 }),
  );
  await assert.rejects(request("/api/run"), /smaller photo/);
});
test("a lost chat acknowledgement recovers the exact saved turn without resending", async (t) => {
  let id;
  const fetch = t.mock.method(globalThis, "fetch", async (_, options) => {
    if (options.method === "POST") {
      id = JSON.parse(options.body).requestId;
      return new Response("<!DOCTYPE html>", { status: 502 });
    }
    return Response.json({
      workspace: { threads: { brand: [{ requestId: id, text: "yes" }] } },
    });
  });
  const saved = await request("/api/run", {
    action: "chat",
    thread: "brand",
    message: "yes",
  });
  assert.ok(id);
  assert.equal(saved.workspace.threads.brand[0].requestId, id);
  assert.equal(fetch.mock.callCount(), 2);
});
