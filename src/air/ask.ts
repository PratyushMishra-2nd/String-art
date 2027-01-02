// What each eye should see: the portrait in the oval the hoops make, with the same amount of thread at every height for everyone.
import type { Portrait } from "../engine/contract.ts";
import { ask, blur } from "../engine/tone.ts";
import type { Head } from "../photo/shape.ts";
import type { Frame } from "./frame.ts";
import { S } from "./lines.ts";
const N = S * S, clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v;
/** The picture each eye gets is a square this big around the ball, in millimetres from the middle to the edge. */
export const windowOf = (f: Frame) => f.radius * 1.045;
/** Half the width of the portrait square, and how far it is lowered. */
const SIZE = .885, LOWER = .02;
/** How light the backdrop is at the hoops, and how much darker than the photo everything is asked to be. Darker means more lines to draw with. */
const PALE = 200, DEEPER = .87;
export type Ask = { target: Uint8Array; care: Uint8Array; /** 1 where nobody is, so the tone there may change. */ back: Float32Array; at?: { half: number; cx: number; cy: number } };
const thread = (tone: number) => -Math.log(Math.max(.004, ((tone / 255) ** 2.2 - .02) / .98)), tone = (thread: number) => 255 * (.02 + .98 * Math.exp(-thread)) ** (1 / 2.2);
/** The oval around a face, in millimetres: as wide as the hoops leave open. */
export const oval = (f: Frame) => [f.radius * Math.min(.8, .707 + (f.hoops - 2) * .05), f.radius * .98] as const;

