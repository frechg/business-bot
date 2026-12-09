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
  assert.equal(fetch.mock.callCount(), 1);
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
