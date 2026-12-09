import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

test("hosted visitors can start independent demos without an invitation", async (t) => {
  const socket = createServer().listen(0, "127.0.0.1");
  await once(socket, "listening");
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  const server = spawn(process.execPath, ["local.mjs"], {
    env: {
      HOSTED: "1",
      PORT: String(port),
      DATABASE_PATH: ":memory:",
      DEMO_INVITE: "obsolete-setting",
    },
  });
  t.after(() => server.kill());
  const url = "http://127.0.0.1:" + port + "/api/run";
  for (let i = 0; i < 100; i++) {
    if (await fetch(url).catch(() => null)) break;
    await delay(25);
  }
  const first = await fetch(url);
  assert.equal(first.status, 200);
  const { id } = await first.json();
  assert.ok(id);
  const cookie = first.headers.get("set-cookie").split(";")[0];
  const returning = await fetch(url, { headers: { cookie } });
  assert.equal((await returning.json()).id, id);
  assert.notEqual((await (await fetch(url)).json()).id, id);
});
