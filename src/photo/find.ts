// Finds faces and cuts the person out, on the device. Every file comes from the app itself. Runs in a worker.
import { FaceLandmarker, ImageSegmenter } from "./models/vision.js";
import { SIZE } from "../engine/contract.ts";
import type { Parts, Pt } from "./shape.ts";
export type Files = { loader: string; wasm: string; marks: string; quick: string; parts: string };
/** Face points in photo pixels, and the box from hairline to chin, by its centre. */
export type Face = { points: Pt[]; x: number; y: number; w: number; h: number };
export type Square = { x: number; y: number; side: number };
const clamp = (v: number, l: number, h: number) => Math.max(l, Math.min(h, v)), far = (a: Face, b: Face) => Math.hypot(a.x - b.x, a.y - b.y);
export const canvas = (w: number, h: number) => { const c = new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); return [c, c.getContext("2d", { willReadFrequently: true })!] as const; };
export function shrink(b: ImageBitmap, max: number) { const k = Math.min(1, max / Math.max(b.width, b.height)), [c, x] = canvas(b.width * k, b.height * k); x.imageSmoothingQuality = "high"; x.drawImage(b, 0, 0, c.width, c.height); return { c, k }; }
/** A square from the photo, by its centre. Past the photo's edge the last row or column repeats, so the finder never meets a hard border; shape() fades those parts away. */
export function cut(p: OffscreenCanvas, cx: number, cy: number, side: number, out: number) {
  const [c, x] = canvas(out, out), k = out / side; x.imageSmoothingQuality = "high"; let src = p, f = 1; while (side / f > out * 2 && f < 16) { const [d, y] = canvas(src.width / 2, src.height / 2); y.imageSmoothingQuality = "high"; y.drawImage(src, 0, 0, d.width, d.height); src = d; f *= 2; } // one big step would alias
  const sw = src.width, sh = src.height, l = (side / 2 - cx) * k, t = (side / 2 - cy) * k, w = p.width * k, h = p.height * k; x.drawImage(src, l, t, w, h);
  if (t > 0) x.drawImage(src, 0, 0, sw, 1, l, 0, w, t + 1); if (t + h < out) x.drawImage(src, 0, sh - 1, sw, 1, l, t + h - 1, w, out - t - h + 1);
  if (l > 0) x.drawImage(c, Math.ceil(l), 0, 1, out, 0, 0, Math.ceil(l), out); if (l + w < out) x.drawImage(c, Math.floor(l + w) - 1, 0, 1, out, Math.floor(l + w) - 1, 0, out - l - w + 2, out); return c;
}
export async function openFinder(files: Files, delegate: "CPU" | "GPU" = "CPU") {
  // the library empties ModuleFactory after each model, but a module runs only once: load it here and keep it
  const { default: factory } = await import(files.loader); Object.defineProperty(self, "ModuleFactory", { get: () => factory, set() {}, configurable: true });
  const at = { wasmLoaderPath: "", wasmBinaryPath: files.wasm }, cutter = (modelAssetPath: string) => ImageSegmenter.createFromOptions(at, { baseOptions: { modelAssetPath, delegate }, runningMode: "IMAGE", outputConfidenceMasks: true, outputCategoryMask: false });
  const marksFor = (runningMode: "IMAGE" | "VIDEO", numFaces: number) => FaceLandmarker.createFromOptions(at, { baseOptions: { modelAssetPath: files.marks, delegate }, runningMode, numFaces, minFaceDetectionConfidence: .4, minFacePresenceConfidence: .4 });
  const marks = await marksFor("IMAGE", 6), quick = await cutter(files.quick); let film: Promise<FaceLandmarker> | null = null, parts: ImageSegmenter | null = null; const big = cutter(files.parts).then(p => { parts = p; }, () => {}); // 4 MB: starts loading now, used as soon as it is here
  const faces = (r: ReturnType<FaceLandmarker["detect"]>, w: number, h: number, l = 0, t = 0): Face[] => r.faceLandmarks.map(f => { const points = f.map(q => ({ x: l + q.x * w, y: t + q.y * h })), a = points[10]!, b = points[152]!, c = points[234]!, d = points[454]!; return { points, x: (a.x + b.x + c.x + d.x) / 4, y: (a.y + b.y) / 2, w: Math.hypot(c.x - d.x, c.y - d.y), h: Math.hypot(a.x - b.x, a.y - b.y) }; });
  const look = (p: OffscreenCanvas, x: number, y: number, side: number, out = 512) => faces(marks.detect(cut(p, x, y, side, out)), side, side, x - side / 2, y - side / 2);
  const read = (s: ImageSegmenter, c: OffscreenCanvas): Parts => { const r = s.segment(c), m = r.confidenceMasks!.map(q => q.getAsFloat32Array().slice()); r.close(); return m.length < 6 ? { person: m[m.length - 1]! } : { person: m[0]!.map(v => 1 - v), hair: m[1]!, skin: m[2]!.map((v, i) => v + m[3]![i]!), extra: m[5]! }; };
  return {
    /** Every face, biggest first. The finder misses small faces, so a photo with none or only tiny ones is searched again in overlapping windows. */
    all(p: OffscreenCanvas) {
      const W = p.width, H = p.height, L = Math.max(W, H), found = faces(marks.detect(p), W, H), sure = found.some(f => f.h > .06 * L);
      if (!sure) for (const k of [1.4, 2, 3.5]) { if (k > 3 && found.some(f => f.h > .06 * L)) break; const s = L / k, nx = Math.max(1, Math.ceil(W / s * 1.6)), ny = Math.max(1, Math.ceil(H / s * 1.6)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) found.push(...look(p, nx > 1 ? s / 2 + (W - s) * i / (nx - 1) : W / 2, ny > 1 ? s / 2 + (H - s) * j / (ny - 1) : H / 2, s, 640)); }
      const keep: Face[] = []; for (const f of found.sort((a, b) => b.h - a.h)) { if (keep.some(q => far(q, f) < .5 * q.h)) continue; const g = look(p, f.x, f.y, f.h * 2.2).sort((a, b) => far(a, f) - far(b, f))[0]; if (g && far(g, f) < .5 * f.h) keep.push(g); } return keep; // a closer look sharpens the points and drops false finds
    },
    async film(c: OffscreenCanvas, ms: number) { film ??= marksFor("VIDEO", 1); return faces((await film).detectForVideo(c, ms), c.width, c.height)[0] ?? null; },
    quick: (c: OffscreenCanvas) => read(quick, c),
    /** The careful cut-out, or the quick one if the big model is still loading after `wait` ms. */
    async parts(c: OffscreenCanvas, wait = 300) { if (!parts) await Promise.race([big, new Promise(r => setTimeout(r, wait))]); return read(parts ?? quick, c); },
    careful: () => parts !== null, whole: big, close() { marks.close(); quick.close(); parts?.close(); film?.then(f => f.close()); },
  };
}
export type Finder = Awaited<ReturnType<typeof openFinder>>;
/** Where to put the ring: as close as it can be while keeping the whole head, with hair, turban or scarf. */
export function square(f: Finder, p: OffscreenCanvas, b: Face): Square {
  const first = b.h * 2.6, m = f.quick(cut(p, b.x, b.y - b.h * .2, first, SIZE)).person, a = Math.round(SIZE * (.5 - b.w / first * .3)), e = Math.round(SIZE * (.5 + b.w / first * .3)), row = (y: number) => { let s = 0; for (let x = a; x < e; x++) s += m[y * SIZE + x]!; return s / (e - a); };
  let y = Math.round(SIZE * (.5 - b.h * .2 / first)); while (y > 0 && row(y) > .5) y--; const chin = b.y + b.h / 2, top = Math.min(b.y - b.h / 2, b.y - b.h * .2 + (y / SIZE - .5) * first), tall = Math.min(chin - top, b.h * 1.75), room = Math.min(p.width, p.height);
  let side = Math.max(b.h * 1.5, tall * 1.2, b.w * 1.75) * .92; if (side > room) side = Math.max(b.h * 1.3, b.w * 1.4, room); // a tight photo: come closer rather than invent pixels
  const cy = chin - tall / 2 + side * .015, into = (v: number, max: number) => side >= max ? max / 2 : clamp(v, side / 2, max - side / 2); return { x: clamp(into(b.x, p.width), b.x - side * .12, b.x + side * .12), y: clamp(into(cy, p.height), cy - side * .12, cy + side * .12), side };
}
/** No face: a pet, if the small model sees one (it was made for people, but finds animals too), else the biggest square in the middle. */
export function thing(f: Finder, p: OffscreenCanvas): Square {
  const W = p.width, H = p.height, L = Math.max(W, H), m = f.quick(cut(p, W / 2, H / 2, L, SIZE)).person, x0 = (L - W) / 2 / L * SIZE, y0 = (L - H) / 2 / L * SIZE, across = new Float32Array(SIZE), down = new Float32Array(SIZE); let all = 0;
  for (let y = Math.ceil(y0); y < SIZE - y0; y++) for (let x = Math.ceil(x0); x < SIZE - x0; x++) { const v = m[y * SIZE + x]!; if (v > .6) { across[x]! += v; down[y]! += v; all += v; } }
  if (all < SIZE * SIZE * .02) return { x: W / 2, y: H / 2, side: Math.min(W, H) };
  const ends = (a: Float32Array) => { let l = 0, r = SIZE - 1, s = 0; while ((s += a[l]!) < all * .01) l++; s = 0; while ((s += a[r]!) < all * .01) r--; return [l, r + 1] as const; }, [l, r] = ends(across), [t, b] = ends(down), k = L / SIZE;
  return { x: (l + r) / 2 * k - (L - W) / 2, y: (t + b) / 2 * k - (L - H) / 2, side: Math.min(L, Math.max(Math.max(r - l, b - t) * 1.06, Math.hypot(r - l, b - t) * .92) * k) };
}
