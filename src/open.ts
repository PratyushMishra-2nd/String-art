// The opening screen: a finished portrait that unwinds and winds itself back, and two ways in that work from the first frame.
import { Floor } from "./floor.ts";
import { Winder } from "./thread.ts";
import plan from "./opening.json";
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, board = $("board"), canvas = $<HTMLCanvasElement>("portrait");
const size = Math.min(1100, Math.round(board.clientWidth * Math.min(2, devicePixelRatio || 1))), winder = new Winder(canvas, plan, size); winder.to(winder.lines);
const floor = new Floor($<HTMLCanvasElement>("floor"), board, [$("photo"), $("camera")], [document.querySelector("h1")!, $("promise")], still);

const ease = (t: number) => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2; let start = 0, wound = still;
function frame(now: number) {
  start ||= now; const t = (now - start) / 1000;
  if (!wound) { // hold the finished face, unwind it to bare nails, wind it back
    if (t > .9 && t < 2.1) winder.to(winder.lines * (1 - ease((t - .9) / 1.2))); else if (t >= 2.1) { const k = Math.min(1, (t - 2.1) / 2.9); winder.to(winder.lines * ease(k)); wound = k === 1; } }
  floor.draw(); if (!still) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
addEventListener("resize", () => { floor.layout(); floor.draw(); });
document.fonts.ready.then(() => { floor.layout(); floor.draw(); });
if (!still) { addEventListener("pointermove", e => floor.point([e.clientX + scrollX, e.clientY + scrollY])); document.addEventListener("pointerleave", () => floor.point(null)); }
$("photo").onclick = () => $("file").click();
