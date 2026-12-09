import test from "node:test";
import assert from "node:assert/strict";
import { reviewerAccess } from "../src/hosting.js";

test("hosting requires an invitation, keeps the raw link out of cookies and supports revocation", () => {
  assert.throws(() => reviewerAccess());
  assert.throws(() => reviewerAccess("guessable"));
  const invite = "k".repeat(40) + "+/=";
  const access = reviewerAccess(invite);
  assert.equal(access.exchange("wrong"), null);
  assert.equal(access.allowed("owner=some-run"), false);
  const cookie = access.exchange(invite);
  assert.ok(!cookie.includes(invite));
  assert.match(cookie, /HttpOnly; Secure; SameSite=Lax/);
  const header = "owner=some-run; " + cookie.split(";")[0];
  assert.ok(access.allowed(header));
  assert.ok(!reviewerAccess("x".repeat(40)).allowed(header));
});
