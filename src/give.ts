// The things someone can send: a picture, and an upright film of the thread winding itself.
import type { Winder } from "./thread.ts";
const FLOOR = "#7d2318", FLOUR = "#fff8f0", W = 1080, H = 1920;
function scene(g: CanvasRenderingContext2D, w: Winder, words: string, line: number) {
  g.fillStyle = FLOOR; g.fillRect(0, 0, W, H); g.fillStyle = "rgb(255 248 240 / .3)"; for (let y = 30, j = 0; y < H; y += 60, j++) for (let x = j % 2 ? 60 : 30; x < W; x += 60) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  const S = 980, x = (W - S) / 2, y = 300; g.save(); g.shadowColor = "rgb(50 8 3 / .5)"; g.shadowBlur = 50; g.shadowOffsetY = 22; g.beginPath(); g.arc(W / 2, y + S / 2, S / 2, 0, 7); g.fill(); g.restore();
  g.save(); g.beginPath(); g.arc(W / 2, y + S / 2, S / 2, 0, 7); g.clip(); g.drawImage(w.canvas, x, y, S, S); g.restore();
  const ax = W / 2 + S * .478 * Math.cos(Math.PI * .3), ay = y + S / 2 + S * .478 * Math.sin(Math.PI * .3); g.strokeStyle = FLOUR; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(ax, ay); g.bezierCurveTo(ax + 50, ay + 70, 1034, ay + 60, 1034, ay + 190); g.lineTo(1034, 1690); g.bezierCurveTo(1034, 1800, 900, 1806, 760, 1806); g.lineTo(170, 1806); g.bezierCurveTo(80, 1806, 46, 1790, 46, 1720); g.stroke();
  g.fillStyle = FLOOR; g.fillRect(80, 1376, W - 170, 380); g.fillStyle = FLOUR; g.textAlign = "center"; let px = 78, rows: string[] = []; for (; px > 34; px -= 4) { g.font = `640 ${px}px 'Anek Latin', sans-serif`; rows = fit(g, words, W - 200); if (rows.length * px * 1.12 <= 260) break; } const top = 1402 + px * .9, gap = px * 1.12; rows.forEach((r, i) => g.fillText(r, W / 2, top + i * gap)); g.font = "500 44px 'Anek Latin', sans-serif"; g.fillStyle = "#f3cfc4"; g.fillText(`${line.toLocaleString("en-IN")} lines${w.lines === line ? "" : ` of ${w.lines.toLocaleString("en-IN")}`}`, W / 2, top + rows.length * gap + 14);
}
function fit(g: CanvasRenderingContext2D, s: string, most: number) { const out: string[] = []; for (const word of s.split(/\s+/)) { const last = out.at(-1); if (last !== undefined && g.measureText(`${last} ${word}`).width <= most) out[out.length - 1] = `${last} ${word}`; else out.push(word); } return out; }
export async function picture(w: Winder, words: string): Promise<Blob> { await document.fonts.load("640 78px 'Anek Latin'"); const c = document.createElement("canvas"); c.width = W; c.height = H; scene(c.getContext("2d")!, w, words, w.lines); return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("The picture could not be made")), "image/png")); }
export const canFilm = () => typeof MediaRecorder !== "undefined" && "captureStream" in HTMLCanvasElement.prototype;
/** Records as it plays, so it takes as long as the film: about 11 seconds. `secret` ends it with the hidden person. */
export async function film(w: Winder, words: string, secret: string | null, progress: (part: number) => void, stop: AbortSignal): Promise<Blob> {
  await document.fonts.load("640 78px 'Anek Latin'"); const type = ["video/mp4;codecs=avc1.640028", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find(t => MediaRecorder.isTypeSupported(t)) ?? "";
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, wind = 6.5, long = secret ? 13.8 : 10.8; w.secret = 0; w.to(w.lines); scene(g, w, words, w.lines); // the finished portrait comes first, so the preview in a chat is never an empty board
  const rec = new MediaRecorder(c.captureStream(30), { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 9e6 }), parts: Blob[] = []; rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  const ended = new Promise<void>((ok, no) => { rec.onstop = () => ok(); rec.onerror = () => no(new Error("This browser could not record the film")); }); rec.start(500); const t0 = performance.now();
  await new Promise<void>(ok => { const step = () => {
    const t = (performance.now() - t0) / 1000; if (t >= long || stop.aborted) return ok(); const k = Math.min(1, Math.max(0, (t - 1.1) / wind)), n = t < .8 ? w.lines : Math.round(w.lines * (.4 * k + .6 * k * k * (3 - 2 * k)));
    if (w.done !== n) w.to(n); if (secret) { const s = Math.min(1, Math.max(0, (t - 9.2) / .9)) * Math.min(1, Math.max(0, (13.4 - t) / .5)); if (s !== w.secret) { w.secret = s; w.show(); } }
    scene(g, w, secret && w.secret > .5 ? secret : words, w.done); progress(t / long); requestAnimationFrame(step); }; requestAnimationFrame(step); });
  rec.stop(); await ended; w.secret = 0; w.to(w.lines); if (stop.aborted) throw new DOMException("Stopped", "AbortError"); return new Blob(parts, { type: rec.mimeType || type });
}
export const named = (b: Blob, name: string) => new File([b], `${name}.${b.type.includes("mp4") ? "mp4" : b.type.includes("webm") ? "webm" : "png"}`, { type: b.type.split(";")[0]! });
/** Whether this phone's own share sheet takes the file. It must be opened straight from a tap: phones refuse it once a film has been recording for ten seconds. */
export const canSend = (f: File) => matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: [f] });
export const send = (f: File) => navigator.share({ files: [f] }).then(() => true, e => { if ((e as Error).name === "AbortError") return false; throw new Error("This phone would not share it. Save it instead."); });
export function save(f: File) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
