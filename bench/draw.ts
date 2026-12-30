// Draws a plan as solid thread, in the order it is wound, and averages down to 600 px of plain light. Shares no code with the solver, so it can judge it.
import type { Nail, Plan } from "../src/engine/contract.ts";
export type Rgb = readonly [number, number, number];
const M = 2400, OUT = 600, K = M / OUT;
export function draw(nails: Nail[], strokes: { path: number[]; ink: Rgb }[], threadMm: number, boardMm: number, paper: Rgb = [1, 1, 1]) {
  const px = [0, 1, 2].map(c => new Float32Array(M * M).fill(paper[c]!)), wide = threadMm / boardMm * M;
  for (const { path, ink } of strokes) for (let i = 1; i < path.length; i++) {
    let [x0, y0] = nails[path[i - 1]!]!.map(v => v * M) as [number, number], [x1, y1] = nails[path[i]!]!.map(v => v * M) as [number, number]; const flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0); if (!flat) [x0, y0, x1, y1] = [y0, x0, y1, x1]; if (x0 > x1) [x0, y0, x1, y1] = [x1, y1, x0, y0];
    const k = (y1 - y0) / (x1 - x0 || 1), h = wide * Math.sqrt(1 + k * k) / 2;
    for (let x = Math.floor(x0); x < x1; x++) { const y = y0 + k * (x + .5 - x0); for (let q = Math.floor(y - h); q <= y + h; q++) { const z = Math.min(y + h, q + 1) - Math.max(y - h, q); if (z <= 0) continue; const p = flat ? q * M + x : x * M + q; for (let c = 0; c < 3; c++) px[c]![p] = px[c]![p]! * (1 - z) + ink[c]! * z; } }
  }
  const o = new Float32Array(OUT * OUT * 3); for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) for (let c = 0; c < 3; c++) o[((y / K | 0) * OUT + (x / K | 0)) * 3 + c]! += px[c]![y * M + x]! / (K * K); return o;
}
/** Two Faces as strokes, in winding order. */
export function strokes(plan: Plan, ink: Record<"blue" | "yellow", Rgb>) { const at = { blue: 0, yellow: 0 }, path = { blue: plan.path, yellow: plan.second!.path }; return plan.second!.runs.map(r => { const s = { path: path[r.colour].slice(at[r.colour], at[r.colour] + r.lines + 1), ink: ink[r.colour] }; at[r.colour] += r.lines; return s; }); }