const T = (k: string, d: number) => { const m = String((globalThis as any).FIX ?? "").match(new RegExp(`(?:^| )${k}=(-?[\\d.]+)`)); return m ? +m[1]! : d; }; // TRIAL
export type Person = Portrait & { head?: Head | null };
/** Where a head sits in the portrait, in its pixels: the middle of the eyes, and how far hair and face reach. */
function reach(p: Person) {
  const h = p.head; if (!h) return null; const cols = new Float64Array(S), rows = new Float64Array(S); let all = 0;
  const low = Math.min(S, h.chin.y); for (let y = 0; y < low; y++) for (let x = 0; x < S; x++) { const i = y * S + x, v = h.person[i]! > 128 && (h.hair[i]! > 90 || p.care[i]! >= 20 || h.extra[i]! > 128) ? 1 : 0; cols[x]! += v; rows[y]! += v; all += v; }
  const ends = (a: Float64Array, k: number) => { let l = 0, r = S - 1, t = 0; while (l < S && (t += a[l]!) < all * k) l++; t = 0; while (r > 0 && (t += a[r]!) < all * k) r--; return [l, r] as const; }, [l, r] = ends(cols, .012), [t] = ends(rows, .004);
  return { l, r, t, b: h.chin.y, x: (h.eyes[0].x + h.eyes[1].x) / 2, y: (h.eyes[0].y + h.eyes[1].y) / 2 };
}
export function askFor(p: Person, f: Frame, v = 0, of = 1): Ask {
  const made = new Uint8Array(N); ask(p, "light", 1, made); const h = p.head ?? null, tone_ = Float32Array.from(made);
  let hairLight = 0;
  if (h) { // light hair
    const g = Float32Array.from(p.grey), near = blur(g, 2.2), wide = blur(g, 9), face = (i: number) => p.care[i]! >= 20; let hs = 0, hn = 0, ss = 0, sn = 0;
    const hair = blur(Float32Array.from(h.hair, (v, i) => Math.max(0, v / 255 - (h.extra[i]! > 128 ? 1 : 0))), 1.2);
    for (let i = 0; i < N; i++) { if (hair[i]! > .7) { hs += made[i]!; hn++; } else if (face(i) && hair[i]! < .1) { ss += made[i]!; sn++; } }
    const hm = hs / Math.max(1, hn), sm = ss / Math.max(1, sn); hairLight = hn > 400 ? clamp((hm - sm * .8) / (sm * .15)) : 0;
    const shift = T("hair", 0) * hairLight, strand = T("strand", 0) * (.35 + .65 * hairLight);
    for (let i = 0; i < N; i++) { const k = hair[i]!; if (k > .01) tone_[i] = clamp(tone_[i]! + k * (shift + strand * (g[i]! - near[i]!) + strand * .6 * (near[i]! - wide[i]!)), 24, 250); }
  }
  if (h && T("boost", 0)) { const a = blur(tone_, T("bw", 2)), c = blur(tone_, T("bw", 2) * 3.5), hair = blur(Float32Array.from(h.hair, v => v / 255), 1.2); for (let i = 0; i < N; i++) { const k = 1 + T("bhair", 0) * hair[i]!; tone_[i] = clamp(tone_[i]! + k * (T("boost", 0) * (tone_[i]! - a[i]!) + T("mid", 0) * (a[i]! - c[i]!)), 10, 252); } }
  const win = windowOf(f), [ow, oh] = oval(f), o: Ask = { target: new Uint8Array(N), care: new Uint8Array(N), back: new Float32Array(N) }, R = f.radius;
  let half = R * SIZE, cx = 0, cy = LOWER * half; const at = T("fit", 0) ? reach(p) : null;
  if (at) { // the whole head inside the oval, if it is not too small for that
    const mx = (at.l + at.r) / 2, my = (at.t + at.b) / 2, w = (at.r - at.l) / 2, t = (at.b - at.t) / 2, want = Math.min(T("fitw", .9) * ow / w, T("fith", .8) * oh / t), k = clamp(want, R * SIZE * T("min", .84) / (S / 2), R * SIZE * T("max", 1.1) / (S / 2)); half = k * S / 2;
    cx = -(mx * .6 + at.x * .4 - S / 2) * k; cy = -(my - S / 2) * k + .03 * R;
  }
  cy += (of > 1 ? v / (of - 1) - .5 : 0) * 2 * T("lift", 0) * R; o.at = { half, cx, cy };
  const skin = (() => { let a = 0, c = 0; for (let i = 0; i < N; i++) if (p.care[i]! >= 20) { a += made[i]!; c++; } return a / Math.max(1, c); })(), deep = Math.min(DEEPER, T("skin", 999) / skin) * T("deep", 1);
  const pale = PALE + (T("dark", 200) - PALE) * hairLight;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = ((x + .5) / S * 2 - 1) * win, Y = ((y + .5) / S * 2 - 1) * win, a = ((X - cx) / half + 1) / 2 * S - .5, b = ((Y - cy) / half + 1) / 2 * S - .5, u = clamp(a, 0, S - 1.01), v = clamp(b, 0, S - 1.01), q = (v | 0) * S + (u | 0), fx = u % 1, fy = v % 1, i = y * S + x;
    const read = (a: ArrayLike<number>) => (a[q]! * (1 - fx) + a[q + 1]! * fx) * (1 - fy) + (a[q + S]! * (1 - fx) + a[q + S + 1]! * fx) * fy; let care = read(p.care); const k = Math.hypot(X / ow, Y / oh), m = clamp((1 - k) / .16);
    const body = h ? clamp((read(h.person) / 255 - .25) / .5) : clamp((care - 10.2) / 1.6), hair = h ? read(h.hair) / 255 : 0; care += hair * T("haircare", 0);
    if (h && T("band", 0)) { const e = (h.eyes[0].y + h.eyes[1].y) / 2, d = Math.hypot(h.eyes[0].x - h.eyes[1].x, h.eyes[0].y - h.eyes[1].y), tilt = (h.eyes[1].y - h.eyes[0].y) / (h.eyes[1].x - h.eyes[0].x), mx = (h.eyes[0].x + h.eyes[1].x) / 2, dy = (b - e - (a - mx) * tilt) / d, dx = (a - mx) / d; care = Math.max(care, T("band", 0) * Math.exp(-((dy / .32) ** 4)) * clamp((1.15 - Math.abs(dx)) * 4)); }
    const ground = h ? pale : PALE, pic = h && T("dark", 200) !== 200 ? read(tone_) * body + ground * (1 - body) : read(tone_);
    o.target[i] = (ground + (pic - ground) * m) * (h ? deep : DEEPER); o.care[i] = k > 1.12 ? 0 : 6 + (care - 6) * m; o.back[i] = k > 1.05 ? 0 : 1 - m * body;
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
  const sums = all.map(p => Array.from({ length: S }, (_, y) => { let has = 0, room = 0; for (let i = y * S; i < y * S + S; i++) { if (p.care[i]) has += thread(p.target[i]!); room += p.back[i]!; } return { has, room }; }));
  const R2 = T("rows", 7), SM = T("smooth", 0), tot = Array.from({ length: S }, (_, y) => sums.reduce((s, r) => s + r[y]!.has, 0) / all.length), soft_ = SM ? tot.map((_, y) => { let d = 0, n = 0; for (let q = Math.max(0, y - 3 * SM | 0); q <= Math.min(S - 1, y + 3 * SM); q++) { const w = Math.exp(-((q - y) ** 2) / (2 * SM * SM)); d += tot[q]! * w; n += w; } return d / n; }) : tot;
  const short = all.map((_, k) => Array.from({ length: S }, (_, y) => { let d = 0, n = 0; for (let q = Math.max(0, y - R2); q <= Math.min(S - 1, y + R2); q++, n++) d += soft_[q]! - sums[k]![q]!.has; return d / n; }));
  all.forEach((p, k) => { for (let y = 0; y < S; y++) { const add = short[k]![y]! / Math.max(12, sums[k]![y]!.room); for (let i = y * S; i < y * S + S; i++) if (p.back[i]) p.target[i] = tone(clamp(thread(p.target[i]!) + add * p.back[i]!, .12, 2.2)); } });
  return all;
}
