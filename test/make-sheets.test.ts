import { describe, expect, test } from "bun:test";
import { boardMm, label, layNails, type Board } from "../src/make/board.ts";
import { across, layout, spots, steps, template } from "../src/make/sheets.ts";
import { linesOf } from "../src/make/lines.ts";
import opening from "../src/opening.json";

// Reads the PDF back from its own drawing commands: what is checked is what the printer gets.
const MM = 72 / 25.4;
function pages(pdf: Uint8Array) {
  const s = new TextDecoder("latin1").decode(pdf), sizes = [...s.matchAll(/MediaBox\[0 0 ([\d.]+) ([\d.]+)\]/g)].map(m => [+m[1]! / MM, +m[2]! / MM] as const);
  return [...s.matchAll(/stream\n([\s\S]*?)\nendstream/g)].map((m, i) => { const h = sizes[i]![1]; return { w: sizes[i]![0], h, lines: [...m[1]!.matchAll(/([\d.-]+) ([\d.-]+) m ([\d.-]+) ([\d.-]+) l S/g)].map(l => [+l[1]! / MM, h - +l[2]! / MM, +l[3]! / MM, h - +l[4]! / MM] as const),
    text: [...m[1]!.matchAll(/BT \/F(\d) ([\d.]+) Tf [\d.]+ g ([\d.-]+) ([\d.-]+) [\d.-]+ [\d.-]+ ([\d.-]+) ([\d.-]+) Tm \((.*?)\) Tj/g)].map(t => ({ bold: t[1] === "2", size: +t[2]!, x: +t[5]! / MM, y: h - +t[6]! / MM, s: t[7]! })) }; });
}
const sizes: [number, number][] = [[200, 120], [300, 200], [400, 240], [500, 240], [500, 237], [600, 300], [900, 360], [1200, 512]];

describe("the true-size template", () => {
  for (const paper of ["A4", "Letter"] as const) for (const [ringMm, count] of sizes) test(`${paper}, ${ringMm} mm, ${count} nails`, () => {
    const b: Board = { ringMm, count, gaps: [] }, nails = layNails(b), L = layout(b, nails, paper), at = spots(b, nails), all = pages(template(b, nails, paper, "Test")).slice(1); expect(all.length).toBe(L.tiles.length);
    const found = new Map<number, number>(), numbers = new Set<string>(); let worst = 0;
    all.forEach((p, k) => {
      const t = L.tiles[k]!; expect(p.w).toBeCloseTo(L.w, 2); expect(p.h).toBeCloseTo(L.h, 2);
      const ruler = p.lines.filter(l => Math.abs(Math.hypot(l[0] - l[2], l[1] - l[3]) - 100) < .01); expect(ruler.length).toBe(1);
      expect(p.text.some(x => x.s === t.name && x.size === 26)).toBe(true); for (const x of p.text) if (/^\d+$/.test(x.s)) { numbers.add(x.s); expect(x.bold).toBe(+x.s % 10 === 0 || +x.s === count); }
      for (const [x0, y0, x1, y1] of p.lines) { if (Math.abs(y0 - y1) > 1e-3 || Math.abs(x1 - x0) > 4.1 || Math.abs(x1 - x0) < 2.9) continue; const x = (x0 + x1) / 2 - 10 + t.x, y = y0 - 10 + t.y, r = Math.hypot(x, y); if (Math.abs(r - ringMm / 2) > 1) continue;
        if (x0 < 4 || x1 > p.w - 4 || y0 < 4 || y0 > p.h - 4) throw new Error("outside what a printer reaches"); let best = 9, who = -1; at.forEach(([a, c], i) => { const d = Math.hypot(a - x, c - y); if (d < best) { best = d; who = i; } }); worst = Math.max(worst, best); found.set(who, (found.get(who) ?? 0) + 1); }
    });
    expect(found.size).toBe(count); expect(numbers.size).toBe(count); expect(worst).toBeLessThan(.01);
  });
  test("50 cm on A4 is six pages, as the maker found", () => { const b: Board = { ringMm: 500, count: 240, gaps: [] }; expect(layout(b, layNails(b), "A4").tiles.length).toBe(6); expect(across(b, layNails(b)).map(a => [a.from, a.to, Math.round(a.mm)])).toEqual([[240, 120, 500], [60, 180, 500], [30, 150, 500], [90, 210, 500]]); });
});
describe("the step sheet", () => {
  test("holds every line, in order, in blocks of 50 with a box for each ten", () => {
    const b: Board = { ringMm: 500, count: 240, gaps: [] }, lines = linesOf({ path: opening.path }), pdf = pages(steps({ name: "Asha", board: b, lines, done: 0, paper: "A4", codes: [], dark: false, threadMm: .2, rev: 1 }));
    const read = pdf.flatMap(p => { const cols = [0, 1].map(c => p.text.filter(t => t.size === 11.5 && !t.bold && (t.x > p.w / 2) === !!c)); return cols.flatMap(c => c.sort((a, z) => Math.abs(a.y - z.y) > .5 ? a.y - z.y : a.x - z.x)).map(t => +t.s); });
    expect(read).toEqual(lines.map(l => label(l.to, 240))); expect(pdf.flatMap(p => p.text).filter(t => t.bold && /^\d+-\d+$/.test(t.s)).map(t => t.s)[1]).toBe("51-100"); expect(boardMm(b)).toBeCloseTo(523.01, 1);
  });
});
