// The real board as numbers: where every line runs, how dark one thread is, and what is already wound.
// This is the one place that makes lines, and it keeps every line inside the picture. The solver relies on that.
import type { Ground, Nail } from "./contract.ts";
import type { Tables } from "./kernel.ts";
const S = 256, SHORTEST = .13 * S; // a line shorter than an eighth of the board only thickens the rim
export type Spot = [x: number, y: number];
/** Nails in picture pixels, held just inside the edge so that a line and its neighbour pixel always exist. */
export const spots = (nails: Nail[]): Spot[] => nails.map(n => n.map(v => { if (!Number.isFinite(v)) throw new Error("a nail has no place"); return Math.min(S - 1.02, Math.max(.01, v * S - .5)); }) as Spot);

/** Where one line runs, as the five numbers the solver reads. False when it is too short to cross a pixel. */
function run([x0, y0]: Spot, [x1, y1]: Spot, to: Int32Array, q: number) {
  const flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0); if (!flat) [x0, y0, x1, y1] = [y0, x0, y1, x1]; if (x0 > x1) [x0, y0, x1, y1] = [x1, y1, x0, y0];
  const a = Math.ceil(x0), n = Math.floor(x1) - a + 1; if (n < 1 || x1 === x0) return false;
  const k = (y1 - y0) / (x1 - x0); to[q] = a * S + (flat ? 0 : S * S); to[q + 1] = n; to[q + 2] = Math.floor((y0 + k * (a - x0)) * 65536); to[q + 3] = Math.trunc(k * 65536); to[q + 4] = Math.round(256 * Math.sqrt(1 + k * k));
  return true;
}
/** Every line long enough to use. `id` says which line joins two nails, or -1. Needed again only when the nails move. */
export function geometry(at: Spot[], lines: Int32Array) {
  const N = at.length, id = new Int32Array(N * N).fill(-1); let c = 0;
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (Math.hypot(at[i]![0] - at[j]![0], at[i]![1] - at[j]![1]) >= SHORTEST && run(at[i]!, at[j]!, lines, c * 5)) id[i * N + j] = id[j * N + i] = c++;
  return id;
}
/** How much of a pixel one thread covers, 1024 to a whole pixel. */
export const cover = (threadMm: number, boardMm: number) => { const c = Math.round(threadMm * S / boardMm * 1024); if (!(c >= 1)) throw new Error("the thread or board size is wrong"); return Math.min(c, 4096); };
/** How light a spot looks, 0 to 4080, for each amount of thread on it. Black thread on a light board, or light thread on a dark one, as bright as the cream and the board in src/thread.ts. */
export function shade(look: Int32Array, ground: Ground) { for (let d = 0; d < 8192; d++) { const gone = Math.exp(-d / 1024); look[d] = Math.round(4080 * (ground === "dark" ? .011 + .812 * (1 - gone) : .02 + .98 * gone) ** (1 / 2.2)); } }
/** The same for two colours, where the solver keeps light itself, 0 to 65535. */
export function plainLight(look: Int32Array) { for (let l = 0; l < 8192; l++) look[l] = Math.round(4080 * (l / 8191) ** (1 / 2.2)); }

/** Puts back thread that is already on the board, in order. Any pair of nails is allowed here, however short or repeated. With `ink`, light is changed instead of darkness. */
export function lay(t: Tables, at: Spot[], path: number[], a: number, ink?: readonly [number, number]) {
  const g = new Int32Array(5);
  for (let i = 1; i < path.length; i++) {
    if (!run(at[path[i - 1]!]!, at[path[i]!]!, g, 0)) continue;
    const flat = g[0]! < S * S, all = a * g[4]! >> 8; let line = (g[0]! >> 8) & 255, pos = g[2]!;
    for (let n = g[1]!; n > 0; n--, line++, pos += g[3]!) { const k = pos >> 16, u = all * ((pos >> 10) & 63) >> 6;
      for (let j = 0; j < 2; j++) { const p = flat ? (k + j) << 8 | line : line << 8 | (k + j), part = j ? u : all - u;
        if (ink) { const m = Math.min(1024, part); t.eye[p] = t.eye[p]! + ((ink[0] - t.eye[p]!) * m >> 10); t.blue[p] = t.blue[p]! + ((ink[1] - t.blue[p]!) * m >> 10); } else t.dark[p] = Math.min(32767, t.dark[p]! + part); } }
  }
}
