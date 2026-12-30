// Keeps the whole app on the phone, so a build goes on without the internet. Plain JavaScript: browsers load this file as it is.
const STORE = "string-art-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
// Pages say which files they use. Files named inside those files (workers, the solver, fonts) are fetched too.
self.addEventListener("message", e => { if (e.data?.keep) e.waitUntil(keep(e.data.keep)); });
async function keep(first) {
  const cache = await caches.open(STORE), todo = [...first], seen = new Set();
  while (todo.length && seen.size < 200) {
    const url = new URL(todo.pop(), self.registration.scope); url.hash = ""; if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope) || seen.has(url.href)) continue; seen.add(url.href);
    try {
      const r = await fetch(url.href); if (!r.ok) continue; await cache.put(url.href, r.clone());
      if (/javascript|css|html/.test(r.headers.get("content-type") ?? "")) for (const m of (await r.text()).matchAll(/["'(`]((?:\.{0,2}\/)?[\w./-]+\.(?:js|css|wasm|woff2|png|json|onnx|tflite|task|bin))["')`]/g)) { todo.push(new URL(m[1], url.href).href); todo.push(new URL(m[1], self.registration.scope).href); }
    } catch { /* offline, or not a file: what is already kept stays */ }
  }
}
self.addEventListener("fetch", e => {
  const r = e.request, url = new URL(r.url); if (r.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(STORE), had = await cache.match(r, { ignoreSearch: r.mode === "navigate" }) ?? (r.mode === "navigate" ? await cache.match(self.registration.scope) : undefined);
    const net = fetch(r).then(a => { if (a.ok && a.status === 200) void cache.put(r, a.clone()).catch(() => {}); return a; });
    if (r.mode === "navigate") { try { return await Promise.race([net, new Promise((_, no) => setTimeout(no, had ? 3000 : 60000))]); } catch { return had ?? Response.error(); } }
    // a name with a hash in it never changes; anything else could be from an older version of the app, so ask first
    if (had && /-[a-z0-9]{8}\.\w+$/.test(url.pathname)) { net.catch(() => {}); return had; } try { return await net; } catch { return had ?? Response.error(); }
  })());
});
