// Serves dist/ on this computer only.
const port = +(process.env.PORT ?? 4180);
Bun.serve({ hostname: "127.0.0.1", port, async fetch(r) { const p = decodeURIComponent(new URL(r.url).pathname), f = Bun.file(`dist${p === "/" ? "/index.html" : p}`); return !p.includes("..") && await f.exists() ? new Response(f, { headers: { "cache-control": "no-store" } }) : new Response("Not found", { status: 404 }); } });
console.log(`http://127.0.0.1:${port}/`);
