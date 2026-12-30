// Times the shipping engine against its TypeScript twin and a C copy, and checks that all three give the same lines.
// Usage: node tools/bench.ts | bun tools/bench.ts | bun tools/bench.ts chrome [path to Chrome or Edge] (hidden, with an empty profile of its own)
import { bytes, face, FACES, ring } from "../bench/faces.ts";
import { measure } from "../bench/measure.ts";
if (process.argv[2] !== "chrome") {
  const bun = (process.versions as Record<string, string>).bun; console.log(bun ? `Bun ${bun}` : `Node ${process.versions.node}`);
  console.log(measure(FACES.map(face), ring, bytes("../src/engine/thread.wasm"), bytes("thread-c.wasm")).join("\n"));
} else {
  const { mkdtempSync, rmSync } = await import("node:fs"), { tmpdir } = await import("node:os"), { join, basename } = await import("node:path"), root = join(import.meta.dir, "..");
  const made = await Bun.build({ entrypoints: ["bench/browser-page.ts", "bench/browser-worker.ts", "src/engine/worker.ts"].map(p => join(root, p)), minify: true, naming: { entry: "[name].js", asset: "[name].[ext]" } });
  const files = new Map(made.outputs.map(o => [basename(o.path), o])); let done!: (t: string) => void; const result = new Promise<string>(r => done = r);
  const server = Bun.serve({ port: 0, hostname: "127.0.0.1", async fetch(q) { const p = new URL(q.url).pathname; if (p === "/done") { done(await q.text()); return new Response(); } if (p === "/") return new Response("<!doctype html><script type=module src=/browser-page.js></script>", { headers: { "content-type": "text/html" } });
    const f = p === "/engine/worker.js" ? files.get("worker.js") : files.get(p.slice(1)) ?? (/^\/(bench|src\/engine)\/[\w/.-]+$/.test(p) && !p.includes("..") ? Bun.file(join(root, p)) : undefined) ?? (p === "/engine/thread.wasm" ? files.get("thread.wasm") : undefined); return f ? new Response(f) : new Response("", { status: 404 }); } });
  const dir = mkdtempSync(join(tmpdir(), "string-art-")), chrome = Bun.spawn([process.argv[3] ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", "--headless=new", `--user-data-dir=${dir}`, "--no-first-run", `http://127.0.0.1:${server.port}/`], { stdout: "ignore", stderr: "ignore" });
  console.log(await Promise.race([result, Bun.sleep(120000).then(() => "timed out")])); chrome.kill(); await chrome.exited; server.stop(true); await Bun.sleep(500); try { rmSync(dir, { recursive: true, force: true }); } catch { /* Chrome may still hold a file */ } process.exit(0);
}
