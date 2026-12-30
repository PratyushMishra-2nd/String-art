// What we ask of the thread. Thread can only be added, so near-white skin with dark features leaves stray lines across the face.
// Asking for an even weave of middle grey, with features carved out of it, keeps eyes and smiles. Why and how well: council/1-speed.md, round 2.
import type { Ground, Portrait } from "./contract.ts";
const S = 256, N = S * S;
type Recipe = { base: number; broad: number; shapes: number; fine: number; /** Dark thread only: spots at least this bright in the photo may be brightened in full. */ full?: number; /** How far the whole picture darkens when the person's own skin is darker than MIDDLE, so dark skin is not drawn light. */ follow?: number; };
export const RECIPES: Record<Ground | "two", Recipe> = {
  light: { base: .17, broad: .80, shapes: .90, fine: .70, full: .8, follow: .3 },
  dark: { base: .46, broad: .40, shapes: 1.3, fine: 1.1 }, // light thread burns out quickly, so it starts low; the grey backdrop is what dark hair stands out against
  two: { base: .47, broad: .50, shapes: .80, fine: .70, full: .8 }, // each face takes its darks from its own hair and shadows; an even grey for both left neither enough room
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
/** How light this person's skin is: `lit` is the tone that 92% of the face is darker than, so only teeth, eyes and shine go above it. A lower share would let a beard pull it down. `middle` is the tone of half of it.
 *  The rubbing brush only ever raises care, so the face is everything from 20 up, and the flat backdrop is left out. That keeps a rubbed eye or smile from changing the tones of the rest. */
const LIT = .92, MIDDLE = .62;
function skin({ grey: g, care }: Portrait) {
  const h = new Float64Array(256); let all = 0; for (let i = S; i < N - S; i++) { const v = g[i]!; if (care[i]! >= 20 && !(v === g[i - 1] && v === g[i + 1] && v === g[i - S] && v === g[i + S])) { h[v]!++; all++; } }
  const below = (share: number) => { let sum = 0; for (let v = 0; v < 256; v++) if ((sum += h[v]!) > share * all) return v / 255; return .6; }; return { lit: below(LIT), middle: below(.5) };
}
export function ask(p: Portrait, kind: Ground | "two", contrast: number, target: Uint8Array) {
  if (p.grey.length !== N || p.care.length !== N) throw new Error("a portrait must be 256 by 256");
  const r = RECIPES[kind], { t, wide, mid, thin } = layers(p.grey), { lit, middle } = skin(p), base = r.base + (r.follow ?? 0) * Math.min(0, middle - MIDDLE);
  for (let i = 0; i < N; i++) {
    const g = t[i]!; let d = contrast * (r.shapes * (g - mid[i]!) + r.fine * (g - thin[i]!)); if (r.full && d > 0) d *= Math.min(1, Math.max(.25, g / r.full));
    let v = base + r.broad * wide[i]! + d; const most = base + r.broad * g + 1.2 * Math.max(0, g - lit); // lips in a dark beard are lighter than the beard but not than the skin; light thread needs those highlights, so the dark board has no such limit
    if (r.full && d > 0 && v > most) v = Math.max(most, v - d);
    target[i] = Math.round(255 * Math.min(1, Math.max(.12, v)));
  }
}
