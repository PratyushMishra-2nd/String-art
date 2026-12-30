// What we ask of the thread. Thread can only be added, so near-white skin with dark features leaves stray lines across the face.
// Asking for an even weave of middle grey, with features carved out of it, keeps eyes and smiles. Why and how well: council/1-speed.md, round 2.
import type { Ground, Portrait } from "./contract.ts";
const S = 256, N = S * S;
type Recipe = { base: number; broad: number; shapes: number; fine: number; /** Only spots this bright in the photo may be brightened in full. */ full?: number };
export const RECIPES: Record<Ground | "two", Recipe> = {
  light: { base: .42, broad: .40, shapes: .90, fine: .70, full: .8 },
  dark: { base: .635, broad: .25, shapes: .60, fine: .45 },
  two: { base: .62, broad: .15, shapes: .80, fine: .70, full: .8 },
};
const near = (i: number) => i < 0 ? 0 : i >= S ? S - 1 : i;
/** One pass along rows, turned on its side, so two passes blur both ways. */
function pass(a: Float32Array, kernel: Float32Array) { const R = kernel.length >> 1, o = new Float32Array(N); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (let k = -R; k <= R; k++) v += a[y * S + near(x + k)]! * kernel[k + R]!; o[x * S + y] = v; } return o; }
function box(a: Float32Array, R: number) { const o = new Float32Array(N), w = 1 / (2 * R + 1); for (let y = 0; y < S; y++) { const r = y * S; let v = a[r]! * (R + 1); for (let i = 1; i <= R; i++) v += a[r + near(i)]!; for (let x = 0; x < S; x++) { o[x * S + y] = v * w; v += a[r + near(x + R + 1)]! - a[r + near(x - R)]!; } } return o; }
/** A soft blur. Wide ones are three box blurs, which look the same and cost no more as they widen. */
export function blur(a: Float32Array, s: number) {
  if (s >= 5) { const R = Math.round(Math.sqrt(4 * s * s + 1) / 2 - .5); for (let i = 0; i < 6; i++) a = box(a, R); return a; }
  const R = Math.ceil(3 * s), k = Float32Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * s * s))), sum = k.reduce((p, q) => p + q); return pass(pass(a, k.map(v => v / sum)), k.map(v => v / sum));
}
/** The blurs depend only on the photo, so a contrast slider does not repeat them. */
let last: { grey: Uint8Array; t: Float32Array; wide: Float32Array; mid: Float32Array; thin: Float32Array }[] = [];
const same = (a: Uint8Array, b: Uint8Array) => { for (let i = 0; i < N; i++) if (a[i] !== b[i]) return false; return true; };
function layers(grey: Uint8Array) {
  const old = last.find(l => same(l.grey, grey)); if (old) return old;
  const t = Float32Array.from(grey, v => v / 255), made = { grey: grey.slice(), t, wide: blur(t, S / 16), mid: blur(t, S / 28), thin: blur(t, S / 90) }; last = [made, ...last].slice(0, 2); return made;
}
export function ask(p: Portrait, kind: Ground | "two", contrast: number, target: Uint8Array) {
  if (p.grey.length !== N || p.care.length !== N) throw new Error("a portrait must be 256 by 256");
  const r = RECIPES[kind], { t, wide, mid, thin } = layers(p.grey);
  for (let i = 0; i < N; i++) { let d = contrast * (r.shapes * (t[i]! - mid[i]!) + r.fine * (t[i]! - thin[i]!)); if (r.full && d > 0) d *= Math.min(1, Math.max(.25, t[i]! / r.full)); target[i] = Math.round(255 * Math.min(1, Math.max(.12, r.base + r.broad * wide[i]! + d))); }
}
