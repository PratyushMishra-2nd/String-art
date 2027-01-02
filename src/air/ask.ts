// What each eye should see: the portrait in the oval the hoops make, with the same amount of thread at every height for everyone.
import type { Portrait } from "../engine/contract.ts";
import { ask } from "../engine/tone.ts";
import type { Frame } from "./frame.ts";
import { S } from "./lines.ts";
const N = S * S, clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v;
/** The picture each eye gets is a square this big around the ball, in millimetres from the middle to the edge. */
export const windowOf = (f: Frame) => f.radius * 1.045;
/** Half the width of the portrait square, and how far it is lowered. */
const SIZE = .885, LOWER = .02;
/** How light the backdrop is at the hoops, and how much darker than the photo everything is asked to be. Darker means more lines to draw with. */
const PALE = 200, DEEPER = .87;
export type Ask = { target: Uint8Array; care: Uint8Array; /** 1 where nobody is, so the tone there may change. */ back: Float32Array };
const thread = (tone: number) => -Math.log(Math.max(.004, ((tone / 255) ** 2.2 - .02) / .98)), tone = (thread: number) => 255 * (.02 + .98 * Math.exp(-thread)) ** (1 / 2.2);
/** The oval around a face, in millimetres: as wide as the hoops leave open. */
export const oval = (f: Frame) => [f.radius * Math.min(.8, .707 + (f.hoops - 2) * .05), f.radius * .98] as const;

export function askFor(p: Portrait, f: Frame): Ask {
  const made = new Uint8Array(N); ask(p, "light", 1, made);
  const win = windowOf(f), half = f.radius * SIZE, [ow, oh] = oval(f), o: Ask = { target: new Uint8Array(N), care: new Uint8Array(N), back: new Float32Array(N) };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = ((x + .5) / S * 2 - 1) * win, Y = ((y + .5) / S * 2 - 1) * win, u = clamp((X / half + 1) / 2 * S - .5, 0, S - 1.01), v = clamp(((Y / half - LOWER) + 1) / 2 * S - .5, 0, S - 1.01), q = (v | 0) * S + (u | 0), fx = u % 1, fy = v % 1, i = y * S + x;
    const read = (a: Uint8Array) => (a[q]! * (1 - fx) + a[q + 1]! * fx) * (1 - fy) + (a[q + S]! * (1 - fx) + a[q + S + 1]! * fx) * fy, care = read(p.care), k = Math.hypot(X / ow, Y / oh), m = clamp((1 - k) / .16);
    o.target[i] = (PALE + (read(made) - PALE) * m) * DEEPER; o.care[i] = k > 1.12 ? 0 : 6 + (care - 6) * m; o.back[i] = k > 1.05 ? 0 : 1 - m * clamp((care - 10.2) / 1.6);
  }
  return o;
}
/** A heart made of light, for the side of a sculpture with one person. Thread draws a pale shape in a dark ground best, as it does a face in dark hair. */
export function heart(f: Frame): Ask {
  const win = windowOf(f), [ow, oh] = oval(f), o: Ask = { target: new Uint8Array(N), care: new Uint8Array(N), back: new Float32Array(N) }, size = f.radius * .46;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = ((x + .5) / S * 2 - 1) * win, Y = (1 - (y + .5) / S * 2) * win, a = X / size, b = Y / size / 1.08 + .1, h = (a * a + b * b - 1) ** 3 - a * a * b * b * b, near = Math.hypot(a, b), k = Math.hypot(X / ow, Y / oh), m = clamp((1 - k) / .16), i = y * S + x, cut = clamp(((b - .26) * .66 - Math.abs(a)) * 9) * clamp((1.5 - b) * 4), in_ = (near > 1.6 ? 0 : clamp(.5 - h * 4)) * (1 - cut); // the notch is cut wider and deeper than in a printed heart, because straight thread rounds it off
    o.target[i] = (PALE + (78 - PALE) * m) * (1 - in_) + 212 * in_; o.care[i] = k > 1.12 ? 0 : 6 + 14 * clamp((1.5 - near) * 4) + 34 * cut; o.back[i] = k > 1.05 ? 0 : clamp((near - 1.3) * 3);
  }
  return o;
}
/** A thread crosses each height once, whichever side you look from, so every picture needs the same amount of thread on every row.
 *  Without this, the darker person's thread has to go somewhere in the lighter person's face. The backdrops make up the difference. */
export function balance(all: Ask[]) {
  const sums = all.map(p => Array.from({ length: S }, (_, y) => { let has = 0, room = 0; for (let i = y * S; i < y * S + S; i++) { if (p.care[i]) has += thread(p.target[i]!); room += p.back[i]!; } return { has, room }; })), ROWS = 7;
  const short = all.map((_, k) => Array.from({ length: S }, (_, y) => { let d = 0, n = 0; for (let q = Math.max(0, y - ROWS); q <= Math.min(S - 1, y + ROWS); q++, n++) d += sums.reduce((s, r) => s + r[q]!.has, 0) / all.length - sums[k]![q]!.has; return d / n; }));
  all.forEach((p, k) => { for (let y = 0; y < S; y++) { const add = short[k]![y]! / Math.max(12, sums[k]![y]!.room); for (let i = y * S; i < y * S + S; i++) if (p.back[i]) p.target[i] = tone(clamp(thread(p.target[i]!) + add * p.back[i]!, .12, 2.2)); } });
  return all;
}
