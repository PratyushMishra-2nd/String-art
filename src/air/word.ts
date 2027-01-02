// A word that is wound like a face. Any language the device can write.
import { oval, windowOf } from "./ask.ts";
import { edge, type Frame } from "./frame.ts";
import type { Found } from "./people.ts";
const S = 256;
export const LONGEST = 7;
/** Tall, heavy letters that fill the oval, because thread rounds off everything small. */
export function word(text: string, f: Frame): Found {
  const plain = /^[\x20-\x7e]*$/.test(text.trim()), t = text.trim().slice(0, LONGEST).toLocaleUpperCase(), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!, FONT = "700 200px 'Anek Latin', 'Nirmala UI', 'Noto Sans', system-ui, sans-serif"; c.width = 1800; c.height = 520; g.font = FONT; g.letterSpacing = plain ? "20px" : "4px"; g.fillStyle = g.strokeStyle = "#fff"; g.lineWidth = plain ? .1 : 7; g.lineJoin = "round"; g.textBaseline = "alphabetic"; g.fillText(t, 60, 320); g.strokeText(t, 60, 320);
  const d = g.getImageData(0, 0, c.width, c.height).data; let l = c.width, r = 0, a = c.height, b = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]! > 90) { l = Math.min(l, x); r = Math.max(r, x); a = Math.min(a, y); b = Math.max(b, y); }
  const out = document.createElement("canvas"), o = out.getContext("2d", { willReadFrequently: true })!; out.width = out.height = S; o.fillStyle = "#000"; o.fillRect(0, 0, S, S); let tight = 1; for (let k = 1.1; k < 2.1; k += .1) tight = Math.min(tight, edge(f.shape, k)); const W = oval(f)[0] / windowOf(f) * S * .7 * tight;
  if (r > l) { const w = r - l, h = b - a, H = Math.min(W * .7, h * W / w * 1.6), wide = Math.min(W, w * H / h * 1.1); o.imageSmoothingQuality = "high"; o.drawImage(c, l, a, w, h, (S - wide) / 2, (S - H) / 2, wide, H); }
  const px = o.getImageData(0, 0, S, S).data, mask = new Uint8Array(S * S); for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4]!; return { person: { grey: mask, care: mask, word: mask }, face: out, text: t };
}
