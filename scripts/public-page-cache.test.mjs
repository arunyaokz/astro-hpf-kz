import assert from "node:assert/strict";
import { test } from "node:test";
import { servePublicPage } from "../src/seo/public-page-cache.mjs";

test("only eligible corporate HTML can cross requests within the same build", async (t) => {
  const entries = new Map();
  const pending = [];
  let now = 10_000;
  t.mock.method(Date, "now", () => now);
  globalThis.caches = {
    default: {
      async match(request) { return entries.get(request.url)?.clone(); },
      async put(request, response) { entries.set(request.url, response); },
    },
  };
  t.after(() => { delete globalThis.caches; });

  let renders = 0;
  const render = (headers = {}, status = 200) => () => {
    renders++;
    return new Response("render " + renders, {
      status,
      headers: {
        "Content-Type": "text/html",
        "Cache-Control": "public, max-age=60, s-maxage=300",
        "Server-Timing": "render;dur=80",
        Vary: "Cookie",
        ...headers,
      },
    });
  };
  const ctx = {waitUntil(promise) { pending.push(promise); }};
  const get = (path, { init, build = "initial", handler = render() } = {}) => {
    const url = new URL(path, "https://hpf.kz");
    return servePublicPage(new Request(url, init), url, ctx, build, handler);
  };

  const first = await get("/zh/");
  await Promise.all(pending);
  assert.match(first.headers.get("Server-Timing"), /MISS/);
  assert.match(first.headers.get("Cache-Control"), /max-age=15, s-maxage=0/);
  assert.equal(await first.text(), "render 1");

  now += 3_100;
  const hit = await get("/zh/");
  assert.equal(await hit.text(), "render 1");
  assert.equal(hit.headers.get("Age"), "4");
  assert.equal(hit.headers.get("Vary"), "Cookie");
  assert.equal(hit.headers.get("Server-Timing"), 'hpf-page-cache;desc="HIT"');
  assert.equal(hit.headers.has("X-HPF-Page-Cached-At"), false);

  for (const [path, init] of [
    ["/zh/?_preview=token"],
    ["/zh/?source=mail"],
    ["/zh/", {headers: {Cookie: "astro-session=editor"}}],
    ["/zh/", {headers: {Authorization: "Bearer token"}}],
    ["/zh/", {headers: {"Cache-Control": "max-age=0"}}],
    ["/zh/", {headers: {Range: "bytes=0-100"}}],
    ["/zh/", {method: "HEAD"}],
    ["/zh/", {method: "POST"}],
    ["/zh/news/"],
    ["/zh/contact/"],
    ["/_emdash/admin/"],
    ["https://preview.example/zh/"],
  ]) {
    const response = await get(path, {init});
    assert.equal(response.headers.get("Server-Timing"), "render;dur=80", path);
  }
  assert.equal(entries.size, 1);

  for (const [headers, status] of [
    [{"Set-Cookie": "session=editor"}],
    [{"Cache-Control": "private, no-store"}],
    [{Vary: "Accept-Language"}],
    [{"Content-Type": "application/json"}],
    [{}, 404],
  ]) {
    const response = await get("/ru/", {handler: render(headers, status)});
    assert.equal(response.headers.get("Server-Timing"), "render;dur=80");
  }
  assert.equal(entries.size, 1);
  assert.match((await get("/zh/", {build: "new-version"})).headers.get("Server-Timing"), /MISS/);
  assert.match((await get("/ru/")).headers.get("Server-Timing"), /MISS/);
  await Promise.all(pending);
  assert.equal(entries.size, 3);

  now += 12_000;
  assert.match((await get("/zh/")).headers.get("Server-Timing"), /MISS/);
  await Promise.all(pending);
  assert.match((await get("/zh/")).headers.get("Server-Timing"), /HIT/);
});
