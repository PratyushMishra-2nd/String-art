// What gets printed: the true-size nail template, and the step sheet with the codes that bring a build back.
import { label, spacing, type Board } from "./board.ts";
import { blocks, type Line } from "./lines.ts";
import { PAPER, Pdf, plain, type Art } from "./pdf.ts";
import { square } from "./qr.ts";
import type { Nail } from "../engine/contract.ts";

const EDGE = 10, ROOM = 10.5, CUT = 5;
export type Tile = { name: string; col: number; row: number; x: number; y: number };
export type Layout = { w: number; h: number; tw: number; th: number; cols: number; rows: number; tiles: Tile[]; ruler: Map<string, { x: number; y: number; tall: boolean }> };

/** Where the paper goes. Positions are in mm from the middle of the ring; each tile prints a window of the full-size drawing. */
export function layout(b: Board, nails: Nail[], paper: "A4" | "Letter"): Layout {
  const [pw, ph] = PAPER[paper], R = b.ringMm / 2, full = 2 * (R + ROOM);
  const lay = (w: number, h: number): Layout => {
    const tw = w - 2 * EDGE, th = h - 2 * EDGE, cols = Math.ceil(full / tw), rows = Math.ceil(full / th), tiles: Tile[] = [], at = spots(b, nails);
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) { const x = (col - cols / 2) * tw, y = (row - rows / 2) * th; if (at.some(([a, c]) => a > x - 3 && a < x + tw + 3 && c > y - 3 && c < y + th + 3)) tiles.push({ name: `${"ABCDEFGHIJ"[col]}${row + 1}`, col, row, x, y }); }
    return { w, h, tw, th, cols, rows, tiles, ruler: new Map() };
  };
  const a = lay(pw, ph), c = lay(ph, pw), out = c.tiles.length < a.tiles.length ? c : a;
  // the ruler goes where it touches no nail or number: inside the ring or outside it
  for (const t of out.tiles) find: for (const tall of [false, true]) { const [w, h] = tall ? [24, 106] : [106, 24]; for (let y = t.y + 3; y + h < t.y + out.th - 3; y += 3) for (let x = t.x + 3; x + w < t.x + out.tw - 3; x += 3) { const far = Math.max(...[[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([p, q]) => Math.hypot(p!, q!))), near = Math.hypot(Math.max(x, 0, -x - w), Math.max(y, 0, -y - h)); if (far < R - 9 || near > R + ROOM + 1) { out.ruler.set(t.name, { x, y, tall }); break find; } } }
  return out;
}
/** Nail centres in mm from the middle of the ring. */
export const spots = (b: Board, nails: Nail[]): [number, number][] => nails.map(([x, y]) => { const k = b.ringMm / .956; return [(x - .5) * k, (y - .5) * k]; });
/** Straight distances to measure across the finished template. */
export function across(b: Board, nails: Nail[]) { const at = spots(b, nails), n = b.count, out: { from: number; to: number; mm: number }[] = []; for (const q of [0, .25, .125, .375]) { const i = Math.round(n * q), j = Math.round(n * (q + .5)) % n; out.push({ from: label(i, n), to: label(j, n), mm: Math.hypot(at[i]![0] - at[j]![0], at[i]![1] - at[j]![1]) }); } return out; }

function heading(p: Pdf, x: number, y: number, name: string, art: Art | undefined, size: number) { if (plain(name) || !art) p.text(x, y, plain(name) ? name : "", { size, bold: true }); else { const h = size * .5; p.art(x, y - h * .78, h * art.w / art.h, h, art); } }

