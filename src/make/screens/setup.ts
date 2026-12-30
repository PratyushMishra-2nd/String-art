// Set up: the board, the thread, what it takes, and what to buy. The maker's defaults are already right; everything else is below the button.
import type { Make } from "../app.ts";
import { needs, secondsPerLine, shopping, SPARE, spacing } from "../board.ts";
import { h, num, span } from "../dom.ts";
import { choice, field, link, loop, p, type View } from "../shell.ts";

let tried = 0;
export function setup(m: Make, note = "", open = false) {
  const s = m.s, b = s.board, cm = +(b.ringMm / 10).toFixed(1), need = needs(m.nails, s.plan, s.wish.boardMm), all = Object.values(need).reduce((a, c) => a + (c ?? 0), 0), [lo, hi] = secondsPerLine(b.ringMm), n = s.finish, items = shopping(b, m.dark, need, s.wish.threadMm), low = items.reduce((a, i) => a + i.low, 0), high = items.reduce((a, i) => a + i.high, 0), fixed = s.done > 0;
  const said = h("p.m-said", { role: "status" }, note), next = loop("Get the nail template", () => m.go("template"));
  const change = async (c: { ringMm?: number; count?: number; threadMm?: number; lines?: number }) => {
    const board = { ...b, ringMm: c.ringMm ?? b.ringMm, count: c.count ?? b.count }, threadMm = c.threadMm ?? s.wish.threadMm; if (c.count) { board.gaps = []; delete board.marks; }
    const mine = ++tried; said.classList.remove("no"); said.textContent = "Planning the lines for that…"; const r = await m.plan({ board, threadMm, lines: c.lines ?? (c.count ? s.wish.lines : m.usualLines(board.ringMm, threadMm)) }); if (mine !== tried || !r) return; if ("why" in r) { said.textContent = r.why; said.classList.add("no"); m.shell.settle(); return; }
    m.accept(r.draft); setup(m, `Planned again for that: ${num(s.finish)} lines.`, true);
  };
  const type = (words: string, value: number, unit: string, set: (v: number) => void, decimal = false, hint = "") => { const f = field(words, { value, unit, decimal, hint }); let was = f.input.value; f.input.disabled = fixed; f.input.addEventListener("change", () => { if (f.input.value !== was) { was = f.input.value; set(f.read()); } }); return f.el; };
  const usual = m.usualLines(), fewer = s.wish.lines < usual * .9, full = fewer ? usual : s.finish, quick = Math.round(full * .65 / 50) * 50;
  const change_ = h("details.m-more", { open }, h("summary", {}, "Change the board or the thread"), said, fixed ? p("You have started winding, so the size stays. If your real board is different, use Check instead.") : h("div.m-fields", {},
    type("Ring, nail to nail straight across", cm, "cm", v => void change({ ringMm: Math.round(v * 10) }), true), type("Nails", b.count, "", v => void change({ count: v }), false, `${spacing(b).toFixed(1)} mm apart`), type("Thread thickness", s.wish.threadMm, "mm", v => void change({ threadMm: v }), true, "Ordinary sewing thread is about 0.2. You'll measure yours later."),
    choice("Lines", [["full", `${num(full)}: the fullest portrait`], ["quick", `${num(quick)}: lighter, saves ${span((full - quick) * lo, (full - quick) * hi)}`]], fewer ? "quick" : "full", v => void change({ lines: v === "quick" ? quick : full }))));
  change_.addEventListener("toggle", () => m.shell.settle());
  const list = h("details.m-more", {}, h("summary", {}, "Shopping list"), p("Rough prices in India, from online listings in December 2026. They are estimates, not quotes, and assume you own a hammer."), h("ul.m-shop", {}, ...items.map(i => h("li", {}, h("label", {}, h("input", { type: "checkbox", checked: s.bought.includes(i.id), onchange: (e: Event) => { s.bought = s.bought.filter(x => x !== i.id); if ((e.target as HTMLInputElement).checked) s.bought.push(i.id); void m.save(); } }), h("span", {}, h("b", {}, i.what), h("small", {}, i.why)), h("span.m-price", {}, `₹${num(i.low)} to ${num(i.high)}`))))), h("p.m-sum", {}, `About ₹${num(Math.round(low / 50) * 50)} to ₹${num(Math.round(high / 50) * 50)} in all`));
  list.addEventListener("toggle", () => m.shell.settle());
  const name = h<HTMLInputElement>("input", { type: "text", maxlength: 40, value: s.name, autocomplete: "off", placeholder: "Their name", onchange: () => { s.name = name.value.trim(); void m.save(); } });
  const view: View = { name: "setup", title: "Make it for real", go: [next], body: [
    p(`A ${cm} cm ring of ${b.count} nails on a solid board, wound with ${m.two ? "blue and yellow" : m.dark ? "white" : "black"} ${s.wish.threadMm < .16 ? "thread, finer than ordinary sewing thread" : "sewing thread"}.`, "m-lead"),
    h("dl.m-facts", {}, h("div", {}, h("dt", {}, "Winding"), h("dd", {}, span(n * lo, n * hi)), h("dd.m-sub", {}, `${num(n)} lines, an evening at a time`)), h("div", {}, h("dt", {}, "Nailing"), h("dd", {}, span(b.count * 22.5, b.count * 45)), h("dd.m-sub", {}, "a guess, at a steady pace")), h("div", {}, h("dt", {}, "Thread"), h("dd", {}, `${num(Math.ceil(all / 10) * 10)} m`), h("dd.m-sub", {}, `with ${Math.round((SPARE - 1) * 100)}% spare`)), h("div", {}, h("dt", {}, "Cost"), h("dd", {}, `₹${num(Math.round(low / 50) * 50)} to ${num(Math.round(high / 50) * 50)}`), h("dd.m-sub", {}, "an estimate"))),
    m.two && p("Two Faces has only been tried on a screen. Nobody has wound it in real blue and yellow thread yet, so try a small patch first.", "m-warn"),
    p("The real one will look darker than this picture, because the threads cast shade on the board. Light from the front helps."),
    h("div.m-go", {}, next), change_, list, h("label.m-name", {}, h("span", {}, "Who is it? Printed on your sheets"), name), s.noPhoto && p("This build came back from printed codes. The photo isn't in them, so any new plan aims for the drawing instead."),
    link("Save this build as a file", () => void import("./safe.ts").then(x => x.file(m)))] };
  m.show(view);
}
