// From a wish to a plan, on whichever kernel is given. Everything here is shared, so Blood and TypeScript can differ only inside the kernel.
import type { Nail, Plan, Wish } from "./contract.ts";
import { cover, geometry, lay, plainLight, shade, spots, type Spot } from "./board.ts";
import { MOST_LINES, MOST_NAILS, type Colour, type Kernel } from "./kernel.ts";
import { ask } from "./tone.ts";
/** Lines of one colour before the thread is swapped. Shorter runs look no better and mean more knots. */
export const RUN = 250;
/** How much light each solid thread sends back, 0 to 65535: in daylight, and through a blue filter. Bright blue and bright yellow. */
export const INK = { blue: [4784, 42600], yellow: [48500, 3200] } as const;
/** The hidden face counts almost as much as the one in front. At half, it was recognised in only 5 of 35 pairs; now in 19, and the one in front in 28 (0.12 mm thread, 300 nails, 8,000 lines). */
const PAPER = 65535, HIDDEN = .9;
type Colours = "blue" | "yellow";
const other = (c: Colours): Colours => c === "blue" ? "yellow" : "blue";

export function solver(kernel: Kernel, engine: Plan["engine"]) {
  const t = kernel.tables; let nails: Nail[] = [], at: Spot[] = [], id = new Int32Array(0);
  function board(next: Nail[]) {
    if (next.length < 2 || next.length > MOST_NAILS) throw new Error(`a board needs 2 to ${MOST_NAILS} nails`);
    if (next.length === nails.length && next.every((n, i) => n[0] === nails[i]![0] && n[1] === nails[i]![1])) return;
    nails = []; at = spots(next); id = geometry(at, t.lines); nails = next.map(n => [n[0], n[1]]);
  }
  /** Lines already on the board are not wound twice. */
  function used(id: Int32Array, path: number[]) { const N = at.length; for (let i = 1; i < path.length; i++) { const a = path[i - 1]!, b = path[i]!; id[a * N + b] = id[b * N + a] = -1; } }
  return function solve(w: Wish): Plan {
    const start = performance.now(), N = w.nails.length; board(w.nails);
    const wound = w.wound?.length ? w.wound : [0]; const check = (p: number[]) => { if (p.some(n => !Number.isInteger(n) || n < 0 || n >= N)) throw new Error("a wound line uses a nail that is not there"); }; check(wound);
    const want = Math.min(MOST_LINES, Math.max(0, Math.floor(w.lines) - (wound.length - 1))), a = cover(w.threadMm, w.boardMm), path = wound.slice();
    const end = (more: Pick<Plan, "second" | "stopped">): Plan => ({ path, ...more, ms: performance.now() - start, engine });
    t.care.set(w.portrait.care); t.id.set(id); used(t.id, wound);
    if (!w.hidden) {
      ask(w.portrait, w.ground, w.contrast, t.target); shade(t.look, w.ground); t.dark.fill(0); lay(t, at, wound, a);
      kernel.field(a); kernel.rows(t.gain, t.id, t.worth, N);
      const n = kernel.wind(N, want, a, wound.at(-1)!); for (let i = 0; i < n; i++) path.push(t.out[i]!);
      return end({ stopped: n === want ? "asked" : "nothing-helps" });
    }
    // Two Faces: blue for the person everyone sees, yellow for the one behind. Each run is laid over the last, and the solver sees what it covers.
    ask(w.portrait, "two", w.contrast, t.target); ask(w.hidden, "two", w.contrast, t.hidden); for (let i = 0; i < t.hiddenCare.length; i++) t.hiddenCare[i] = Math.round(w.hidden.care[i]! * HIDDEN);
    plainLight(t.look); t.eye.fill(PAPER); t.blue.fill(PAPER); t.id2.set(id);
    const before = w.woundSecond ?? { path: [0], runs: wound.length > 1 ? [{ colour: "blue" as const, lines: wound.length - 1 }] : [] }, yellow = before.path.length ? before.path.slice() : [0]; check(yellow);
    const threads: Record<Colours, Colour & { path: number[] }> = { blue: { gain: t.gain, id: t.id, worth: t.worth, ink: INK.blue, path }, yellow: { gain: t.gain2, id: t.id2, worth: t.worth2, ink: INK.yellow, path: yellow } };
    const runs = before.runs.map(r => ({ ...r })), open = new Set<Colours>(["blue", "yellow"]), laid = { blue: 0, yellow: 0 };
    for (const { colour, lines } of runs) { lay(t, at, threads[colour].path.slice(laid[colour], laid[colour] + lines + 1), a, INK[colour]); laid[colour] += lines; }
    if (laid.blue !== path.length - 1 || laid.yellow !== yellow.length - 1) throw new Error("the wound threads and their runs do not match");
    used(t.id2, yellow); let left = Math.max(0, want - laid.yellow); const now = runs.at(-1), part = now ? now.lines % RUN : 0; // finish a run that was stopped part-way
    for (let colour: Colours = now ? part ? now.colour : other(now.colour) : "blue", most = RUN - part; left > 0 && open.size; colour = other(colour), most = RUN) {
      if (!open.has(colour)) continue;
      const c = threads[colour], ask = Math.min(most, left); kernel.fieldTwo(c, a); kernel.rows(c.gain, c.id, c.worth, N);
      const n = kernel.windTwo(c, N, ask, a, c.path.at(-1)!); for (let i = 0; i < n; i++) c.path.push(t.out[i]!);
      left -= n; if (n < ask && n < RUN / 5) open.delete(colour); // a few lines are not worth another swap of thread
      if (n) { const last = runs.at(-1); if (last?.colour === colour) last.lines += n; else runs.push({ colour, lines: n }); }
    }
    return end({ second: { path: yellow, runs }, stopped: left ? "nothing-helps" : "asked" });
  };
}
export type Solve = ReturnType<typeof solver>;
