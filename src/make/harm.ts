// Does it show? Draws a build small and blurred, as the eye has it from across a room, and compares two of them.
import type { Ground, Nail, Portrait } from "../engine/contract.ts";
import { ask } from "../engine/tone.ts";
import type { Line } from "./lines.ts";

const S = 160, OUT = 64;
/** The light a board gives back, 0 to 255 as the eye sees it, on a small picture blurred to about 2% of the board. */
export function glance(nails: Nail[], lines: Line[], threadPerBoard: number, size = OUT, blur = 1.1): Uint8Array {
  const L = new Float32Array(S * (S + 2)).fill(1), w = S * threadPerBoard;
  for (const l of lines) {
    let [x0, y0] = nails[l.from]!, [x1, y1] = nails[l.to]!; x0 *= S; y0 *= S; x1 *= S; y1 *= S;
    const flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0); if (!flat) [x0, y0, x1, y1] = [y0, x0, y1, x1]; if (x0 > x1) [x0, y0, x1, y1] = [x1, y1, x0, y0]; if (x1 - x0 < 1) continue;
    const k = (y1 - y0) / (x1 - x0), c = w * Math.sqrt(1 + k * k), sx = flat ? 1 : S, sy = flat ? S : 1; let y = y0 - .5;
    for (let x = x0 | 0; x < x1; x++, y += k) { const q = y | 0, f = y - q, p = x * sx + q * sy; L[p]! *= 1 - c * (1 - f); L[p + sy]! *= 1 - c * f; }
  }
  const step = S / size, small = new Float32Array(size * size), r = Math.ceil(blur * 2.5), kernel = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * blur * blur))), sum = kernel.reduce((a, b) => a + b);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let t = 0, n = 0; for (let j = Math.floor(y * step); j < (y + 1) * step; j++) for (let i = Math.floor(x * step); i < (x + 1) * step; i++) { t += L[j * S + i]!; n++; } small[y * size + x] = t / n; }
  const at = (v: number) => Math.max(0, Math.min(size - 1, v));
  const pass = (a: Float32Array, dx: number, dy: number) => { const o = new Float32Array(a.length); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let t = 0; for (let i = -r; i <= r; i++) t += kernel[i + r]! * a[at(y + i * dy) * size + at(x + i * dx)]!; o[y * size + x] = t / sum; } return o; };
  return Uint8Array.from(pass(pass(small, 1, 0), 0, 1), v => Math.round(255 * Math.min(1, v) ** (1 / 2.2)));
}
/** How far apart two glances are, in steps of 255: over the whole ring, and in the worst spot. */
export function apart(a: Uint8Array, b: Uint8Array) {
  const n = Math.sqrt(a.length); let sum = 0, count = 0, worst = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (Math.hypot(x + .5 - n / 2, y + .5 - n / 2) > n * .45) continue; const d = Math.abs(a[y * n + x]! - b[y * n + x]!); sum += d * d; count++; worst = Math.max(worst, d); }
  return { all: Math.sqrt(sum / count), worst };
}

/**
 * A stand-in for the photo when only the printed codes are left. The engine reshapes a photo's tones before it draws,
 * so this looks for the photo that would be reshaped into the drawing we have.
 */
export function portraitOf(nails: Nail[], lines: Line[], threadPerBoard: number, kind: Ground | "two"): Portrait {
  const n = 256, small = glance(nails, lines, threadPerBoard, 128, 1), want = new Float32Array(n * n), grey = new Uint8Array(n * n), care = new Uint8Array(n * n), got = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = small[(y >> 1) * 128 + (x >> 1)]! / 255, d = Math.hypot(x - n / 2, y - n / 2) / n, i = y * n + x; want[i] = 255 * (kind === "dark" ? Math.max(0, 1 - v ** 2.2) ** (1 / 2.2) : v); care[i] = d < .3 ? 34 : d < .47 ? 22 : 6; }
  const now = want.slice(); for (let k = 0; k < 12; k++) { for (let i = 0; i < grey.length; i++) grey[i] = Math.max(0, Math.min(255, now[i]!)); ask({ grey, care }, kind, 1, got); for (let i = 0; i < grey.length; i++) now[i] = Math.max(-40, Math.min(295, now[i]! + .7 * (want[i]! - got[i]!))); }
  return { grey, care };
}
/** Whether anyone would see it from across a room. One wrong nail comes to about 2 at its worst spot; 150 lines wound 7 nails off come to 12. */
export const shows = (d: { all: number; worst: number }) => d.worst >= 12 || d.all >= 3;
