// The last line. The whole winding plays once from bare nails, and then the room goes quiet.
import type { Make } from "../app.ts";
import { h, num, still, time } from "../dom.ts";
import { link, loop, p } from "../shell.ts";

export function end(m: Make) {
  const s = m.s, last = s.finish ? m.say(m.lines[s.finish - 1]!.to) : 0, close = loop("Close", () => m.close()), days = s.days.length, dark = m.dark, facts = [`${num(s.finish)} lines`, `${num(Math.round(m.length(0, s.finish)))} metres of thread`, s.seconds > 600 && `${time(s.seconds)} of winding`, days > 1 && `${days} days`].filter(Boolean) as string[];
  m.show({ name: "end", title: s.name ? `That's ${s.name}.` : "That was the last line.", go: [close], body: [p(`${facts.slice(0, -1).join(", ")} and ${facts.at(-1)}. All of it by hand.`, "m-lead"), h("h2", {}, "Now finish it"), h("ol.m-steps", {}, h("li", {}, `Wind the end three times round nail ${last}, knot it, add a dot of glue, and trim it.`), h("li", {}, "Tear off the paper ring with the numbers."), h("li", {}, dark ? "Hang it where light falls across it from the side, so the thread catches it." : "Hang it a finger's width off the wall, where light can get behind the threads. Flat against a wall it looks darker.")), h("div.m-go", {}, close), link("I'm not finished yet", () => { if (s.finish < m.lines.length) s.finish = m.lines.length; else if (s.done) s.done--; s.stage = "wind"; m.place(); m.go("wind"); })] });
  if (still()) return m.draw(s.finish); const start = performance.now(), long = 5200, step = (now: number) => { if (m.shell.el.dataset.view !== "end" || !m.shell.el.isConnected) return; const t = Math.min(1, Math.max(0, (now - start - 500) / long)), k = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2; m.draw(Math.round(s.finish * k)); if (t < 1) requestAnimationFrame(step); else m.shell.el.classList.add("done"); }; m.shell.el.classList.remove("done"); requestAnimationFrame(step);
}
