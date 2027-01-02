// Things to send: one picture with every face, and an upright film of the walk round the ball. Both are drawn by the room itself, from the real thread.
import type { Drawing, Pose } from "./draw.ts";
import { spotsOf, spotTurn, type Frame } from "./frame.ts";
/** Where you stand, and how dark it is. The page turns it into a view. */
export type Stand = { turn: number; away: number; high: number; night: number; torch: number; wound: number };
export type Scene = { drawing: Drawing; frame: Frame; people: number; /** Places that hold a word. */ written?: number; words: string; view: (s: Stand, tall: number) => Pose };
const DEG = Math.PI / 180, PAINT = "#6b1c12", FLOUR = "#fff8f0", ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); }, mix = (a: number, b: number, k: number) => a + (b - a) * k, FONT = "'Anek Latin', sans-serif";
const at = (f: Frame, turn: number): Stand => ({ turn, away: f.away, high: 0, night: 0, torch: 0, wound: 1 });
const painted = async () => { await document.fonts.load(`640 78px ${FONT}`); };
/** Words on the wall, as big as they can be in `lines` rows. */
function paint(g: CanvasRenderingContext2D, text: string, x: number, y: number, wide: number, px: number, colour: string, lines: number, middle = false) {
  const fold = (most: number) => text.split("\n").flatMap(part => { const o: string[] = []; for (const w of part.split(/\s+/)) { const l = o.at(-1); if (l !== undefined && g.measureText(`${l} ${w}`).width <= most) o[o.length - 1] = `${l} ${w}`; else o.push(w); } return o; });
  g.fillStyle = colour; g.textAlign = middle ? "center" : "left"; let rows: string[] = []; for (; px > 20; px -= 3) { g.font = `640 ${px}px ${FONT}`; rows = fold(wide); if (rows.length <= lines && rows.every(r => g.measureText(r).width <= wide)) break; } for (let k = wide * .95; k > wide * .3; k *= .95) { const r = fold(k); if (r.length > rows.length || r.some(q => g.measureText(q).width > k)) break; rows = r; } // rows of about the same length rows.forEach((r, i) => g.fillText(r, x, y + (i + .8) * px * 1.04));
}
/** The tangle, then the same ball from every spot. */
export async function picture(s: Scene): Promise<Blob> {
  await painted(); const spots = spotsOf(s.frame), n = spots + 1, W = 2160, wide = n % 2, rows = Math.ceil(n / 2), T = 1080, c = document.createElement("canvas"); c.width = W; c.height = rows * T; const g = c.getContext("2d")!;
  for (let i = 0; i < n; i++) { const first = i === 0 && wide, w = first ? W : T, k = i + wide, turn = i ? spotTurn(s.frame, i - 1) : spotTurn(s.frame, 0) - 41 * DEG, v = s.view({ ...at(s.frame, turn), ...(i ? {} : { away: 2600, high: 60 }) }, T / w); s.drawing.size(w, T, 1); s.drawing.draw(i ? v : { ...v, lens: v.lens * (first ? 1 : 1.05) }); g.drawImage(s.drawing.canvas, first ? 0 : k % 2 * T, (k >> 1) * T); }
  if (wide) paint(g, s.words, 130, 360, 560, 92, PAINT, 5); else paint(g, s.words, 90, 70, 900, 72, PAINT, 2); return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("The picture could not be made.")), "image/jpeg", .93));
}
export const canFilm = () => typeof MediaRecorder !== "undefined" && "captureStream" in HTMLCanvasElement.prototype;
type Part = { until: number; words: string; stand: (t: number) => Stand };
/** The walk: a tangle, every face in turn, and at the end the lamp throws the last one on the wall. */
export function walk(f: Frame, people: number, words: string, written = 0): Part[] {
  const spots = Array.from({ length: spotsOf(f) }, (_, i) => spotTurn(f, i)), close = !!f.spots, from = spots[0]! - 41 * DEG, o: Part[] = [{ until: 2, words: "Just a tangle\nof thread.", stand: t => ({ ...at(f, from + 5 * DEG * t / 2), away: 2950, high: 60 }) }];
  spots.forEach((turn, i) => {
    const t0 = o.at(-1)!.until, a = i ? spots[i - 1]! : from + 5 * DEG, step = close && i > 0, long = step ? 3.6 : 3.3, out = i ? 2500 : 2950, title = written >> i & 1 ? i === 0 ? "Until you stand\nright here." : written === (1 << i) ? "And from the side,\na word." : "Another word.\nIn the same thread." : i >= people ? "And from the side,\na heart." : i === 0 ? "Until you stand\nright here." : f.eyes ? "The same eyes.\nLater." : "Someone else.\nIn the same thread.";
    o.push({ until: t0 + long * .86, words: "", stand: t => { const k = ease((t - t0) / long), far = (t - t0) / long; return { ...at(f, mix(a, turn, k)), away: step ? f.away : far < .35 ? mix(i ? f.away : out, out, ease(far / .35)) : mix(out, f.away, ease((far - .35) / .65)), high: i ? 0 : mix(60, 0, k) }; } });
    o.push({ until: t0 + long + 1.7, words: title, stand: o.at(-1)!.stand });
  });
  const t0 = o.at(-1)!.until, last = spots[people - 1]!, end = spots.at(-1)!; o.push({ until: t0 + 5.6, words, stand: t => ({ ...at(f, end), night: Math.min(1, (t - t0) / 1.9), torch: mix(last - 24 * DEG, last, ease((t - t0 - .7) / 2.3)) }) }); return o;
}
/** Records while it plays, so it takes as long as the film. */
export async function film(s: Scene, sharp: number, progress: (left: number) => void, stop: AbortSignal): Promise<Blob> {
  await painted(); const W = 1080, H = 1920, type = ["video/mp4;codecs=avc1.640028", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find(t => MediaRecorder.isTypeSupported(t)) ?? "", c = document.createElement("canvas"), parts = walk(s.frame, s.people, s.words, s.written), long = parts.at(-1)!.until; c.width = W; c.height = H; const g = c.getContext("2d")!;
  s.drawing.size(W, H, sharp); const show = (t: number) => { const i = Math.max(0, parts.findIndex(p => t < p.until)), p = t >= long ? parts.at(-1)! : parts[i]!, began = p === parts[0] ? -1 : parts[parts.indexOf(p) - 1]!.until; s.drawing.draw(s.view(p.stand(t), H / W)); g.drawImage(s.drawing.canvas, 0, 0, W, H); if (p.words) { g.globalAlpha = ease(Math.min((t - began) / .5, p === parts.at(-1) ? 1 : (p.until - t) / .3)); paint(g, p.words, W / 2, 210, 900, 104, p.stand(t).night > .5 ? FLOUR : PAINT, 3, true); g.globalAlpha = 1; } };
  show(0); const rec = new MediaRecorder(c.captureStream(30), { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 7e6 }), got: Blob[] = []; rec.ondataavailable = e => { if (e.data.size) got.push(e.data); };
  const ended = new Promise<void>((ok, no) => { rec.onstop = () => ok(); rec.onerror = () => no(new Error("This browser could not record the film.")); }); rec.start(500); const t0 = performance.now();
  await new Promise<void>((ok, no) => { const step = () => { try { const t = (performance.now() - t0) / 1000; if (t >= long || stop.aborted) return ok(); show(t); progress(Math.ceil(long - t)); requestAnimationFrame(step); } catch (e) { no(e); } }; requestAnimationFrame(step); });
  rec.stop(); await ended; if (stop.aborted) throw new DOMException("Stopped", "AbortError"); return new Blob(got, { type: rec.mimeType || type });
}
