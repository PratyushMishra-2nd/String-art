// From portraits to one thread, on whichever kernel is given. Everything here is shared, so Blood and TypeScript can differ only inside the kernel.
import { shade } from "../engine/board.ts";
import { around, frameFor, hub, nails, spotsOf, spotTurn, within, type Frame } from "./frame.ts";
import { asksFor, windowOf, type Person } from "./ask.ts";
import { cover, lay, S } from "./lines.ts";
import { MOST_LINES, type Kernel } from "./kernel.ts";
export type Wish = { /** One for each magic spot, in walking order. Up to 6. */ people: Person[]; frame?: Frame; /** The most lines, 20,000 if not given. It stops sooner when none helps. */ lines?: number; /** Times round the whole thread, moving one nail at a time. */ polish?: number };
export type Plan = { frame: Frame; /** Nails in winding order: one unbroken thread. */ path: number[]; ms: number; /** Until the first full thread, before polishing. */ firstMs: number; engine: "blood" | "typescript" };
export const ROUNDS = 6;
const PART = 250, TURNS = 300;
/** How far it has got: more thread is coming, all of it is on, it was made better, or nothing more will come. */
export type Stage = "winding" | "whole" | "better" | "done";
/** `tell` gets the thread as it is so far: every few hundred lines, when it is all on, then as it is polished. */
export function planner(kernel: Kernel, engine: Plan["engine"]) {
  const t = kernel.tables; let ready = ""; shade(t.look, "light");
  const open = new Uint8Array(t.free.length);
  return function plan(w: Wish, tell?: (p: Plan, stage: Stage) => void): Plan {
    const start = performance.now(), f = w.frame ?? frameFor(w.people.length), at = nails(f), M = at.length, V = spotsOf(f), half = windowOf(f), key = JSON.stringify(f);
    if (!w.people.length || w.people.length > V) throw new Error("there are more people than magic spots");
    if (key !== ready) { ready = ""; lay(at, Array.from({ length: V }, (_, i) => around(spotTurn(f, i), f.away)), half, t.lines, open, f.radius * .5, hub(f), f.shape && ((a, b) => within(f, a, b))); ready = key; }
    t.free.set(open); t.dark.fill(0); asksFor(w.people, f, V).forEach((a, v) => { t.target.set(a.target, v * S * S); t.care.set(a.care, v * S * S); });
    const a = cover(f.threadMm, half), most = Math.min(MOST_LINES, w.lines ?? 20000); kernel.look(M, V, a); t.path[0] = f.each >> 2; /* a nail out on the side */
    let n = 0, firstMs = 0; const now = (): Plan => ({ frame: f, path: Array.from(t.path.subarray(0, n + 1)), ms: performance.now() - start, firstMs, engine });
    for (;;) { const want = Math.min(most, n + TURNS); n = kernel.wind(M, V, a, n, want); if (n < want || n === most) break; tell?.(now(), "winding"); } firstMs = performance.now() - start; tell?.(now(), "whole");
    for (let r = 0; r < (w.polish ?? ROUNDS); r++) { kernel.look(M, V, a); let moved = 0; for (let i = 1; i < n; i += PART) moved += kernel.polish(M, V, a, i, Math.min(n, i + PART)); if (moved < n / 50) break; if (r + 1 < (w.polish ?? ROUNDS)) tell?.(now(), "better"); }
    const end = now(); tell?.(end, "done"); return end;
  };
}