export function template(b: Board, nails: Nail[], paper: "A4" | "Letter", name: string, art?: Art): Uint8Array<ArrayBuffer> {
  const L = layout(b, nails, paper), p = new Pdf(), R = b.ringMm / 2, at = spots(b, nails), n = b.count, M = 18, [W, H] = PAPER[paper];
  // cover: how the pages join, and what to check
  p.page(W, H); p.text(M, 27, `Nail template, ${+(b.ringMm / 10).toFixed(1)} cm ring, ${n} nails`, { size: 19, bold: true }); heading(p, M, 36, name, art, 12);
  const k = Math.min(100 / (L.cols * L.tw), 88 / (L.rows * L.th)), ox = W - M - L.cols * L.tw * k, oy = 46, cx = ox + L.cols * L.tw * k / 2, cy = oy + L.rows * L.th * k / 2;
  p.circle(cx, cy, R * k, { thick: .5 }); for (const t of L.tiles) { const x = cx + t.x * k, y = cy + t.y * k; p.box(x, y, L.tw * k, L.th * k, { grey: .5 }); p.text(x + L.tw * k / 2, y + L.th * k / 2 + 2, t.name, { size: 14, bold: true, align: "centre" }); }
  let y = 52; const left = ox - M - 8; p.text(M, y, `${L.tiles.length} pages after this one`, { size: 12, bold: true }); y += 7;
  y = p.words(M, y, left, "In the print window choose Actual size or 100%. Never choose Fit.", { size: 11 }) + 2; y = p.words(M, y, left, "Before you cut anything, lay a ruler on the printed one. It must measure 100 mm.", { size: 11 }) + 2;
  y = Math.max(y, oy + L.rows * L.th * k) + 13; p.text(M, y, "Join the pages", { size: 13, bold: true }); y += 7;
  for (const s of ["Cut along the line on the right and bottom edges, where a page has a neighbour.", "Lay the cut edge on the next page's line, so that the half diamonds become whole. Tape it.", "Measure straight across with a tape. These should be within 2 mm:"]) y = p.words(M, y, W - 2 * M, s, { size: 11 }) + 1.4;
  y += 2; for (const a of across(b, nails)) { p.box(M, y - 3.6, 4, 4); p.text(M + 8, y, `Nail ${a.from} to nail ${a.to}`, { size: 11 }); p.text(M + 62, y, `${a.mm.toFixed(0)} mm`, { size: 11, bold: true }); y += 6.6; }
  y += 6; p.text(M, y, "Nail the board", { size: 13, bold: true }); y += 7;
  for (const s of [`Tape the ring to the painted board, nail ${n} at the top. Hammer one pin through each cross and leave about 12 mm showing. The crosses are ${spacing(b).toFixed(1)} mm apart.`, "Every tenth number is bold. Count each group of ten as you finish it.", "When all the nails are in, cut round the dashed line and lift out the middle. The outer ring of paper stays on, so you can read the numbers while you wind. Tear it off at the end."]) y = p.words(M, y, W - 2 * M, s, { size: 11 }) + 2;
  for (const t of L.tiles) {
    p.page(L.w, L.h); const X = (v: number) => v - t.x + EDGE, Y = (v: number) => v - t.y + EDGE, has = (dc: number, dr: number) => L.tiles.some(o => o.col === t.col + dc && o.row === t.row + dr);
    p.clip(EDGE - 4, EDGE - 4, L.tw + 8, L.th + 8, () => {
      p.circle(X(0), Y(0), R, { thick: .12, grey: .72 }); p.circle(X(0), Y(0), R - CUT, { thick: .25, grey: .35, dash: 2.5 });
      at.forEach(([ax, ay], i) => {
        const px = X(ax), py = Y(ay), deg = Math.atan2(ax, -ay), ten = label(i, n) % 10 === 0 || i === 0, ux = Math.sin(deg), uy = -Math.cos(deg); if (px < EDGE - 4 || py < EDGE - 4 || px > EDGE + L.tw + 4 || py > EDGE + L.th + 4) return;
        const s = ten ? 2 : 1.5; p.line(px - s, py, px + s, py, { thick: ten ? .35 : .18 }); p.line(px, py - s, px, py + s, { thick: ten ? .35 : .18 });
        const size = ten ? 10 : 6.2, flip = ux < 0, r = 2.6, tx = px + ux * r, ty = py + uy * r, turn = deg - Math.PI / 2 + (flip ? Math.PI : 0), drop = size * .36 / MM2 / 2; // numbers read outwards, never upside down
        p.text(tx - Math.sin(turn) * drop, ty + Math.cos(turn) * drop, `${label(i, n)}`, { size, bold: ten, align: flip ? "right" : "left", turn });
      });
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (has(dx, dy)) for (const q of [.36, .64]) { const mx = dx ? EDGE + (dx > 0 ? L.tw : 0) : EDGE + L.tw * q, my = dy ? EDGE + (dy > 0 ? L.th : 0) : EDGE + L.th * q; p.shape([[mx - 3, my], [mx, my - 3], [mx + 3, my], [mx, my + 3]], .45); }
    });
    if (has(1, 0)) p.line(EDGE + L.tw, EDGE, EDGE + L.tw, EDGE + L.th, { thick: .15 }); if (has(-1, 0)) p.line(EDGE, EDGE, EDGE, EDGE + L.th, { thick: .15 }); if (has(0, 1)) p.line(EDGE, EDGE + L.th, EDGE + L.tw, EDGE + L.th, { thick: .15 }); if (has(0, -1)) p.line(EDGE, EDGE, EDGE + L.tw, EDGE, { thick: .15 });
    const r = L.ruler.get(t.name); if (r) {
      const rx = X(r.x) + 3, ry = Y(r.y); if (r.tall) { const x = rx + 14; p.line(x, ry + 3, x, ry + 103, { thick: .4 }); for (let i = 0; i <= 100; i += 5) p.line(x, ry + 3 + i, x + (i % 10 ? 2 : i % 50 ? 3 : 4.5), ry + 3 + i, { thick: .25 }); p.text(x - 9, ry + 18, t.name, { size: 26, bold: true, align: "centre" }); p.text(x - 3, ry + 53, "This line must measure 100 mm", { size: 9, align: "centre", turn: -Math.PI / 2 }); }
      else { const y0 = ry + 14; p.line(rx, y0, rx + 100, y0, { thick: .4 }); for (let i = 0; i <= 100; i += 5) p.line(rx + i, y0, rx + i, y0 + (i % 10 ? 2 : i % 50 ? 3 : 4.5), { thick: .25 }); p.text(rx, ry + 10.5, t.name, { size: 26, bold: true }); p.text(rx + 100, ry + 10.5, "This line must measure 100 mm", { size: 9, align: "right" }); }
    }
  }
  return p.bytes(`Nail template ${b.ringMm} mm ${n} nails`);
}
const MM2 = 72 / 25.4;

