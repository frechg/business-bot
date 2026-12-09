import http from "node:http";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { api, maxRequestLength } from "./src/api.js";
const hosted =
  !!process.env.RENDER_EXTERNAL_HOSTNAME || process.env.HOSTED === "1";
if (hosted && !process.env.DATABASE_PATH)
  throw Error("Set DATABASE_PATH on the persistent disk.");
const db = new DatabaseSync(process.env.DATABASE_PATH || "demo.sqlite");
const DB = {
  prepare(sql) {
    const st = db.prepare(sql);
    let args = [];
    return {
      bind(...a) {
        args = a;
        return this;
      },
      first() {
        return st.get(...args);
      },
      run() {
        return { meta: st.run(...args) };
      },
    };
  },
};
const port = Number(process.env.PORT || 4317);
http
  .createServer(async (q, r) => {
    try {
      r.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
      r.setHeader("Referrer-Policy", "no-referrer");
      r.setHeader("X-Content-Type-Options", "nosniff");
      r.setHeader("X-Frame-Options", "DENY");
      r.setHeader("Cache-Control", "no-store");
      if (q.url === "/healthz" && ["HEAD", "GET"].includes(q.method)) {
        db.prepare("SELECT 1").get();
        return r.end("ok");
      }
      const host = q.headers.host;
      if (
        (!process.env.RENDER_EXTERNAL_HOSTNAME ||
          host !== process.env.RENDER_EXTERNAL_HOSTNAME) &&
        !["localhost:" + port, "127.0.0.1:" + port].includes(host) &&
        !process.env.PUBLIC_HOST?.split(",").includes(host)
      ) {
        r.writeHead(403);
        return r.end();
      }
      const origin = (hosted ? "https://" : "http://") + host;
      const url = new URL(q.url, origin),
        p = url.pathname;
      if (url.origin !== origin) {
        r.writeHead(400);
        return r.end();
      }
      if (
        hosted &&
        q.method === "POST" &&
        q.headers.origin &&
        q.headers.origin !== origin
      ) {
        r.writeHead(403);
        return r.end();
      }
      if (p.startsWith("/api/")) {
        let body = "";
        for await (const chunk of q.setEncoding("utf8")) {
          body += chunk;
          if (body.length > maxRequestLength) {
            r.writeHead(413);
            return r.end();
          }
        }
        const res = await api(
          new Request(url, {
            method: q.method,
            headers: q.headers,
            body: q.method === "POST" ? body : undefined,
          }),
          {
            DB,
            ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
            ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL,
          },
        );
        r.writeHead(res.status, Object.fromEntries(res.headers));
        return r.end(await res.text());
      }
      if (
        /^\/(coast|rust|cream)\.jpg$/.test(p) ||
        /^\/app\.(js|css)$/.test(p)
      ) {
        const ext = p.split(".").pop();
        r.setHeader(
          "Content-Type",
          { jpg: "image/jpeg", js: "text/javascript", css: "text/css" }[ext],
        );
        return r.end(readFileSync((ext === "jpg" ? "public" : "dist") + p));
      }
      r.setHeader("Content-Type", "text/html; charset=utf-8");
      r.end(
        '<!doctype html><html lang="en"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content"><title>Your business</title><link rel="stylesheet" href="/app.css"><div id="app"></div>' +
          // Clear obsolete invitation fragments from bookmarked links.
          '<script>if(location.hash.startsWith("#invite="))history.replaceState(null,"",location.pathname+location.search)</script>' +
          '<script src="/app.js"></script>' +
          "</html>",
      );
    } catch (e) {
      console.error(e.name);
      r.writeHead(500);
      r.end('{"error":"Request failed"}');
    }
  })
  .listen(port, hosted ? "0.0.0.0" : "127.0.0.1", () =>
    console.log("Listening on port " + port),
  );
