const PUBLIC_ORIGIN = "https://hpf.kz";
const CORPORATE_PATH = /^\/(?:zh\/|ru\/)?(?:(?:services|routes|about)\/)?$/;
const EDGE_TTL_SECONDS = 15;
const BROWSER_POLICY = `public, max-age=${EDGE_TTL_SECONDS}, s-maxage=0, must-revalidate`;
const STORED_AT = "X-HPF-Page-Cached-At";
const BYPASS_HEADERS = [
  "authorization", "cookie", "range", "if-range", "if-match", "if-none-match",
  "if-modified-since", "if-unmodified-since", "cf-access-jwt-assertion",
];

function canReadCache(request, url) {
  if (request.method !== "GET" || url.origin !== PUBLIC_ORIGIN || url.search || !CORPORATE_PATH.test(url.pathname)) {
    return false;
  }
  if (BYPASS_HEADERS.some(name => request.headers.has(name))) return false;
  if (/\bno-cache\b/i.test(request.headers.get("Pragma") ?? "")) return false;
  return !/\b(?:no-cache|no-store|max-age\s*=\s*"?0\b)/i.test(request.headers.get("Cache-Control") ?? "");
}

function canStoreResponse(response) {
  const { headers } = response;
  const cacheControl = headers.get("Cache-Control") ?? "";
  const vary = (headers.get("Vary") ?? "").toLowerCase().split(",").map(name => name.trim()).filter(Boolean);
  return response.status === 200
    && /^text\/html(?:;|$)/i.test(headers.get("Content-Type") ?? "")
    && /(?:^|,)\s*public\s*(?:,|$)/i.test(cacheControl)
    && !/\b(?:private|no-store|no-cache)\b/i.test(cacheControl)
    && !headers.has("Set-Cookie")
    && !headers.has("Cloudflare-CDN-Cache-Control")
    && !headers.has("CDN-Cache-Control")
    && vary.every(name => name === "cookie" || name === "accept-encoding");
}

export async function servePublicPage(request, url, ctx, buildId, render) {
  if (!buildId || !canReadCache(request, url)) return render();
  const cache = globalThis.caches?.default;
  if (!cache) return render();

  // The key is private to this build and has no client-controlled headers or query.
  const key = new Request(`${url.origin}/_hpf/page-cache/${buildId}${url.pathname}`);
  let cached;
  try {
    cached = await cache.match(key);
  } catch (error) {
    console.warn("[public-page-cache] lookup failed", error);
    return render();
  }
  const storedAt = Number(cached?.headers.get(STORED_AT));
  const edgeAge = Number(cached?.headers.get("Age")) || 0;
  const age = Math.max(edgeAge, Math.ceil((Date.now() - storedAt) / 1_000));
  if (cached && storedAt > 0 && age < EDGE_TTL_SECONDS) {
    const response = new Response(cached.body, cached);
    response.headers.delete(STORED_AT);
    // Preserve the age across the edge and browser cache so one hit cannot
    // restart the content's freshness window for a second visitor.
    response.headers.set("Age", String(age));
    response.headers.set("Cache-Control", BROWSER_POLICY);
    response.headers.set("Server-Timing", 'hpf-page-cache;desc="HIT"');
    return response;
  }

  const rendered = await render();
  if (!canStoreResponse(rendered)) return rendered;
  const response = new Response(rendered.body, rendered);
  response.headers.set("Cache-Control", BROWSER_POLICY);
  response.headers.append("Server-Timing", 'hpf-page-cache;desc="MISS"');
  const cacheCopy = new Response(response.clone().body, response);
  cacheCopy.headers.set("Cache-Control", `public, max-age=${EDGE_TTL_SECONDS}`);
  cacheCopy.headers.set(STORED_AT, String(Date.now()));
  cacheCopy.headers.delete("Server-Timing");
  ctx.waitUntil(cache.put(key, cacheCopy).catch(error => {
    console.warn("[public-page-cache] write failed", error);
  }));
  return response;
}
