// The round room from above: a red floor, one line of rice flour that loops round every place to stand, and you.
import { around, hoopTurn, nails, seen, spotsOf, spotTurn, type Frame, type V3 } from "./frame.ts";
import { ROOM } from "./light.ts";
const SVG = "http://www.w3.org/2000/svg", R = 100, mm = (v: number) => v / ROOM.wall * R, at = (turn: number, away: number) => [Math.sin(turn) * mm(away), Math.cos(turn) * mm(away)] as const;
const tag = (name: string, set: Record<string, string | number>) => { const e = document.createElementNS(SVG, name); for (const k in set) e.setAttribute(k, String(set[k])); return e; };
/** The thread as the eye at one magic spot sees it, drawn small. Each place counts how much thread crosses it; the most is black and the least is paper, so a face reads at the size of a coin. */
export function small(path: number[], f: Frame, spot: number, side: number) {
  const see = seen(around(spotTurn(f, spot), f.away)), k = side / 2 / (f.radius * .68), P = nails(f).map(n => { const [x, y] = see(n); return [side / 2 + x * k, side / 2 - y * k] as const; }), sum = new Float32Array(side * side);
  for (let i = 1; i < path.length; i++) {
    const a = P[path[i - 1]!]!, b = P[path[i]!]!, dx = b[0] - a[0], dy = b[1] - a[1], n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))) || 1, w = Math.hypot(dx, dy) / n;
    for (let s = 0; s <= n; s++) { const x = a[0] + dx * s / n - .5, y = a[1] + dy * s / n - .5, ix = Math.floor(x), iy = Math.floor(y); if (ix < 0 || iy < 0 || ix >= side - 1 || iy >= side - 1) continue; const u = x - ix, v = y - iy, q = iy * side + ix; sum[q]! += w * (1 - u) * (1 - v); sum[q + 1]! += w * u * (1 - v); sum[q + side]! += w * (1 - u) * v; sum[q + side + 1]! += w * u * v; }
  }
  const inside = [...sum].filter((_, q) => Math.hypot(q % side - side / 2, Math.floor(q / side) - side / 2) < side * .4).sort((a, b) => a - b), lo = inside[Math.floor(inside.length * .03)]!, hi = inside[Math.floor(inside.length * .93)]! || 1;
  const c = document.createElement("canvas"); c.width = c.height = side; const g = c.getContext("2d")!, out = g.createImageData(side, side); sum.forEach((v, q) => { const t = 1 - Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * .9; out.data.set([247 * t, 243 * t, 237 * t, 255], q * 4); }); g.putImageData(out, 0, 0); return c;
}
/** One line round the room that never breaks: along the circle where you stand, and once round every spot. */
function line(f: Frame) {
  const r = mm(f.away), spots = Array.from({ length: spotsOf(f) }, (_, i) => spotTurn(f, i)).sort((a, b) => a - b), near = Math.min(...spots.slice(1).map((s, i) => s - spots[i]!)), LOOP = Math.min(17, r * near * .42), d = 2 * Math.asin(LOOP / 2 / r), p = (t: number) => `${(Math.sin(t) * r).toFixed(1)} ${(Math.cos(t) * r).toFixed(1)}`; let o = `M${p(spots[0]! - d)}`;
  spots.forEach((s, i) => { o += `A${LOOP} ${LOOP} 0 1 1 ${p(s + d)}A${LOOP} ${LOOP} 0 0 1 ${p(s - d)}A${LOOP} ${LOOP} 0 1 1 ${p(s + d)}`; const n = spots[i + 1] ?? spots[0]! + 2 * Math.PI; if (n - s > 2 * d) o += `A${r} ${r} 0 ${n - s - 2 * d > Math.PI ? 1 : 0} 0 ${p(n - d)}`; else o += `L${p(n - d)}`; }); return o;
}
export class RoomMap {
  private svg = tag("svg", { viewBox: "-106 -106 212 212", "aria-hidden": "true" }); private you = tag("g", { class: "you" }); private places: HTMLButtonElement[] = [];
  constructor(readonly box: HTMLElement, private go: (spot: number) => void, private carry: (turn: number, done: boolean) => void) {
    this.you.append(tag("path", { d: "M0 0L-15 -34A37 37 0 0 1 15 -34Z", class: "view" }), tag("circle", { r: 6.5 })); let on = false;
    const turn = (e: PointerEvent) => { const b = box.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2); };
    this.svg.addEventListener("pointerdown", e => { on = true; this.svg.setPointerCapture(e.pointerId); this.carry(turn(e), false); }); this.svg.addEventListener("pointermove", e => { if (on) this.carry(turn(e), false); }); for (const k of ["pointerup", "pointercancel"] as const) this.svg.addEventListener(k, e => { if (on) { on = false; this.carry(turn(e), true); } }); box.append(this.svg);
  }
  /** Another sculpture: its hoops, its spots, and nobody found yet. */
  hang(f: Frame) {
    this.svg.replaceChildren(tag("circle", { r: R + 3, class: "floor" }), tag("path", { d: line(f), class: "line" })); const b = mm(f.radius) * 1.5; for (let i = 0; i < f.hoops; i++) { const t = hoopTurn(f, i), x = Math.sin(t) * b, y = Math.cos(t) * b; this.svg.append(tag("line", { x1: -x, y1: -y, x2: x, y2: y, class: "hoop" })); }
    this.svg.append(this.you); for (const p of this.places) p.remove(); const n = spotsOf(f);
    const t = Array.from({ length: n }, (_, i) => spotTurn(f, i)).sort((a, b) => a - b); this.box.classList.toggle("close", t.some((v, i) => i > 0 && v - t[i - 1]! < .6));
    this.places = Array.from({ length: n }, (_, i) => { const e = document.createElement("button"), [x, y] = at(spotTurn(f, i), f.away); e.type = "button"; e.className = "place"; e.style.left = `${50 + x / 2.12}%`; e.style.top = `${50 + y / 2.12}%`; e.setAttribute("aria-label", `Walk to place ${i + 1} of ${n}`); e.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><ellipse cx="6.4" cy="8" rx="2.5" ry="4"/><circle cx="6.9" cy="15" r="1.9"/><ellipse cx="13.6" cy="8" rx="2.5" ry="4"/><circle cx="13.1" cy="15" r="1.9"/></svg>`; e.onclick = () => this.go(i); this.box.append(e); return e; });
  }
  /** Someone was found here. */
  found(spot: number, path: number[], f: Frame) { const p = this.places[spot]; if (p && !p.querySelector("canvas")) { p.replaceChildren(small(path, f, spot, 112)); p.classList.add("found"); } }
  /** Where you are, or where the lamp is when it is dark. */
  stand(turn: number, away: number, dark: boolean) { const [x, y] = at(turn, away); this.you.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(-turn * 180 / Math.PI).toFixed(2)})`); this.you.classList.toggle("lamp", dark); }
  set busy(v: boolean) { this.box.inert = v; }
}
