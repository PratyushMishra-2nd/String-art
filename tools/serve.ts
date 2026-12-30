// Serves dist/ on this computer only.
import { POLICY } from "./policy.ts";
const port = +(process.env.PORT ?? 4180);
const go = () => { if (process.argv.includes("--open")) Bun.spawn(["cmd", "/c", "start", "", `http://127.0.0.1:${port}/`]); };
try { Bun.serve({ hostname: "127.0.0.1", port, async fetch(r) { const p = decodeURIComponent(new URL(r.url).pathname), f = Bun.file(`dist${p === "/" ? "/index.html" : p}`); return !p.includes("..") && await f.exists() ? new Response(f, { headers: { "cache-control": "no-store", "content-security-policy": POLICY } }) : new Response("Not found", { status: 404 }); } });
} catch { console.log("It is already running. Opening it."); go(); process.exit(0); }
console.log(`String art is running. Open http://127.0.0.1:${port}/ and keep this window open.`);
go();
