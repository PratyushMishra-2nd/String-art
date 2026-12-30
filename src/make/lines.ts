// The plan as a list of lines to wind, and the ways of finding your place in it.
import type { Nail, Plan, Wish } from "../engine/contract.ts";

export type Colour = "blue" | "yellow";
export type Line = { from: number; to: number; colour?: Colour };

const along = (path: number[], colour?: Colour) => path.slice(1).map((to, i): Line => colour ? { from: path[i]!, to, colour } : { from: path[i]!, to });
/** Every line in winding order. Two Faces switches between its two threads, and each thread carries on from where it was left. */
export function linesOf(plan: Pick<Plan, "path" | "second">): Line[] {
  if (!plan.second) return along(plan.path);
  const left = { blue: along(plan.path, "blue"), yellow: along(plan.second.path, "yellow") }, at = { blue: 0, yellow: 0 }, out: Line[] = [];
  for (const r of plan.second.runs) { for (const l of left[r.colour].slice(at[r.colour], at[r.colour] + r.lines)) out.push(l); at[r.colour] += r.lines; }
  for (const c of ["blue", "yellow"] as const) for (const l of left[c].slice(at[c])) out.push(l);
  return out;
}
/** The part of a plan already on the board, in the engine's words. */
export function woundSoFar(plan: Plan, done: number): Pick<Wish, "wound" | "woundSecond"> {
  if (done <= 0) return {};
  if (!plan.second) return { wound: plan.path.slice(0, done + 1) };
  const runs: { colour: Colour; lines: number }[] = [], n = { blue: 0, yellow: 0 };
  for (const l of linesOf(plan).slice(0, done)) { const r = runs.at(-1); if (r?.colour === l.colour) r!.lines++; else runs.push({ colour: l.colour!, lines: 1 }); n[l.colour!]++; }
  return { wound: plan.path.slice(0, n.blue + 1), woundSecond: { path: plan.second.path.slice(0, n.yellow + 1), runs } };
}
/** True only when the new plan starts with exactly the lines already wound. Nothing else may replace a plan in use. */
export function keepsWound(before: Plan, after: Plan, done: number) {
  const a = linesOf(before), b = linesOf(after);
  for (let i = 0; i < done; i++) if (!b[i] || a[i]!.from !== b[i]!.from || a[i]!.to !== b[i]!.to || a[i]!.colour !== b[i]!.colour) return false;
  return true;
}
/** Writes down where the thread really went: line `i` (from 0) ended on `nail`. The line after it then starts there. */
export function correct(plan: Plan, i: number, nail: number): Plan {
  const l = linesOf(plan); let k = 0; for (let j = 0; j <= i; j++) if (l[j]!.colour === l[i]!.colour) k++;
  const swap = (p: number[]) => p.map((v, j) => j === k ? nail : v);
  return l[i]!.colour === "yellow" ? { ...plan, second: { ...plan.second!, path: swap(plan.second!.path) } } : { ...plan, path: swap(plan.path) };
}

export type Place = { done: number; sure: "exact" | "swapped" | "close" };
/**
 * The last two nails say where someone is: `before` is the nail the thread left, `last` the one it is on now.
 * Exact places come first; then the same two nails the other way round; then, only if neither fits, places one nail off.
 */
export function findPlace(lines: Line[], before: number, last: number, count: number, near = 0, colour?: Colour): Place[] {
  const off = (a: number, b: number) => { const d = Math.abs(a - b); return Math.min(d, count - d); }, out: Place[] = [];
  const pick = (sure: Place["sure"], fits: (l: Line) => boolean) => lines.forEach((l, i) => { if ((!colour || l.colour === colour) && fits(l)) out.push({ done: i + 1, sure }); });
  pick("exact", l => l.from === before && l.to === last);
  if (!out.length) pick("swapped", l => l.from === last && l.to === before);
  if (!out.length) pick("close", l => off(l.from, before) + off(l.to, last) === 1);
  return out.sort((a, b) => Math.abs(a.done - near) - Math.abs(b.done - near));
}

/** Where a nail is, read as a clock face. */
export function clock(n: Nail): { hour: number; words: string } {
  const hour = Math.round((Math.atan2(n[0] - .5, .5 - n[1]) / (Math.PI * 2) + 1) * 12) % 12 || 12;
  return { hour, words: ["top", "top right", "upper right", "right", "lower right", "bottom right", "bottom", "bottom left", "lower left", "left", "upper left", "top left"][hour % 12]! };
}
/** Which way the thread goes round the outside of a nail, so that it hooks on and does not slip off. */
export function roundWay(from: Nail, at: Nail, next: Nail): "clockwise" | "anticlockwise" {
  return (at[0] - from[0]) * (next[1] - at[1]) - (at[1] - from[1]) * (next[0] - at[0]) > 0 ? "clockwise" : "anticlockwise";
}
export type Block = { first: number; start: number; colour?: Colour; nails: number[] };
/** Blocks for the printed sheet: 50 lines, cut short where the thread changes colour. */
export function blocks(lines: Line[], size = 50) {
  const out: Block[] = [];
  lines.forEach((l, i) => { const b = out.at(-1); if (!b || b.nails.length === size || b.colour !== l.colour) out.push({ first: i + 1, start: l.from, colour: l.colour, nails: [l.to] }); else b.nails.push(l.to); });
  return out;
}
