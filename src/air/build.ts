// From the sculpture on the screen to parts that can be cut, nailed and wound. All sums are here; guide.ts only shows them.
import { BESIDE, hoopTurn, hub, nails, spotsOf, spotTurn, WOOD, type Frame } from "./frame.ts";
/** Inner and outer edge of the wood, beside the nails, and the tab that goes into the joint, in millimetres. */
const IN = 5, OUT = 14, TAB = 22, HOLE = 1;
export type Nail = { /** The number in the plan. */ i: number; /** The number on the wood, 1 at the top. */ n: number; /** From the middle line, and up. */ out: number; up: number };
/** Half a hoop: one piece of wood. `turn` is where it stands round the ball. */
export type Piece = { letter: string; turn: number; nails: Nail[] };
export type Build = { frame: Frame; /** How much bigger than the plan. */ size: number; joint: number; pieces: Piece[]; label: (nail: number) => string };
/** Sizes to choose from: across the ball, from nail to nail, in centimetres. */
export const SIZES = [72, 90] as const;
/** Every hoop is cut in two, so the pieces can meet at a round plate at the top and bottom instead of passing through each other. Letters go round in the order you meet them. */
export function build(f: Frame, cm: number): Build {
  const size = cm * 10 / 2 / f.radius, joint = hub(f), at = nails(f), all: Piece[] = [];
  for (let h = 0; h < f.hoops; h++) for (const side of [1, -1]) { const t = hoopTurn(f, h) + (side < 0 ? Math.PI : 0), mine: Nail[] = []; for (let k = 0; k < f.each; k++) { const a = 2 * Math.PI * (k + h / f.hoops) / f.each, out = Math.sin(a) * side * f.radius; if (out >= joint) mine.push({ i: h * f.each + k, n: 0, out: out * size, up: at[h * f.each + k]![1] * size }); } mine.sort((a, b) => b.up - a.up).forEach((q, k) => { q.n = k + 1; }); all.push({ letter: "", turn: (t % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), nails: mine }); }
  all.sort((a, b) => a.turn - b.turn).forEach((p, k) => { p.letter = String.fromCharCode(65 + k); }); const names = new Map(all.flatMap(p => p.nails.map(q => [q.i, `${p.letter}${q.n}`] as const))); return { frame: f, size, joint, pieces: all, label: i => names.get(i) ?? "?" };
}
/** Where a nail of a piece ends up in the room, with the piece in its slot. The test compares this with the plan. */
export function placed(p: Piece, q: Nail): [number, number, number] { return [q.out * Math.sin(p.turn), q.up, q.out * Math.cos(p.turn)]; }
/** Thread in metres, with the turn round each nail and a tenth to spare. */
export function metres(b: Build, path: number[]) { const at = nails(b.frame); let s = 0; for (let i = 1; i < path.length; i++) { const p = at[path[i - 1]!]!, q = at[path[i]!]!; s += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * b.size + 5; } return s / 1000 * 1.1; }
/** From the middle of the ball to where your eyes should be, in centimetres. */
export const standAt = (b: Build) => Math.round(b.frame.away * b.size / 10);
const mm = (v: number) => +v.toFixed(2);
/** One half hoop, seen from the side the nails go in. The outside of the ball is on the left. */
export function pieceOutline(b: Build) {
  const R = b.frame.radius * b.size, a = R - IN, o = R + OUT, j = b.joint * b.size, ya = Math.sqrt(a * a - j * j), yo = Math.sqrt(o * o - j * j), yt = yo + WOOD, k = j + TAB, yk = Math.sqrt(o * o - k * k);
  return `M${mm(-j)} ${mm(-ya)}L${mm(-j)} ${mm(-yt)}L${mm(-k)} ${mm(-yt)}L${mm(-k)} ${mm(-yk)}A${mm(o)} ${mm(o)} 0 0 0 ${mm(-k)} ${mm(yk)}L${mm(-k)} ${mm(yt)}L${mm(-j)} ${mm(yt)}L${mm(-j)} ${mm(ya)}A${mm(a)} ${mm(a)} 0 0 1 ${mm(-j)} ${mm(-ya)}Z`;
}
/** The round plate all pieces slot into, seen from outside the ball. `below` is the one at the bottom. The slots stand a little beside the middle, so that the thread, not the wood, points at it. */
export function plate(b: Build, below: boolean) {
  const j = b.joint * b.size, r = j + TAB / 2, flip = below ? -1 : 1; return { radius: mm(j + TAB + 12), slots: b.pieces.map(p => { const e = [Math.sin(p.turn), Math.cos(p.turn)] as const, s = [Math.cos(p.turn), -Math.sin(p.turn)] as const, point = (u: number, v: number) => [mm(flip * (e[0] * u + s[0] * v)), mm(e[1] * u + s[1] * v)] as const, c = [[r - TAB / 2, -BESIDE - WOOD / 2], [r + TAB / 2, -BESIDE - WOOD / 2], [r + TAB / 2, -BESIDE + WOOD / 2], [r - TAB / 2, -BESIDE + WOOD / 2]].map(([u, v]) => point(u!, v!)); return { letter: p.letter, corners: c, name: point(r, BESIDE) }; }) };
}
/** How far apart two half hoops can lie on the sheet, one inside the other, with room for the cutter between them. */
function apart(b: Build) {
  const R = b.frame.radius * b.size, a = R - IN, o = R + OUT, j = b.joint * b.size, k = j + TAB, GAP = 7, inner = (x: number) => Math.sqrt(a * a - x * x), outer = (x: number) => Math.sqrt(o * o - x * x) + (x <= k ? WOOD : 0);
  for (let d = 40; ; d += 2) { let ok = true; for (let x = j; x + d < o && ok; x += 2) if (x + d <= a) ok = inner(x) - outer(x + d) >= GAP * o / Math.sqrt(o * o - (x + d) ** 2) || inner(x) <= 0; if (ok) return d; }
}
/** Every part at its real size, for a shop with a laser or a router. Red is cut, blue is only marked. The half hoops lie inside each other, and the plates in the hollow of the last one. */
export function cutting(b: Build): { svg: string; wide: number; high: number } {
  const R = b.frame.radius * b.size, o = R + OUT, EDGE = 12, step = apart(b), H = 2 * (o + WOOD + EDGE), cut = `fill="none" stroke="#f00" stroke-width=".1"`, mark = `fill="#00f" font-family="Arial, sans-serif" text-anchor="middle"`, k = (R + 8) / R, last = o + EDGE + step * (b.pieces.length - 1), out: string[] = [];
  b.pieces.forEach((p, i) => { out.push(`<g transform="translate(${mm(o + EDGE + step * i)} ${mm(H / 2)})"><path d="${pieceOutline(b)}" ${cut}/>`); for (const q of p.nails) { out.push(`<circle cx="${mm(-q.out)}" cy="${mm(-q.up)}" r="${HOLE / 2}" ${cut}/>`); if (q.n % 25 === 8) out.push(`<text x="${mm(-q.out * k)}" y="${mm(-q.up * k + 2)}" font-size="7" font-weight="bold" ${mark}>${p.letter}</text>`); if (q.n === 1 || q.n % 5 === 0) out.push(`<text x="${mm(-q.out * k)}" y="${mm(-q.up * k + 1.2)}" font-size="${q.n % 10 ? 2.6 : 3.6}" ${mark}>${q.n}</text>`); } out.push("</g>"); });
  for (const below of [false, true]) { const q = plate(b, below); out.push(`<g transform="translate(${mm(last - q.radius - 20)} ${mm(H / 2 + (below ? 1 : -1) * (q.radius + 6))})"><circle r="${q.radius}" ${cut}/><circle r="3" ${cut}/>${q.slots.map(s => `<path d="M${s.corners.map(c => c.join(" ")).join("L")}Z" ${cut}/><text x="${s.name[0]}" y="${mm(s.name[1] + 2)}" font-size="6" ${mark}>${s.letter}</text>`).join("")}<text y="11" font-size="5" ${mark}>${below ? "bottom" : "top"}</text></g>`); }
  const W = mm(last + EDGE); return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${mm(H)}mm" viewBox="0 0 ${W} ${mm(H)}">${out.join("")}</svg>`, wide: Math.ceil(W / 10), high: Math.ceil(H / 10) };
}
/** The whole winding, ten nails to a row, a hundred to a block. */
export function list(b: Build, path: number[]): string {
  const o = [`The winding list. ${path.length - 1} lines, one thread.`, "Tie the thread to the first nail. Then go to each next nail, once round it, and on.", "A letter is a piece of wood, the number is the nail, counted from the top.", ""]; for (let i = 0; i < path.length; i += 10) { if (i % 100 === 0) o.push("", `-- ${i} --`); o.push(path.slice(i, i + 10).map(n => b.label(n).padEnd(6)).join("")); } return o.join("\r\n");
}
/** Marks on the floor: each place to stand, across and towards you from the point under the ball, in centimetres. */
export const floor = (b: Build) => Array.from({ length: spotsOf(b.frame) }, (_, i) => { const t = spotTurn(b.frame, i), d = standAt(b); return { turn: t, x: Math.round(Math.sin(t) * d), y: Math.round(Math.cos(t) * d) }; });
