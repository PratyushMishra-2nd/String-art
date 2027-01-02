// A framed photo to the engine's Portrait: grey with a flat backdrop, and care. Only numbers in and out, so tests and a worker can both run it.
import { SIZE, type Portrait } from "../engine/contract.ts";
export type Pt = { x: number; y: number };
/** Maps are SIZE by SIZE, 0 to 1. `hair`, `skin` and `extra` (glasses, jewellery, headwear) come only from the larger model. */
export type Parts = { person: Float32Array; hair?: Float32Array; skin?: Float32Array; extra?: Float32Array };
export type Cut = Parts & { rgba: Uint8ClampedArray; faces: Pt[][]; others?: Pt[][]; /** 1 inside the photo, fading to 0 where it ends */ inside?: Float32Array };
/** Measured on the face. eyes: eye area against skin. range: light to dark inside the eyes. behind: backdrop against skin. burnt: share of skin with no detail. fine: sharp edges against skin. */
export type Measure = { skin: number; /** the brightest part of the photo */ white: number; uneven: number; eyes: number; range: number; behind: number; burnt: number; fine: number; glasses: number; /** how far the lips are apart, against the face's height */ gap: number; /** tone around the mouth against skin */ beard: number };
const n = SIZE, N = n * n, BACK = .45, OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const EYES = [[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]], BROWS = [[70,63,105,66,107,55,65,52,53,46],[300,293,334,296,336,285,295,282,283,276]];
const LIPS = [61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146], MOUTH = [78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95], NOSE = [129,98,97,2,326,327,358,4];
/** What the sculpture wants to know beyond the grey picture. Maps are SIZE by SIZE, 0 to 255; points are in the same pixels. */
export type Head = { hair: Uint8Array; /** glasses, hats and scarves */ extra: Uint8Array; person: Uint8Array; eyes: [Pt, Pt]; mouth: Pt; chin: Pt; top: Pt };
/** Only for a face, and only once the larger model is here. */
export function headOf(c: Cut): Head | null {
  const f = c.faces[0]; if (!f || !c.hair || !c.extra) return null; const b = (m: Float32Array) => Uint8Array.from(m, v => Math.round(Math.max(0, Math.min(1, v)) * 255)), mid = (...ids: number[]) => ({ x: ids.reduce((s, i) => s + f[i]!.x, 0) / ids.length, y: ids.reduce((s, i) => s + f[i]!.y, 0) / ids.length });
  return { hair: b(c.hair), extra: b(c.extra), person: b(c.person), eyes: [mid(33, 133), mid(263, 362)], mouth: mid(13, 14), chin: f[152]!, top: f[10]! };
}
const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, map = (f: (i: number) => number) => { const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = f(i); return o; };
export const ring = map(i => Math.hypot(i % n + .5 - n / 2, (i / n | 0) + .5 - n / 2) < .49 * n ? 1 : 0);
/** One box blur along k lines of m values: d from value to value, e from line to line. */
function box(src: Float32Array, o: Float32Array, m: number, k: number, d: number, e: number, R: number) {
  const part = 1 / (2 * R + 1); for (let j = 0; j < k; j++) { const b = j * e, last = b + (m - 1) * d, first = src[b]!, end = src[last]!; let t = first * R; for (let i = 0; i < R; i++) t += i < m ? src[b + i * d]! : end;
    for (let i = 0, p = b, q = b + R * d, r = b - R * d; i < m; i++, p += d, q += d, r += d) { t += i + R < m ? src[q]! : end; o[p] = t * part; t -= i > R ? src[r]! : first; } }
}
/** Three box blurs, close to a Gaussian of width s. The cost does not depend on s. */
export function blur(a: Float32Array, s: number, w = n, h = n) {
  const R = Math.round(Math.sqrt(4 * s * s + 1) / 2 - .5), o = a.slice(); if (R < 1) return o; const t = new Float32Array(w * h); for (let i = 0; i < 3; i++) { box(o, t, w, h, 1, w, R); box(t, o, h, w, w, 1, R); } return o;
}
/** Filled polygon with a soft edge. */
function area(f: Pt[], ids: number[], soft: number, grow = 1) {
  const p = ids.map(i => f[i]!), cx = p.reduce((s, q) => s + q.x, 0) / p.length, cy = p.reduce((s, q) => s + q.y, 0) / p.length, q = p.map(v => ({ x: cx + (v.x - cx) * grow, y: cy + (v.y - cy) * grow })), o = new Float32Array(N);
  const pad = 3 * soft + 4, xs = q.map(v => v.x), ys = q.map(v => v.y), l = clamp(Math.floor(Math.min(...xs) - pad), 0, n), r = clamp(Math.ceil(Math.max(...xs) + pad), 0, n), t = clamp(Math.floor(Math.min(...ys) - pad), 0, n), b = clamp(Math.ceil(Math.max(...ys) + pad), 0, n), w = r - l, h = b - t; if (w < 1 || h < 1) return o; // only its own box: these masks are small
  const m = new Float32Array(w * h); for (let y = 0; y < h; y++) { const at: number[] = []; for (let i = 0; i < q.length; i++) { const a = q[i]!, c = q[(i + 1) % q.length]!, v = y + t; if ((a.y > v) !== (c.y > v)) at.push(a.x + (v - a.y) / (c.y - a.y) * (c.x - a.x) - l); } at.sort((a, c) => a - c); for (let i = 0; i + 1 < at.length; i += 2) for (let x = Math.max(0, Math.ceil(at[i]!)); x <= Math.min(w - 1, at[i + 1]!); x++) m[y * w + x] = 1; }
  const s = blur(m, soft, w, h); for (let y = 0; y < h; y++) o.set(s.subarray(y * w, y * w + w), (y + t) * n + l); return o;
}
const most = (...m: Float32Array[]) => map(i => { let v = 0; for (const q of m) if (q[i]! > v) v = q[i]!; return v; });
/** Values below which the given shares of the masked pixels fall. */
export function shares(a: Float32Array, m: Float32Array, qs: number[], lo = 0, hi = 1) { const h = new Float64Array(1024); let t = 0; for (let i = 0; i < N; i++) if (m[i]! > .02) { h[clamp((a[i]! - lo) / (hi - lo) * 1023 | 0, 0, 1023)]! += m[i]!; t += m[i]!; } return qs.map(q => { let s = 0; for (let i = 0; i < 1024; i++) if ((s += h[i]!) >= q * t) return lo + (hi - lo) * (i + .5) / 1024; return hi; }); }
const middle = (f: Pt[]) => ({ x: (f[10]!.x + f[152]!.x) / 2, y: (f[10]!.y + f[152]!.y) / 2, h: Math.hypot(f[10]!.x - f[152]!.x, f[10]!.y - f[152]!.y), w: Math.hypot(f[234]!.x - f[454]!.x, f[234]!.y - f[454]!.y) });
function pack(grey: Float32Array, care: Float32Array): Portrait { const g = new Uint8Array(N), c = new Uint8Array(N); for (let i = 0; i < N; i++) if (ring[i]) { g[i] = Math.round(clamp(grey[i]!) * 255); c[i] = Math.round(clamp(care[i]!, 0, 64)); } else g[i] = Math.round(BACK * 255); return { grey: g, care: c }; }
/** `fast` leaves out the light evening and the measuring, for the camera. */
export function shape(c: Cut, fast = false): { portrait: Portrait; measure: Measure | null } {
  const L = map(i => (.26 * c.rgba[i * 4]! + .62 * c.rgba[i * 4 + 1]! + .12 * c.rgba[i * 4 + 2]!) / 255);
  if (!c.faces.length) { // a pet or an object: keep the whole scene, care about places with structure
    let seen = 0; for (let i = 0; i < N; i++) if (ring[i] && c.person[i]! > .6) seen++; const pet = seen > N * .04, near = blur(c.person.map(v => clamp((v - .15) / .4)), 3), keep = pet ? near.map(v => .2 + .8 * v) : new Float32Array(N).fill(1); // a pet's surroundings are quietened, not cut away: the model was made for people and leaves holes
    const [a, b] = shares(L, pet ? map(i => ring[i]! * near[i]!) : ring, [.01, .99]) as [number, number], u = L.map(v => clamp((v - a) / (b - a || 1))), wide = blur(u, n / 16), rough = blur(map(i => Math.abs(u[i]! - wide[i]!)), n * .025), top = shares(rough, ring, [.95])[0]! || 1, e = c.inside;
    return { portrait: pack(map(i => BACK + (u[i]! - BACK) * keep[i]! * (e?.[i] ?? 1)), map(i => 12 + 26 * clamp(rough[i]! / top) * keep[i]!)), measure: null };
  }
  // 1. the person alone: no one else, and nothing past the photo's edge
  const person = c.person.slice(), gone = new Float32Array(N); if (c.inside) for (let i = 0; i < N; i++) { person[i]! *= c.inside[i]!; gone[i] = 1 - c.inside[i]!; }
  for (const f of c.others ?? []) { const m = middle(f), o = area(f, OVAL, m.h * .06, 1.35), own = c.faces.map(g => ({ ...middle(g), o: area(g, OVAL, 1.5) }));
    for (let i = 0; i < N; i++) if (o[i]! > .01) { const x = i % n, y = i / n | 0, d = Math.hypot(x - m.x, y - m.y) / m.h; let mine = 0; for (const g of own) mine = Math.max(mine, g.o[i]!, clamp((d - Math.hypot(x - g.x, y - g.y) / g.h) * 8 + .5)); const v = Math.min(1, o[i]! * 1.2) * (1 - mine); person[i]! *= 1 - v; gone[i] = Math.max(gone[i]!, v); } }
  const F = c.faces.map(f => { const m = middle(f), h = m.h; return { f, ...m, oval: area(f, OVAL, h * .025), eyes: most(...EYES.map(e => area(f, e, h * .02, 1.3))), brows: most(...BROWS.map(e => area(f, e, h * .018, 1.12))), lips: area(f, LIPS, h * .015, 1.06), round: area(f, LIPS, h * .03, 1.9), nose: area(f, NOSE, h * .025, 1.05) }; });
  const face = most(...F.map(q => q.oval)), eyes = most(...F.map(q => q.eyes)), flat = c.skin ? most(face, blur(c.skin.map(v => v > .5 ? 1 : 0), 1.5)) : face;
  // 2. each face against its own skin, in equal steps for equal light ratios, so dark skin gets as much feature contrast as light skin
  const lg = L.map(v => Math.log(v + .035)), white = Math.max(.2, shares(L, ring, [.99])[0]!), T = new Float32Array(N), sum = new Float32Array(N), sit = new Float32Array(N); let measure: Measure | null = null;
  for (const q of F) {
    const skin = map(i => Math.max(0, q.oval[i]! - q.eyes[i]! - q.brows[i]! - q.lips[i]!) * (1 - (c.hair?.[i] ?? 0)) * (1 - (c.extra?.[i] ?? 0)) + 1e-4), mid = shares(L, skin, [.5])[0]!, m = Math.log(mid + .035);
    let glow: Float32Array | null = null; if (!fast) { const num = blur(map(i => lg[i]! * skin[i]!), q.h * .16), den = blur(skin, q.h * .16); glow = map(i => num[i]! / den[i]! - m); } // the broad light on the skin alone
    const r = map(i => lg[i]! - m - (glow ? .5 * flat[i]! * glow[i]! : 0)), [a, b] = shares(r, q.oval, [.04, .97], -3, 3) as [number, number], level = .36 + .38 * clamp((mid / white - .28) / .5), slope = clamp(.62 / (b - a || 1), .22, .75);
    for (let i = 0; i < N; i++) { const v = r[i]! * slope, room = v > 0 ? 1 - level : level, dx = (i % n - q.x) / q.h, dy = ((i / n | 0) - q.y) / q.h, k = 1 / ((dx * dx + dy * dy) ** 2 + .01); T[i]! += (level + room * Math.tanh(v / room)) * k; sit[i]! += level * k; sum[i]! += k; }
    if (glow && q === F[0]) {
      const [e1, e5, e9] = shares(L, q.eyes, [.05, .5, .95]) as [number, number, number], [g1, g9] = shares(glow, q.oval, [.05, .95], -3, 3) as [number, number], bg = shares(L, map(i => person[i]! < .15 && gone[i]! < .1 ? ring[i]! : 0), [.5])[0]!; let burnt = 0, all = 0, fine = 0, frame = 0;
      for (let i = n; i < N - n; i++) if (q.oval[i]! > .6) { all++; if (L[i]! > .965) burnt++; fine += Math.abs(4 * L[i]! - L[i - 1]! - L[i + 1]! - L[i - n]! - L[i + n]!); if ((c.extra?.[i] ?? 0) > .4) frame++; }
      all ||= 1; measure = { skin: mid, white: shares(L, ring, [.99])[0]!, uneven: g9 - g1, eyes: e5 / mid, range: (e9 - e1) / mid, behind: bg / mid, burnt: burnt / all, fine: fine / all / mid, glasses: frame / all, gap: 0, beard: 1 };
    }
  }
  for (let i = 0; i < N; i++) { T[i]! /= sum[i]!; sit[i]! /= sum[i]!; }
  for (const q of F) {
    // 3. shine on lips, or lips in a dark beard, would come out as a white mouth. Hold them down to the skin, or close to the beard. Teeth stay: the mouth is open, or they have far less red than the lips
    const level = sit[Math.round(clamp(q.y, 0, n - 1)) * n + Math.round(clamp(q.x, 0, n - 1))]!, hairy = shares(T, map(i => Math.max(0, q.round[i]! - q.lips[i]! * 1.5)), [.3])[0]!, most = hairy < level * .78 ? hairy + .04 : level;
    const red = (i: number) => (c.rgba[i * 4]! - c.rgba[i * 4 + 1]!) / (c.rgba[i * 4]! + c.rgba[i * 4 + 1]! + c.rgba[i * 4 + 2]! + 12), own = shares(map(red), q.lips, [.7], -.5, .5)[0]!, gap = Math.hypot(q.f[13]!.x - q.f[14]!.x, q.f[13]!.y - q.f[14]!.y) / q.h, mouth = area(q.f, MOUTH, q.h * .008, 1.1);
    if (measure && q === F[0]) { measure.gap = gap; measure.beard = shares(T, map(i => Math.max(0, q.round[i]! - q.lips[i]! * 1.5)), [.5])[0]! / level; }
    for (let i = 0; i < N; i++) if (q.lips[i]! > .01) { const over = T[i]! - most, tooth = mouth[i]! * Math.max(clamp(gap * 80 - 1), own > .04 ? clamp((.45 - red(i) / own) * 6) : 0); if (over > 0) T[i]! -= Math.min(1, q.lips[i]! * 1.6) * over * .85 * (1 - tooth); }
    // 4. a glasses frame becomes one calm line without glints; the eyes behind it are left alone
    if (c.extra) { const o = q.f[168]!, g = blur(map(i => Math.hypot((i % n - o.x) / (q.w * .62), ((i / n | 0) - o.y) / (q.h * .2)) < 1 ? clamp((c.extra![i]! - .25) * 2) : 0), .8); for (let i = 0; i < N; i++) if (g[i]! > .02) T[i]! += Math.min(1, g[i]! * 1.2) * (1 - eyes[i]! * .7) * (clamp(T[i]!, sit[i]! - .22, sit[i]! - .1) - T[i]!); }
  }
  // 5. the flat backdrop, moved a little when the head's edge has the same tone
  const soft = blur(map(i => Math.max(clamp((person[i]! - .2) / .6), clamp(face[i]! * 1.5) * (1 - gone[i]!))), n * .004), edge = blur(soft, n * .015), rim = shares(T, map(i => soft[i]! > .7 && edge[i]! < .93 && i < N * .6 ? 1 : 0), [.5])[0]!, back = Math.abs(rim - BACK) > .1 ? BACK : rim < BACK ? BACK + .13 : BACK - .13;
  const care = map(i => { const line = 4 * edge[i]! * (1 - edge[i]!); let w = 10 + 2 * soft[i]! + 6 * Math.max(c.hair?.[i] ?? 0, line); const lift = (to: number, m: number) => { if (m > .01 && to > w) w += (to - w) * Math.min(1, m * 1.15); };
    lift(28, face[i]!); for (const p of F) { lift(38, p.nose[i]!); lift(44, p.brows[i]!); lift(60, p.eyes[i]!); lift(60, p.lips[i]!); } return w * (1 - gone[i]! * .8); });
  return { portrait: pack(map(i => T[i]! * soft[i]! + back * (1 - soft[i]!)), care), measure };
}
