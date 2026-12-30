// The real shape of a plan: where every nail stands and how high every length of thread lies, in millimetres.
import type { Plan, Wish } from "../engine/contract.ts";
export type Built = Pick<Wish, "nails" | "threadMm" | "boardMm">;
/** Nails stand 12 mm proud and are 1.5 mm thick. The first thread sits a little above the board, and the pile never reaches the heads. */
export const NAIL = { tall: 12, r: .75, head: 1.2 }, FOOT = 1.8, TOP = 10.2;
export const BLACK = 0, BLUE = 1, YELLOW = 2;
/** Eight numbers for each: one end (x, y, z), the other end, then radius and kind for a nail part, or order (0 to 1) and colour for a thread. */
export type Strands = { threads: Float32Array; nails: Float32Array };

/** x runs right, y up, z out of the board. The middle of the board is 0, 0, 0. */
export function strands(plan: Pick<Plan, "path" | "second">, w: Built): Strands {
  const at = w.nails.map(([x, y]) => [(x - .5) * w.boardMm, (.5 - y) * w.boardMm] as const), visits = new Uint16Array(at.length), tint = new Uint8Array(at.length);
  const blue = { path: plan.path, i: 0, z: FOOT, ink: plan.second ? BLUE : BLACK }, yellow = { path: plan.second?.path ?? [], i: 0, z: FOOT, ink: YELLOW };
  const runs = plan.second?.runs ?? [{ colour: "blue" as const, lines: plan.path.length - 1 }], total = runs.reduce((n, r) => n + r.lines, 0);
  for (const p of [blue.path, yellow.path]) for (const n of p) visits[n]!++;
  // each turn round a nail lifts the next by one thread; a crowded nail is pressed down until the pile fits
  const lift = Math.min(w.threadMm, (TOP - FOOT) / Math.max(1, ...visits)), out = NAIL.r + w.threadMm / 2; visits.fill(0);
  /** Which side of nail `i` the thread passes. It goes round the outside of the turn, so both of its lines there are on the same side. */
  const side = (p: number[], i: number) => { const a = at[p[i - 1] ?? p[i]!]!, b = at[p[i]!]!, c = at[p[i + 1] ?? p[i]!]!; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) >= 0 ? out : -out; };
  const threads = new Float32Array(total * 8); let n = 0;
  for (const r of runs) for (let k = 0, t = r.colour === "yellow" ? yellow : blue; k < r.lines; k++, n++) {
    const i = t.i++, a = at[t.path[i]!]!, b = at[t.path[i + 1]!]!, d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[1] - a[1]) / d, y = -(b[0] - a[0]) / d, s = side(t.path, i), e = side(t.path, i + 1), from = t.z;
    const end = t.path[i + 1]!; tint[end] = !visits[end] || tint[end] === t.ink ? t.ink : 3; t.z = FOOT + lift * ++visits[end]!; threads.set([a[0] + x * s, a[1] + y * s, from, b[0] + x * e, b[1] + y * e, t.z, n / Math.max(1, total - 1), t.ink], n * 8); }
  // each nail is a shaft (0), the thread wound round it (1 and the colour, or 4 for both) and a head (9)
  const nails = new Float32Array(at.flatMap(([x, y], i) => [x, y, 0, x, y, NAIL.tall, NAIL.r, 0, x, y, FOOT - w.threadMm / 2, x, y, FOOT + lift * visits[i]! + w.threadMm / 2, visits[i] ? out + w.threadMm / 2 : 0, 1 + tint[i]!, x, y, NAIL.tall, x, y, NAIL.tall, NAIL.head, 9]));
  return { threads, nails };
}
