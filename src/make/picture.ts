// The board as it should look now. The drawing itself is the opening screen's Winder; this gives it real nail positions and thread colours.
import type { Nail, Plan } from "../engine/contract.ts";
import { Winder } from "../thread.ts";
import { linesOf, type Line } from "./lines.ts";

const TINT = { black: "", white: "#f4efe6", blue: "#1d49c4", yellow: "#f0bf00" };
export class Picture {
  readonly lines: Line[]; done = -1; private threads: { ink: HTMLCanvasElement; winder: Winder; tint: string; before: Int32Array }[] = [];
  constructor(private canvas: HTMLCanvasElement, nails: Nail[], plan: Pick<Plan, "path" | "second">, threadPerBoard: number, dark: boolean, size: number) {
    canvas.width = canvas.height = size; this.lines = linesOf(plan);
    const add = (path: number[], tint: string, colour?: string) => {
      const ink = document.createElement("canvas"), winder = new Winder(ink, { nails: nails.length, path }, size, size * threadPerBoard), before = new Int32Array(this.lines.length + 1);
      (winder as unknown as { at: Nail[] }).at = nails.map(([x, y]) => [x * size, y * size]); // Winder spaces its nails evenly; a real board may not
      this.lines.forEach((l, i) => { before[i + 1] = before[i]! + +(!colour || l.colour === colour); }); this.threads.push({ ink, winder, tint, before }); };
    if (plan.second) { add(plan.path, TINT.blue, "blue"); add(plan.second.path, TINT.yellow, "yellow"); } else add(plan.path, dark ? TINT.white : TINT.black);
  }
  /** Shows exactly `n` lines on the board. */
  to(n: number) {
    n = Math.max(0, Math.min(this.lines.length, Math.round(n))); if (n === this.done) return; const g = this.canvas.getContext("2d")!, S = this.canvas.width; this.done = n; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, S, S);
    for (const t of this.threads) { t.winder.to(t.before[n]!); if (t.tint) { const k = t.ink.getContext("2d")!; k.globalCompositeOperation = "source-in"; k.fillStyle = t.tint; k.fillRect(0, 0, S, S); k.globalCompositeOperation = "source-over"; } g.drawImage(t.ink, 0, 0); g.globalCompositeOperation = "multiply"; }
  }
}
