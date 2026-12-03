import { test } from "node:test";
import assert from "node:assert/strict";
import { serveArticles } from "../public/_worker.js";

const env = { ASSETS: { fetch: () => new Response("quiz origin") } };
const main = "https://therainbowhub.com";

test("only /articles is proxied; the directory and localized articles use the published namespace", async () => {
  const seen = [];
  const upstream = async (request) => {
    seen.push(new URL(request.url).pathname);
    assert.equal(request.headers.get("cookie"), null);
    assert.equal(request.headers.get("authorization"), null);
    assert.equal(new URL(request.url).search, "");
    return new Response("published", { headers: { "Set-Cookie": "unwanted=1" } });
  };
  for (const path of ["/years-left", "/fr/beaches", "/articles-old"]) {
    assert.equal(await (await serveArticles(new Request(main + path), env, upstream)).text(), "quiz origin");
  }
  for (const path of ["/articles", "/articles/fr/beaches?fbclid&utm_source=test", "/articles/sitemap.xml"]) {
    const response = await serveArticles(new Request(main + path, { headers: { Cookie: "a=b", Authorization: "Bearer test" } }), env, upstream);
    assert.equal(await response.text(), "published");
    assert.equal(response.headers.get("Set-Cookie"), null);
  }
  assert.deepEqual(seen, ["/_published-articles", "/_published-articles/fr/beaches", "/_published-articles/sitemap.xml"]);
});

test("private CMS routes and writes are not forwarded; public media can be ranged", async () => {
  const blocked = async () => { throw new Error("unexpected upstream request"); };
  for (const path of ["/articles/admin", "/articles/api/static-export", "/articles/content/example", "/articles/%2Fapi", "/articles/../api"]) {
    const response = await serveArticles(new Request(main + path), env, blocked);
    assert.equal(response.status, path.includes("..") ? 200 : 404);
  }
  assert.equal((await serveArticles(new Request(main + "/articles/fr/beaches", { method: "POST" }), env, blocked)).status, 405);
  const media = "/media/" + "a".repeat(64) + ".webm";
  const response = await serveArticles(new Request(main + "/articles" + media, { headers: { Range: "bytes=0-9" } }), env, async request => {
    assert.equal(new URL(request.url).pathname, media);
    assert.equal(request.headers.get("Range"), "bytes=0-9");
    return new Response("0123456789", { status: 206 });
  });
  assert.equal(response.status, 206);
});

test("redirects preserve bare campaign keys, signed values and old slide fragments", async () => {
  const flags = "?fbclid&utm_source=x&gclid=abc%2B123&unlocked=intro";
  const trailing = await serveArticles(new Request(main + "/articles/fr/beaches/" + flags), env);
  assert.equal(trailing.headers.get("location"), main + "/articles/fr/beaches" + flags);
  const alias = await serveArticles(new Request(main + "/articles/fr/old-beaches/slide/2" + flags), env, async request => {
    if (new URL(request.url).pathname.startsWith("/_published-articles/")) return new Response(null, { status: 404 });
    assert.equal(new URL(request.url).pathname, "/_cms-articles/fr/old-beaches/slide/2");
    return new Response(null, { status: 301, headers: { Location: "/fr/beaches#gallery-title-2" } });
  });
  assert.equal(alias.headers.get("location"), main + "/articles/fr/beaches" + flags + "#gallery-title-2");
  const unknown = await serveArticles(new Request(main + "/articles/fr/unknown"), env, async () => new Response(null, { status: 404 }));
  assert.equal(unknown.status, 404);
});
