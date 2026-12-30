// The thickness check near line 300: does the board look like the picture? If not, the thread is the reason, and the finish line moves.
import type { Make } from "../app.ts";
import { problem, threadFromTurns } from "../board.ts";
import { h, num } from "../dom.ts";
import { Picture } from "../picture.ts";
import { field, link, loop, p } from "../shell.ts";

export function look(m: Make, stopped = false) {
  const s = m.s, now = s.wish.threadMm, kinds: [string, string, number][] = [["thin", "Lighter", .7], ["same", "Like this", 1], ["thick", "Darker", 1.45]]; let mine = "same"; m.draw(s.done);
  const id = `look${Date.now()}`, set = h("fieldset.m-looks", {}, h("legend", {}, "Which is closest to your board?"), ...kinds.map(([k, say, by]) => { const c = h<HTMLCanvasElement>("canvas"); new Picture(c, m.nails, s.plan, m.thin * by, m.dark, 260).to(s.done); return h("label", {}, h("input", { type: "radio", name: id, checked: k === mine, onchange: () => { mine = k; show(); } }), h("span.m-disc", {}, c), h("span", {}, m.dark ? { Lighter: "Fainter", Darker: "Brighter" }[say] ?? say : say)); }));
  const turns = field("20 turns round a pencil measure", { unit: "mm", decimal: true }), said = h("p.m-said", { role: "status" }), more = h("div", { hidden: true }, p("Then your thread isn't as thick as planned. Measure it if you can; otherwise use my guess."), turns.el), go = loop("Carry on winding", () => void act());
  const show = () => { more.hidden = mine === "same"; go.textContent = mine === "same" ? "Carry on winding" : "Plan the rest again"; if (mine !== "same") turns.input.value = (now * kinds.find(k => k[0] === mine)![2] * 20).toFixed(1); m.shell.settle(); };
  const act = async () => {
    if (mine === "same") return m.go("wind"); const t = threadFromTurns(turns.read()), why = turns.read() > 0 ? problem(s.board, t, 2500) : "Type the width of 20 turns in millimetres."; if (why) { said.textContent = why; m.shell.settle(); return; } said.textContent = "Planning the rest again…"; go.disabled = true;
    const was = s.finish, r = await m.plan({ threadMm: t, lines: Math.max(s.done, m.usualLines(s.board.ringMm, t)) }); go.disabled = false; if (!r) return; if ("why" in r) { said.textContent = r.why; m.shell.settle(); return; } s.measured = true; m.accept(r.draft); m.draw(s.finish);
    const on = loop("Carry on winding", () => m.go("wind")); m.show({ name: "looked", title: s.finish < was ? "You'll finish sooner" : s.finish > was ? "It needs a few more lines" : "The plan fits your thread now", go: [on], body: [p(`The last line is now ${num(s.finish)}, not ${num(was)}. All ${num(s.done)} lines you've wound stay as they are. This is how it will look.`, "m-lead"), s.printed ? p("Your printed step sheet belongs to the old plan. Print a new one from Help.", "m-warn") : null, h("div.m-go", {}, on)] });
  };
  m.show({ name: "look", title: stopped ? `${num(s.done)} lines. Does it match?` : "Does it match?", go: [go], body: [p("Hold the board at arm's length and compare. An odd, unreadable face is normal this early. Only the darkness matters.", "m-lead"), set, more, said, h("div.m-go", {}, go), stopped ? null : link("Back", () => m.go("wind"))] });
}