export type StepSheet = { name: string; art?: Art; board: Board; lines: Line[]; done: number; paper: "A4" | "Letter"; codes: { link: string; tail: string }[]; dark: boolean; threadMm: number; rev: number };
export function steps(s: StepSheet): Uint8Array<ArrayBuffer> {
  const p = new Pdf(), [W, H] = PAPER[s.paper], M = 13, n = s.board.count, all = blocks(s.lines), cols = 2, gap = 8, cw = (W - 2 * M - gap) / cols, top = 24, row = 6.3, bh = row * 5 + 9.5, two = s.lines.some(l => l.colour);
  let col = 0, y = top, page = 0; const foot = H - 12;
  const fresh = () => { p.page(W, H); page++; heading(p, M, 15, s.name || "String art", s.name ? s.art : undefined, 12); p.text(W - M, 15, `${n} nails, ${s.lines.length} lines, sheet ${page}`, { size: 9, align: "right" }); if (page === 1) { p.text(M, 20.5, `Read across. Each number is the next nail. Tick the box after each row of ten.${two ? " Two threads: change when the colour changes." : ""}`, { size: 9 }); } y = top + 4; col = 0; };
  fresh();
  for (const b of all) {
    const rows = Math.ceil(b.nails.length / 10), high = rows * row + 9.5; if (y + high > foot) { if (++col < cols) y = top + 4; else fresh(); }
    const x = M + col * (cw + gap), last = b.first + b.nails.length - 1; p.text(x, y + 3, `${b.first}-${last}`, { size: 10.5, bold: true }); const head = `${b.colour ? `${b.colour.toUpperCase()} thread, ` : ""}from nail ${label(b.start, n)}`; p.text(x + cw, y + 3, head, { size: 9, bold: !!b.colour, align: "right" }); p.line(x, y + 4.6, x + cw, y + 4.6, { thick: .25 });
    for (let r = 0; r < rows; r++) { const by = y + 9.2 + r * row, wound = b.first + Math.min(b.nails.length, (r + 1) * 10) - 1 <= s.done; p.box(x, by - 3.3, 3.6, 3.6); if (wound) { p.line(x + .7, by - 1.5, x + 1.5, by - .5, { thick: .5 }); p.line(x + 1.5, by - .5, x + 3, by - 2.8, { thick: .5 }); } b.nails.slice(r * 10, r * 10 + 10).forEach((v, i) => p.text(x + 5.5 + (i + 1) * (cw - 5.5) / 10, by, `${label(v, n)}`, { size: 11.5, align: "right" })); }
    y += high;
  }
  // codes
  const side = 80, perPage = 6; for (let i = 0; i < s.codes.length; i++) {
    const k = i % perPage; if (!k) { p.page(W, H); p.text(M, 17, "If your phone loses this build", { size: 16, bold: true }); p.words(M, 23.5, W - 2 * M, "Point the phone's camera at each square in turn and open the link. When all of them are in, the app asks for your last two nails and carries on from there. The codes hold the lines and the board, not the photo.", { size: 9.5 }); }
    const x = M + 4 + (k % 2) * (side + 16), y0 = 36 + Math.floor(k / 2) * (side + 5), m = square(s.codes[i]!.link, s.codes[i]!.tail), z = side - 4; p.art(x, y0, z, z, { w: m.length, h: m.length, dark: (a, b) => m[b]![a]! }); p.text(x + z + 2.5, y0 + 5, `${i + 1}`, { size: 16, bold: true }); p.text(x + z + 2.5, y0 + 9.5, `of ${s.codes.length}`, { size: 8 });
  }
  return p.bytes(`Step sheet ${plain(s.name) ? s.name : ""}`);
}
