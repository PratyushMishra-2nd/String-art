// The template: what to print, how it joins, and proof that the printer kept its true size.
import type { Make } from "../app.ts";
import { fileName, give, h, num, s as svg } from "../dom.ts";
import { plain, type Art } from "../pdf.ts";
import { codes } from "../recover.ts";
import { across, layout, steps, template } from "../sheets.ts";
import { choice, field, loop, p } from "../shell.ts";

/** A name in a script the PDF has no letters for is printed as a picture of itself. */
export function art(name: string): Art | undefined {
  if (!name || plain(name)) return; const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!, font = "600 72px 'Anek Latin', system-ui, sans-serif"; g.font = font; c.width = Math.min(1600, Math.ceil(g.measureText(name).width) + 8); c.height = 112; g.font = font; g.textBaseline = "alphabetic"; g.fillText(name, 4, 82); const d = g.getImageData(0, 0, c.width, c.height).data; return { w: c.width, h: c.height, dark: (x, y) => d[(y * c.width + x) * 4 + 3]! > 110 };
}
export function printSteps(m: Make) { const s = m.s; give(`${fileName(s.name)}-steps.pdf`, steps({ name: s.name, art: art(s.name), board: s.board, lines: m.lines.slice(0, s.finish), done: s.done, paper: s.paper, codes: codes(s, location.origin + location.pathname), dark: m.dark, threadMm: s.wish.threadMm, rev: s.rev }), "application/pdf"); s.printed = s.rev; void m.save(); }

export function paper(m: Make) {
  const s = m.s, L = layout(s.board, m.nails, s.paper), next = loop("My board is nailed", () => m.go("check")), k = 956 / s.board.ringMm;
  const tiles = L.tiles.map(t => svg("g", { class: "m-tile" }, svg("rect", { x: 500 + t.x * k, y: 500 + t.y * k, width: L.tw * k, height: L.th * k }), svg("text", { x: 500 + (t.x + L.tw / 2) * k, y: 500 + (t.y + L.th / 2) * k, "text-anchor": "middle", "dominant-baseline": "central" }, t.name)));
  const save = loop("Save the template", () => { give(`${fileName(s.name)}-template.pdf`, template(s.board, m.nails, s.paper, s.name, art(s.name)), "application/pdf"); said.textContent = "Saved. Print every page at Actual size, or 100%."; m.shell.settle(); }), said = h("p.m-said", { role: "status" });
  const size = field("The printed ruler measures", { unit: "mm", decimal: true, change: v => { const off = Math.abs(v - 100); told.textContent = !Number.isFinite(v) ? "" : off <= .6 ? "Right size. Go ahead and join the pages." : v > 80 && v < 125 ? `Your printer made it ${Math.abs(v - 100).toFixed(1).replace(".0", "")}% too ${v < 100 ? "small" : "big"}. Print it again with Actual size or 100% chosen, not Fit. A ring from these pages would be ${(s.board.ringMm * v / 1000).toFixed(1)} cm.` : "That doesn't look like the 100 mm ruler. Measure the long line on any page, in millimetres."; told.classList.toggle("no", off > .6); m.shell.settle(); } }), told = h("p.m-said", { role: "status" });
  m.show({ name: "template", title: "Print the nail template", go: [save, next], over: tiles, body: [
    p(`${L.tiles.length} pages join into one ring at its true size, with every nail marked and numbered. ${m.n} is at the top, like 12 on a clock.`, "m-lead"),
    choice("Paper", [["A4", "A4"], ["Letter", "US Letter"]], s.paper, v => { s.paper = v; void m.save(); paper(m); }), said, h("div.m-go", {}, save),
    h("h2", {}, "Before you cut or hammer"), size.el, told,
    h("ol.m-steps", {}, h("li", {}, "Join the pages so that the half diamonds become whole, and tape them."), h("li", {}, `Measure straight across: nail ${across(s.board, m.nails)[0]!.from} to nail ${across(s.board, m.nails)[0]!.to} must be ${num(Math.round(across(s.board, m.nails)[0]!.mm))} mm, and so must nail ${across(s.board, m.nails)[1]!.from} to nail ${across(s.board, m.nails)[1]!.to}.`), h("li", {}, "Tape the ring to the painted board. One pin through every cross, 12 mm showing. Count each ten as you go."), h("li", {}, "Cut round the dashed line and lift out the middle. The numbers stay on while you wind.")),
    h("div.m-go", {}, next)] });
}
