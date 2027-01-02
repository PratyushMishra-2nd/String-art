// Every thread that could be wound, as each eye would see it. This is the one place that makes lines for the sculpture,
// and it keeps every line inside the picture. The solver relies on that.
import { seen, type V3 } from "./frame.ts";
export const S = 256, MOST_NAILS = 1440, MOST_VIEWS = 8;
/** The line between nails i < j, when every pair has a number. */
export const pair = (i: number, j: number, M: number) => i * (2 * M - i - 1) / 2 + j - i - 1;
export const pairs = (M: number) => M * (M - 1) / 2;
const LOW = .01, HIGH = S - 1.02;
/** Three numbers for each pair and eye: start and steps, position, then slope and thickness. `free` is 1 for a pair that may be used: long enough, no nail within `hub` of the middle line, and `inside` the outline. */
export function lay(at: V3[], eyes: V3[], half: number, lines: Int32Array, free: Uint8Array, shortest: number, hub = 0, inside?: (a: V3, b: V3) => boolean) {
  const M = at.length, V = eyes.length, P = eyes.map(e => { const see = seen(e), o = new Float64Array(M * 3); at.forEach((p, i) => { const [x, y, s] = see(p); o[i * 3] = (x / half + 1) / 2 * S - .5; o[i * 3 + 1] = (1 - y / half) / 2 * S - .5; o[i * 3 + 2] = s; }); return o; });
  free.fill(0); const held = at.map(p => Math.hypot(p[0], p[2]) < hub); let c = 0;
  for (let i = 0; i < M; i++) for (let j = i + 1; j < M; j++, c++) {
    const a = at[i]!, b = at[j]!; if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) >= shortest && !held[i] && !held[j] && (!inside || inside(a, b))) free[i * M + j] = free[j * M + i] = 1;
    for (let v = 0; v < V; v++) {
      const p = P[v]!, q = (c * V + v) * 3; lines[q] = lines[q + 1] = lines[q + 2] = 0;
      const x0 = p[i * 3]!, y0 = p[i * 3 + 1]!, dx = p[j * 3]! - x0, dy = p[j * 3 + 1]! - y0; let t0 = 0, t1 = 1;
      // keep only the part inside the picture
      if (Math.abs(dx) > 1e-9) { const u = (LOW - x0) / dx, w = (HIGH - x0) / dx; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } else if (x0 < LOW || x0 > HIGH) continue;
      if (Math.abs(dy) > 1e-9) { const u = (LOW - y0) / dy, w = (HIGH - y0) / dy; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } else if (y0 < LOW || y0 > HIGH) continue;
      if (t1 <= t0) continue;
      const flat = Math.abs(dx) >= Math.abs(dy), d = flat ? dx : dy, e = flat ? dy : dx, m0 = flat ? x0 : y0, n0 = flat ? y0 : x0; let m = m0 + d * t0, n = m0 + d * t1; if (m > n) [m, n] = [n, m];
      const k = e / d, first = Math.ceil(m), steps = Math.floor(n) - first + 1; if (!(steps >= 1)) continue;
      const end = (w: number) => Math.min(HIGH, Math.max(LOW, n0 + k * (w - m0))), from = Math.floor(end(first) * 65536), slope = steps > 1 ? Math.trunc((end(first + steps - 1) * 65536 - from) / (steps - 1)) : 0;
      const size = p[i * 3 + 2]! + (p[j * 3 + 2]! - p[i * 3 + 2]!) * (t0 + t1) / 2; // a thread nearer the eye looks thicker
      lines[q] = first * S + (flat ? 0 : S * S) | steps << 17; lines[q + 1] = from; lines[q + 2] = slope << 11 | Math.min(2047, Math.round(256 * Math.sqrt(1 + k * k) * size));
    }
  }
}
/** How much of a pixel one thread covers in the middle of the ball, 1024 to a whole pixel. */
export const cover = (threadMm: number, half: number) => Math.max(1, Math.round(threadMm * S / (2 * half) * 1024));
