// Draws solid thread in linear light, line by line, as it would lie on the board.
import type { Ground, Nail, Plan } from "./engine/contract.ts";
export type Path = { nails: number; path: number[] };
export type Look = { ground?: Ground; second?: Plan["second"]; at?: Nail[] };
type Ink = [r: number, g: number, b: number];
/** Linear light, 0 to 1. The blue and yellow match what the solver plans for. */
const INKS = { black: [.012, .011, .01] as Ink, cream: [.86, .82, .74] as Ink, blue: [.03, .055, .65] as Ink, yellow: [.92, .7, .049] as Ink }, GROUNDS = { light: [.93, .915, .88] as Ink, dark: [.011, .011, .013] as Ink };
const TABLE = Uint8Array.from({ length: 4097 }, (_, i) => Math.round(255 * (i / 4096) ** (1 / 2.2))), byte = (v: number) => TABLE[v >= 1 ? 4096 : v <= 0 ? 0 : v * 4096 | 0]!;
/** A full circle of nails, the first at the top, going clockwise. The same places the engine is given. */
export const circle = (n: number): Nail[] => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n; return [.5 + .478 * Math.sin(a), .5 - .478 * Math.cos(a)]; });

export class Winder {
  done = 0; /** Shows only what blue light shows: the hidden person. */ secret = 0;
  private light: Float32Array; private image: ImageData; private pixels: Uint32Array; private at: Nail[]; private steps: { a: number; b: number; ink: Ink }[] | null = null;
  constructor(readonly canvas: HTMLCanvasElement, private plan: Path, size: number, private width = size * 0.2 / 510, private look?: Look) {
    canvas.width = canvas.height = size; this.image = new ImageData(size, size); this.pixels = new Uint32Array(this.image.data.buffer);
    this.at = (look?.at ?? circle(plan.nails)).map(([x, y]) => [x * size, y * size]);
    const s = look?.second; if (s) { const p = { blue: { path: plan.path, i: 0 }, yellow: { path: s.path, i: 0 } }; this.steps = s.runs.flatMap(r => Array.from({ length: r.lines }, () => { const t = p[r.colour], a = t.path[t.i++]!; return { a, b: t.path[t.i]!, ink: INKS[r.colour] }; })); }
    this.light = new Float32Array(size * (size + 1) * (s ? 3 : 1)); this.clear();
  }
  get lines() { return this.steps?.length ?? this.plan.path.length - 1; }
  /** Where the thread is now, as fractions of the board. */
  end(): [number, number] { const S = this.canvas.width, p = this.at[this.steps ? this.steps[Math.max(0, this.done - 1)]!.b : this.plan.path[this.done]!]!; return [p[0] / S, p[1] / S]; }
  private clear() { if (!this.steps) { this.light.fill(1); return; } const g = GROUNDS.light; for (let i = 0; i < this.light.length; i += 3) { this.light[i] = g[0]; this.light[i + 1] = g[1]; this.light[i + 2] = g[2]; } }
  private lay(i: number, on: boolean) {
    const S = this.canvas.width, L = this.light, two = this.steps?.[i]; let [x0, y0] = this.at[two ? two.a : this.plan.path[i]!]!, [x1, y1] = this.at[two ? two.b : this.plan.path[i + 1]!]!;
    const flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0); if (!flat) [x0, y0, x1, y1] = [y0, x0, y1, x1]; if (x0 > x1) [x0, y0, x1, y1] = [x1, y1, x0, y0]; if (x0 === x1) return;
    const k = (y1 - y0) / (x1 - x0), cover = Math.min(.98, this.width * Math.sqrt(1 + k * k)), sx = flat ? 1 : S, sy = flat ? S : 1; let y = y0 - .5;
    for (let x = x0 | 0; x < x1; x++, y += k) { const q = y | 0, f = y - q, p = x * sx + q * sy, a = 1 - cover * (1 - f), b = 1 - cover * f;
      if (two) for (let c = 0, u = p * 3, v = (p + sy) * 3; c < 3; c++, u++, v++) { const t = two.ink[c]!; L[u] = t + (L[u]! - t) * a; L[v] = t + (L[v]! - t) * b; }
      else if (on) { L[p] = L[p]! * a; L[p + sy] = L[p + sy]! * b; } else { L[p] = L[p]! / a; L[p + sy] = L[p + sy]! / b; } }
  }
  /** Winds or unwinds until exactly `n` lines are on the board. */
  to(n: number) {
    n = Math.max(0, Math.min(this.lines, Math.round(n)));
    if (n === 0 || (this.steps && n < this.done)) { this.clear(); this.done = 0; } // layers of colour cannot be lifted, so they are wound again
    while (this.done < n) this.lay(this.done++, true); while (this.done > n) this.lay(--this.done, false); this.show();
  }
  show() {
    const S = this.canvas.width, L = this.light, P = this.pixels, dark = this.look?.ground === "dark" && !this.steps;
    if (this.steps) { const s = this.secret; for (let p = 0, i = 0; p < P.length; p++, i += 3) { const r = L[i]!, g = L[i + 1]!, u = L[i + 2]!, b = u * 1.12; P[p] = 0xff000000 | byte(u + (b - u) * s) << 16 | byte(g + (b * .62 - g) * s) << 8 | byte(r + (b * .45 - r) * s); } }
    else if (!this.look) for (let p = 0; p < P.length; p++) P[p] = (255 - TABLE[Math.min(4096, L[p]! * 4096) | 0]!) << 24 | 0x141210; // ink only, for drawing over something else
    else { const t = dark ? INKS.cream : INKS.black, g = dark ? GROUNDS.dark : GROUNDS.light, map = new Uint32Array(1025); for (let i = 0; i < 1025; i++) { const l = i / 1024, m = (c: 0 | 1 | 2) => byte(t[c] + (g[c] - t[c]) * l); map[i] = 0xff000000 | m(2) << 16 | m(1) << 8 | m(0); } for (let p = 0; p < P.length; p++) { const l = L[p]!; P[p] = map[l >= 1 ? 1024 : l * 1024 | 0]!; } }
    const g = this.canvas.getContext("2d")!; g.putImageData(this.image, 0, 0); g.fillStyle = dark ? "#b9b2a6" : "#3a3633"; for (const [x, y] of this.at) { g.beginPath(); g.arc(x, y, Math.max(.6, S / 420), 0, 7); g.fill(); }
  }
}
