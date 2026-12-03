const prefix = "/articles";
const origin = "https://rainbowhub-cms.pages.dev";
const published = "/_published-articles";
const publicFile = /^\/(?:assets\/[a-z0-9_.-]+\.(?:css|js)|fonts\/[a-z0-9_.-]+\.woff2|media\/[a-f0-9]{64}\.(?:png|jpg|webp|gif|webm)|gallery\/[a-z0-9-]+\/[a-z0-9-]+\.(?:png|jpg|webp|gif))$/i;
const publicPage = /^\/(?:[a-z0-9-]{2,50}\/)?[a-z0-9-]{1,100}(?:\/read|\/slide\/[1-9]\d*)?$/;
const privateRoot = /^\/(?:admin|api|content|assets|fonts|media|gallery|sports|images)(?:\/|$)/;

const missing = () => new Response("Article not found", { status: 404 });
const unavailable = () => new Response("Articles are temporarily unavailable. Please try again.", {
  status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "60" },
});

function redirect(source, pathname, status, search = "", hash = "") {
  const destination = new URL(source.origin);
  destination.pathname = pathname;
  destination.search = source.search || search;
  destination.hash = hash;
  return Response.redirect(destination, status);
}

export async function serveArticles(request, env, fetchOrigin = fetch) {
  const source = new URL(request.url);
  if (source.pathname !== prefix && !source.pathname.startsWith(prefix + "/")) {
    return env.ASSETS.fetch(request);
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const tail = source.pathname.slice(prefix.length).replace(/\/$/, "");
  const file = publicFile.test(tail);
  if (tail && tail !== "/sitemap.xml" && !file && (!publicPage.test(tail) || privateRoot.test(tail))) {
    return missing();
  }
  if (source.pathname !== prefix + tail) return redirect(source, prefix + tail, 301);

  // Published pages are static. Campaign parameters stay in the browser URL; cookies,
  // auth headers and click IDs are never passed to the publishing origin.
  const headers = new Headers();
  for (const name of ["If-None-Match", "If-Modified-Since", "Range", "If-Range"]) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  const upstream = (path, requestHeaders = headers) => fetchOrigin(new Request(origin + path, {
    method: request.method, headers: requestHeaders, redirect: "manual",
  }));
  try {
    const result = await upstream(file ? tail : published + tail);
    if (result.status === 404 && tail && !file && tail !== "/sitemap.xml") {
      // Existing slug aliases and old slide links remain in the CMS's route table.
      const oldPath = tail.endsWith("/read") ? tail.slice(0, -5) : tail;
      const old = await upstream("/_cms-articles" + oldPath, new Headers());
      const location = old.headers.get("Location");
      if ([301, 302, 307, 308].includes(old.status) && location) {
        const destination = new URL(location, origin);
        const path = destination.pathname.replace(/^\/_cms-articles(?=\/)/, "");
        if (destination.origin === origin && publicPage.test(path) && !privateRoot.test(path)) {
          return redirect(source, prefix + path.replace(/\/read$/, ""), old.status, destination.search, destination.hash);
        }
      }
      if (old.ok && oldPath !== tail) return redirect(source, prefix + oldPath, 301);
    }
    // Never leak an upstream redirect, auth challenge or cross-host cookie.
    if ([301, 302, 307, 308, 401, 403].includes(result.status) || result.status >= 500) return unavailable();
    if (result.status === 404 && !file) return tail ? missing() : unavailable();
    const response = new Response(result.body, result);
    response.headers.delete("Set-Cookie");
    return response;
  } catch {
    return unavailable();
  }
}

export default { fetch: (request, env) => serveArticles(request, env) };
