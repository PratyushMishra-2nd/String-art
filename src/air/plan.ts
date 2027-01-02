// From portraits to one thread, on whichever kernel is given. Everything here is shared, so Blood and TypeScript can differ only inside the kernel.
import type { Portrait } from "../engine/contract.ts";
import { shade } from "../engine/board.ts";
import { blur } from "../engine/tone.ts";
import { around, frameFor, nails, spotTurn, type Frame } from "./frame.ts";
import { askFor, balance, heart, windowOf } from "./ask.ts";
import { cover, lay, S } from "./lines.ts";
import { MOST_LINES, type Kernel } from "./kernel.ts";
export type Wish = { /** One for each magic spot, in walking order. Up to 4. */ people: Portrait[]; frame?: Frame; /** The most lines, 10,000 if not given. It stops sooner when none helps. */ lines?: number; /** Times round the whole thread, moving one nail at a time. */ polish?: number };
export type Plan = { frame: Frame; /** Nails in winding order: one unbroken thread. */ path: number[]; ms: number; /** Until the first full thread, before polishing. */ firstMs: number; engine: "blood" | "typescript" };
export const ROUNDS = 6;
const PART = 250;
/** `tell` gets the thread as it is so far: once when it is all on, then as it is polished. Return false to stop there. */
export function planner(kernel: Kernel, engine: Plan["engine"]) {
  const t = kernel.tables; let ready = ""; shade(t.look, "light");
  const open = new Uint8Array(t.free.length);
  return function plan(w: Wish, tell?: (p: Plan, done: boolean) => void): Plan {
    const start = performance.now(), f = w.frame ?? frameFor(w.people.length), at = nails(f), M = at.length, V = f.hoops, half = windowOf(f), key = JSON.stringify(f);
    if (!w.people.length || w.people.length > V) throw new Error("the number of people and hoops do not match");
    if (key !== ready) { ready = ""; lay(at, Array.from({ length: V }, (_, i) => around(spotTurn(f, i), f.away)), half, t.lines, open, f.radius * .5); ready = key; }
    t.free.set(open); t.dark.fill(0); const asks = w.people.map((p, v) => askFor(p, f, v, V)); (globalThis as any).ASKS = asks; while (asks.length < V) asks.push(heart(f)); balance(asks).forEach((a, v) => { t.target.set(a.target, v * S * S); t.care.set(a.care, v * S * S); });
    const a = cover(f.threadMm, half), most = Math.min(MOST_LINES, w.lines ?? 10000); kernel.look(M, V, a); t.path[0] = 0;
    const n = kernel.wind(M, V, a, 0, most), firstMs = performance.now() - start, now = (): Plan => ({ frame: f, path: Array.from(t.path.subarray(0, n + 1)), ms: performance.now() - start, firstMs, engine }); tell?.(now(), false);
    for (let r = 0; r < (w.polish ?? (globalThis as any).ROUNDS ?? ROUNDS); r++) { kernel.look(M, V, a); let moved = 0; for (let i = 1; i < n; i += PART) moved += kernel.polish(M, V, a, i, Math.min(n, i + PART)); if (moved < n / 50) break; if (r + 1 < (w.polish ?? ROUNDS)) tell?.(now(), false); }
    const F = String((globalThis as any).FIX ?? "").match(/feed=([\d.]+)/); if (F) for (let q = 0; q < 2; q++) { // TRIAL: ask for more where the thread fell short
      for (let v = 0; v < V; v++) { const got = blur(Float32Array.from({ length: S * S }, (_, i) => t.look[Math.min(8191, t.dark[v * S * S + i]!)]! / 16), 1.2), want = blur(Float32Array.from(asks[v]!.target), 1.2); for (let i = 0; i < S * S; i++) if (asks[v]!.care[i]! > 9) t.target[v * S * S + i] = Math.max(8, Math.min(250, t.target[v * S * S + i]! + +F[1]! * (want[i]! - got[i]!))); }
      for (let r = 0; r < 2; r++) { kernel.look(M, V, a); for (let i = 1; i < n; i += PART) kernel.polish(M, V, a, i, Math.min(n, i + PART)); } }
    const end = now(); tell?.(end, true); return end;
  };
}
