// Draws solid thread in linear light. Each line multiplies what is under it, so a line can be taken off again exactly by dividing.
export type Path = { nails: number; path: number[] };
export type Board = { ground: [number, number, number]; thread: number };
const TABLE = Uint8Array.from({ length: 4097 }, (_, i) => Math.round(255 * (i / 4096) ** (1 / 2.2)));

export class Winder {
  done = 0;
  private light: Float32Array; private image: ImageData; private pixels: Uint32Array; private at: [number, number][];
  constructor(private canvas: HTMLCanvasElement, private plan: Path, size: number, private width = size * 0.2 / 510) {
    canvas.width = canvas.height = size; this.light = new Float32Array(size * (size + 1)).fill(1);
    this.image = new ImageData(size, size); this.pixels = new Uint32Array(this.image.data.buffer);
    this.at = Array.from({ length: plan.nails }, (_, i) => { const a = 2 * Math.PI * i / plan.nails; return [size * (.5 + .478 * Math.sin(a)), size * (.5 - .478 * Math.cos(a))]; });
  }
  get lines() { return this.plan.path.length - 1; }
  /** Where the thread is now, as fractions of the board. */
  end(): [number, number] { const p = this.at[this.plan.path[this.done]!]!; return [p[0] / this.canvas.width, p[1] / this.canvas.width]; }
  private lay(i: number, on: boolean) {
    const S = this.canvas.width, L = this.light; let [x0, y0] = this.at[this.plan.path[i]!]!, [x1, y1] = this.at[this.plan.path[i + 1]!]!;
    const flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0); if (!flat) [x0, y0, x1, y1] = [y0, x0, y1, x1]; if (x0 > x1) [x0, y0, x1, y1] = [x1, y1, x0, y0];
    const k = (y1 - y0) / (x1 - x0), cover = this.width * Math.sqrt(1 + k * k), sx = flat ? 1 : S, sy = flat ? S : 1; let y = y0 - .5;
    for (let x = x0 | 0; x < x1; x++, y += k) { const q = y | 0, f = y - q, p = x * sx + q * sy, a = 1 - cover * (1 - f), b = 1 - cover * f;
      if (on) { L[p] = L[p]! * a; L[p + sy] = L[p + sy]! * b; } else { L[p] = L[p]! / a; L[p + sy] = L[p + sy]! / b; } }
  }
  /** Winds or unwinds until exactly `n` lines are on the board. */
  to(n: number) {
    n = Math.max(0, Math.min(this.lines, Math.round(n)));
    if (n === 0) this.light.fill(1); else { while (this.done < n) this.lay(this.done++, true); while (this.done > n) this.lay(--this.done, false); }
    this.done = n; this.show();
  }
  private show() {
    const S = this.canvas.width, L = this.light, P = this.pixels;
    for (let p = 0; p < P.length; p++) P[p] = (255 - TABLE[Math.min(4096, L[p]! * 4096) | 0]!) << 24 | 0x141210;
    const g = this.canvas.getContext("2d")!; g.putImageData(this.image, 0, 0);
    g.fillStyle = "#3a3633"; for (const [x, y] of this.at) { g.beginPath(); g.arc(x, y, S / 420, 0, 7); g.fill(); }
  }
}
