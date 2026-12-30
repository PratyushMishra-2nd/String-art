// Runs in a hidden browser: the timings in a worker, then the real engine through its front door while a wish is sent on every frame.
import { startEngine } from "../src/engine/index.ts";
import type { Nail, Portrait, Wish } from "../src/engine/contract.ts";
const get = async (p: string) => new Uint8Array(await (await fetch(p)).arrayBuffer()), names = ["mona", "jemison", "ride", "lincoln"], mid = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1]!;
const ring = (n: number): Nail[] => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n; return [.5 + .49 * Math.sin(a), .5 - .49 * Math.cos(a)]; });
(async () => {
  const faces: Portrait[] = await Promise.all(names.map(async n => ({ grey: await get(`/bench/faces/${n}.grey`), care: await get(`/bench/faces/${n}.care`) }))), wish = (i: number, lines: number): Wish => ({ portrait: faces[i % 4]!, nails: ring(240), ground: "light", threadMm: .2, boardMm: 510.2, lines, contrast: 1 });
  const w = new Worker("/browser-worker.js", { type: "module" }), out: string[] = await new Promise(async (done, fail) => { w.onmessage = e => done(e.data); w.onerror = e => fail(new Error(e.message)); w.postMessage({ faces, nails: { 240: ring(240), 300: ring(300) }, blood: await get("/src/engine/thread.wasm"), c: await get("/bench/thread-c.wasm") }); }); w.terminate(); out.push("");
  for (const only of ["blood", "typescript"] as const) {
    const begin = performance.now(), e = startEngine({ only }), first = await e.solve(wish(0, 3000)), cold = performance.now() - begin; for (let i = 0; i < 12; i++) await e.solve(wish(i, 3000));
    for (const [what, change] of [["contrast slider", (i: number): Wish => ({ ...wish(0, 3000), contrast: .5 + (i % 60) / 60 })], ["new photo each frame, like a camera", (i: number) => wish(i, 3000)]] as const) {
      const waits: number[] = []; let sent = 0, late = 0, last = performance.now(); const end = last + 3000; while (performance.now() < end) { const s = performance.now(); void e.solve(change(sent++)).then(p => { if (p) waits.push(performance.now() - s); }); await new Promise(requestAnimationFrame); const n = performance.now(); if (n - last > 34) late++; last = n; }
      out.push(`${first!.engine}, ${what}: ${(waits.length / 3).toFixed(0)} new portraits a second, ${mid(waits).toFixed(0)} ms from asking to having it, ${late} of ${sent} page frames late`); }
    out.push(`${first!.engine}: first portrait ${cold.toFixed(0)} ms after starting, loading included`); e.close();
  }
  return out.join("\n");
})().catch(e => `failed: ${e?.stack ?? e}`).then(t => fetch("/done", { method: "POST", body: `${navigator.userAgent.match(/Chrome\/\d+/)?.[0] ?? navigator.userAgent}\n${t}` }));
