// From the sculpture on the screen to parts that can be cut, nailed and wound. All sums are here; guide.ts only shows them.
import { BESIDE, hoopTurn, hub, nails, rim, spotsOf, spotTurn, WOOD, type Frame } from "./frame.ts";
/** Inner and outer edge of the wood, beside the nails, and the tab that goes into the joint, in millimetres. */
const IN = 5, OUT = 14, TAB = 22, HOLE = 1;
export type Nail = { /** The number in the plan. */ i: number; /** The number on the wood, 1 at the top. */ n: number; /** How far down the piece, 0 at the top and .5 at the bottom. */ t: number; /** From the middle line, and up. */ out: number; up: number };
/** Half a hoop: one piece of wood. `turn` is where it stands round the ball. */
export type Piece = { letter: string; turn: number; nails: Nail[] };
export type Build = { frame: Frame; /** How much bigger than the plan. */ size: number; joint: number; pieces: Piece[]; label: (nail: number) => string };
/** Sizes to choose from: across the ball, from nail to nail, in centimetres. */
export const SIZES = [72, 90] as const;
/** Every hoop is cut in two, so the pieces can meet at a round plate at the top and bottom instead of passing through each other. Letters go round in the order you meet them. */
export function build(f: Frame, cm: number): Build {
  const size = cm * 10 / 2 / f.radius, joint = hub(f), all: Piece[] = [];
  for (let h = 0; h < f.hoops; h++) for (const side of [1, -1]) { const t = hoopTurn(f, h) + (side < 0 ? Math.PI : 0), mine: Nail[] = []; for (let k = 0; k < f.each; k++) { const a = (k + h / f.hoops) / f.each, t = side < 0 ? 1 - a : a, [out, up] = rim(f, t); if (t < .5 && out >= joint) mine.push({ i: h * f.each + k, n: 0, t, out: out * size, up: up * size }); } mine.sort((a, b) => a.t - b.t).forEach((q, k) => { q.n = k + 1; }); all.push({ letter: "", turn: (t % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), nails: mine }); }
  all.sort((a, b) => a.turn - b.turn).forEach((p, k) => { p.letter = String.fromCharCode(65 + k); }); const names = new Map(all.flatMap(p => p.nails.map(q => [q.i, `${p.letter}${q.n}`] as const))); return { frame: f, size, joint, pieces: all, label: i => names.get(i) ?? "?" };
}
/** Where a nail of a piece ends up in the room, with the piece in its slot. The test compares this with the plan. */
export function placed(p: Piece, q: Nail): [number, number, number] { return [q.out * Math.sin(p.turn), q.up, q.out * Math.cos(p.turn)]; }
/** Thread in metres, with the turn round each nail and a tenth to spare. */
export function metres(b: Build, path: number[]) { const at = nails(b.frame); let s = 0; for (let i = 1; i < path.length; i++) { const p = at[path[i - 1]!]!, q = at[path[i]!]!; s += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * b.size + 5; } return s / 1000 * 1.1; }
/** From the middle of the ball to where your eyes should be, in centimetres. */
export const standAt = (b: Build) => Math.round(b.frame.away * b.size / 10);
const mm = (v: number) => +v.toFixed(2);
/** A point beside the line of nails on a piece, in real millimetres. */
const beside = (b: Build, t: number, beyond: number) => rim(b.frame, t, beyond / b.size).map(v => v * b.size) as [out: number, up: number];
/** The corners of one half hoop, from the middle line outwards and up. At both ends it has a tab that goes through the plate. Where the outline has a dent, the tab is long enough to lift the plate over the wood. */
export function corners(b: Build): [out: number, up: number][] {
  const j = b.joint * b.size, k = j + TAB, N = 360, side = (beyond: number) => Array.from({ length: N + 1 }, (_, i) => beside(b, i / N / 2, beyond)), i_ = side(-IN), o_ = side(OUT), near = (c: [number, number][], u: number, top: boolean) => { const l = top ? c : c.slice().reverse(); let i = 1; while (i < N && l[i]![0] < u) i++; const p = l[i - 1]!, q = l[i]!, t = (u - p[0]) / (q[0] - p[0] || 1); return p[1] + (q[1] - p[1]) * t; };
  const end = (top: boolean) => { const s = top ? 1 : -1, c = top ? o_ : o_.slice().reverse(); let y = -1e9; for (const [u, v] of c.slice(0, N >> 1)) if (u >= j && u <= k + 12) y = Math.max(y, s * v); return s * (y + WOOD); }, a = end(true), z = end(false), first = (c: [number, number][], u: number) => c.findIndex(q => q[0] > u), last = (c: [number, number][], u: number) => c.length - 1 - c.slice().reverse().findIndex(q => q[0] > u);
  return [[j, near(i_, j, true)], [j, a], [k, a], [k, near(o_, k, true)], ...o_.slice(first(o_, k), last(o_, k) + 1), [k, near(o_, k, false)], [k, z], [j, z], [j, near(i_, j, false)], ...i_.slice(first(i_, j), last(i_, j) + 1).reverse()];
}
/** One half hoop, seen from the side the nails go in. The outside of the ball is on the left. */
export const pieceOutline = (b: Build) => `M${corners(b).map(([u, v]) => `${mm(-u)} ${mm(-v)}`).join("L")}Z`;
/** The round plate all pieces slot into, seen from outside the ball. `below` is the one at the bottom. The slots stand a little beside the middle, so that the thread, not the wood, points at it. */
export function plate(b: Build, below: boolean) {
  const j = b.joint * b.size, r = j + TAB / 2, flip = below ? -1 : 1; return { radius: mm(j + TAB + 12), slots: b.pieces.map(p => { const e = [Math.sin(p.turn), Math.cos(p.turn)] as const, s = [Math.cos(p.turn), -Math.sin(p.turn)] as const, point = (u: number, v: number) => [mm(flip * (e[0] * u + s[0] * v)), mm(e[1] * u + s[1] * v)] as const, c = [[r - TAB / 2, -BESIDE - WOOD / 2], [r + TAB / 2, -BESIDE - WOOD / 2], [r + TAB / 2, -BESIDE + WOOD / 2], [r - TAB / 2, -BESIDE + WOOD / 2]].map(([u, v]) => point(u!, v!)); return { letter: p.letter, corners: c, name: point(r, BESIDE) }; }) };
}
/** How far apart two half hoops can lie on the sheet, one inside the other, with room for the cutter between them. */
export function apart(c: [number, number][]) {
  const GAP = 7, low = Math.min(...c.map(q => q[1])), high = Math.max(...c.map(q => q[1])), rows: [number, number][][] = []; for (let y = low - GAP; y <= high + GAP; y += 2) { const cut: [number, number][] = []; for (const h of [y - GAP, y, y + GAP]) { const x: number[] = []; c.forEach((p, i) => { const q = c[(i + 1) % c.length]!; if (p[1] <= h !== q[1] <= h) x.push(p[0] + (q[0] - p[0]) * (h - p[1]) / (q[1] - p[1])); }); x.sort((a, b) => a - b); for (let i = 0; i + 1 < x.length; i += 2) cut.push([x[i]!, x[i + 1]!]); } rows.push(cut); }
  for (let d = 30; ; d += 2) if (rows.every(r => r.every(([a, z]) => r.every(([p, q]) => z + GAP <= p + d || a >= q + d + GAP)))) return d;
}
/** Every part at its real size, for a shop with a laser or a router. Red is cut, blue is only marked. The half hoops lie inside each other, and the plates in the hollow of the last one. */
export function cutting(b: Build): { svg: string; wide: number; high: number } {
  const shape = corners(b), o = Math.max(...shape.map(q => q[0])), up = Math.max(...shape.map(q => q[1])), down = -Math.min(...shape.map(q => q[1])), EDGE = 12, step = apart(shape), H = up + down + 2 * EDGE, mid = up + EDGE, cut = `fill="none" stroke="#f00" stroke-width=".1"`, mark = `fill="#00f" font-family="Arial, sans-serif" text-anchor="middle"`, last = o + EDGE + step * (b.pieces.length - 1), out: string[] = [];
  b.pieces.forEach((p, i) => { out.push(`<g transform="translate(${mm(o + EDGE + step * i)} ${mm(mid)})"><path d="${pieceOutline(b)}" ${cut}/>`); for (const q of p.nails) { const [u, v] = beside(b, q.t, 8); out.push(`<circle cx="${mm(-q.out)}" cy="${mm(-q.up)}" r="${HOLE / 2}" ${cut}/>`); if (q.n % 25 === 8) out.push(`<text x="${mm(-u)}" y="${mm(2 - v)}" font-size="7" font-weight="bold" ${mark}>${p.letter}</text>`); if (q.n === 1 || q.n % 5 === 0) out.push(`<text x="${mm(-u)}" y="${mm(1.2 - v)}" font-size="${q.n % 10 ? 2.6 : 3.6}" ${mark}>${q.n}</text>`); } out.push("</g>"); });
  for (const below of [false, true]) { const q = plate(b, below); out.push(`<g transform="translate(${mm(last - q.radius - 20)} ${mm(H / 2 + (below ? 1 : -1) * (q.radius + 6))})"><circle r="${q.radius}" ${cut}/><circle r="3" ${cut}/>${q.slots.map(s => `<path d="M${s.corners.map(c => c.join(" ")).join("L")}Z" ${cut}/><text x="${s.name[0]}" y="${mm(s.name[1] + 2)}" font-size="6" ${mark}>${s.letter}</text>`).join("")}<text y="11" font-size="5" ${mark}>${below ? "bottom" : "top"}</text></g>`); }
  const W = mm(last + EDGE); return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${mm(H)}mm" viewBox="0 0 ${W} ${mm(H)}">${out.join("")}</svg>`, wide: Math.ceil(W / 10), high: Math.ceil(H / 10) };
}
/** The whole winding, ten nails to a row, a hundred to a block. */
export function list(b: Build, path: number[]): string {
  const o = [`The winding list. ${path.length - 1} lines, one thread.`, "Tie the thread to the first nail. Then go to each next nail, once round it, and on.", "A letter is a piece of wood, the number is the nail, counted from the top.", ""]; for (let i = 0; i < path.length; i += 10) { if (i % 100 === 0) o.push("", `-- ${i} --`); o.push(path.slice(i, i + 10).map(n => b.label(n).padEnd(6)).join("")); } return o.join("\r\n");
}
/** Marks on the floor: each place to stand, across and towards you from the point under the ball, in centimetres. */
export const floor = (b: Build) => Array.from({ length: spotsOf(b.frame) }, (_, i) => { const t = spotTurn(b.frame, i), d = standAt(b); return { turn: t, x: Math.round(Math.sin(t) * d), y: Math.round(Math.cos(t) * d) }; });
