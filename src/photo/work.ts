// The whole photo step, inside the worker: faces and notes, a framed Portrait, and the camera.
import { SIZE, type Portrait } from "../engine/contract.ts";
import { canvas, cut, shrink, square, type Face, type Finder, type Square } from "./find.ts";
import { judge, say, suits } from "./notes.ts";
import { shape, type Measure, type Parts } from "./shape.ts";
export type Made = { portrait: Portrait; measure: Measure | null; square: Square };
export type Photo = { c: OffscreenCanvas; k: number; faces: Face[] | null; made: Map<number, Made> };
export const open = (b: ImageBitmap): Photo => ({ ...shrink(b, 1600), faces: null, made: new Map() });
const place = (s: Square) => (f: Face) => f.points.map(p => ({ x: (p.x - s.x) / s.side * SIZE + SIZE / 2, y: (p.y - s.y) / s.side * SIZE + SIZE / 2 }));
/** 1 inside the photo, fading out over the last few pixels before its edge. */
function inside(p: OffscreenCanvas, s: Square) {
  const k = SIZE / s.side, l = (s.side / 2 - s.x) * k, t = (s.side / 2 - s.y) * k, r = l + p.width * k, b = t + p.height * k; if (l < 1 && t < 1 && r > SIZE - 1 && b > SIZE - 1) return undefined;
  const f = (v: number) => { const q = Math.max(0, Math.min(1, v / (SIZE * .06))); return q * q * (3 - 2 * q); }, o = new Float32Array(SIZE * SIZE); for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) o[y * SIZE + x] = (l > 1 ? f(x - l) : 1) * (r < SIZE - 1 ? f(r - x) : 1) * (t > 1 ? f(y - t) : 1) * (b < SIZE - 1 ? f(b - y) : 1); return o;
}
const pixels = (c: OffscreenCanvas) => c.getContext("2d")!.getImageData(0, 0, SIZE, SIZE).data;
export async function portrait(f: Finder, p: Photo, who: number | null, crop: { x: number; y: number; size: number } | null): Promise<Made> {
  const all = p.faces ??= f.all(p.c), b = who === null ? null : all[who] ?? null, k = p.k, key = b ? who! : -1, had = crop ? undefined : p.made.get(key); if (had) return had;
  const s = crop ? { x: (crop.x + crop.size / 2) * k, y: (crop.y + crop.size / 2) * k, side: crop.size * k } : b ? square(f, p.c, b) : { x: p.c.width / 2, y: p.c.height / 2, side: Math.min(p.c.width, p.c.height) };
  const c = cut(p.c, s.x, s.y, s.side, SIZE), m: Parts = b ? await f.parts(c) : { person: new Float32Array(SIZE * SIZE) }, put = place(s), r = { ...shape({ ...m, rgba: pixels(c), faces: b ? [put(b)] : [], others: b ? all.filter(q => q !== b).map(put) : [], inside: inside(p.c, s) }), square: s };
  if (!crop && (!b || f.careful())) p.made.set(key, r); return r;
}
export async function read(f: Finder, p: Photo) {
  const all = p.faces ??= f.all(p.c), b = all[0], notes: string[] = []; if (!b) return { faces: all, notes: [say.none as string], measure: null, board: "light" as const };
  const near = all.filter(q => q.h > b.h * .45).length; if (near > 1) notes.push(near === 2 ? say.two : say.many); if (b.h < 90) notes.push(say.small);
  const d = (i: number) => Math.hypot(b.points[1]!.x - b.points[i]!.x, b.points[1]!.y - b.points[i]!.y), l = d(234), r = d(454); if (Math.min(l, r) / Math.max(l, r) < .3) notes.push(say.turned);
  if (b.x - b.w * .45 < 0 || b.x + b.w * .45 > p.c.width || b.y - b.h * .56 < 0 || b.y + b.h * .5 > p.c.height) notes.push(say.cut);
  const { measure } = await portrait(f, p, 0, null); if (measure) notes.push(...judge(measure).filter(q => q !== say.blurry || b.h >= 90)); return { faces: all, notes, measure, board: measure ? suits(measure) : "light" as const };
}
/** One camera frame. The ring follows the face smoothly instead of jumping. */
export function camera(f: Finder) {
  let s: Square | null = null, lost = 0;
  return async (b: ImageBitmap, ms: number): Promise<Portrait | null> => {
    const [c, x] = canvas(b.width, b.height); x.drawImage(b, 0, 0); b.close(); const q = await f.film(c, ms); if (!q) { if (++lost > 8) s = null; return null; } lost = 0;
    const side = Math.max(q.h * 1.75, q.w * 1.9), want = { x: q.x, y: q.y - q.h * .1, side }, a = s && Math.hypot(s.x - want.x, s.y - want.y) < side * .5 ? .35 : 1, o = s ?? want; s = { x: o.x + (want.x - o.x) * a, y: o.y + (want.y - o.y) * a, side: o.side + (want.side - o.side) * a };
    const d = cut(c, s.x, s.y, s.side, SIZE); return shape({ ...f.quick(d), rgba: pixels(d), faces: [place(s)(q)], inside: inside(c, s) }, true).portrait;
  };
}
