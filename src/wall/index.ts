// "See it on the wall": the finished plan as a real board, with the pointer for a lamp. Loaded only when someone asks for it.
import type { Plan } from "../engine/contract.ts";
import { Drawing, VIEW, type Pose } from "./draw.ts";
import { strands, type Built } from "./strands.ts";

export type WallStart = {
  plan: Plan; wish: Built; /** The flat ring on the page. The view grows out of it and shrinks back into it. */ from: () => DOMRect;
  /** Starts with the blue lamp on. */ blue: boolean; still: boolean;
  /** The ring on the page can be hidden now: this one covers it. */ covered: () => void;
  /** The ring on the page can be seen again. */ uncovered: () => void;
  /** Someone wants to leave. */ leave: () => void; /** The graphics card gave up. */ lost: () => void; save: (picture: Blob) => void;
};
const NEAR = 62, FAR = 4600, IN = 5200, OUT = 1250, EYES = 34;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), part = (t: number, a: number, b: number) => ease(clamp((t - a) / (b - a), 0, 1)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string>, ...kids: (Node | string)[]) { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]!); e.append(...kids); return e; }

/** Throws when this browser cannot draw it. `close` goes back into the ring and then clears everything away. */
export function openWall(s: WallStart): { close(): void } {
  const count = (n: number) => n.toLocaleString("en-IN"), two = !!s.plan.second, made = strands(s.plan, s.wish), canvas = el("canvas", { "aria-hidden": "true" }), glow = el("div", { class: "glow", "aria-hidden": "true" });
  const drawing = new Drawing(canvas, made, s.wish.threadMm, s.wish.boardMm);
  const stage = el("div", { class: "stage", tabindex: "0", role: "application", "aria-label": `The portrait as a real object: a round white board on a plaster wall, with ${s.wish.nails.length} nails and ${count(made.threads.length / 8)} lengths of ${two ? "blue and yellow" : "black"} thread. Arrow keys move the lamp. Plus steps closer, minus steps back. Escape leaves.` }, canvas, glow);
  const range = el("input", { type: "range", min: "0", max: "1000", "aria-label": "How far away you stand" }), hint = el("p", { class: "hint" }, two ? "Your pointer is the lamp. Scroll to step closer or back. Blue light shows who is hidden." : "Your pointer is the lamp. Scroll to step closer or back."), button = (words: string, go: () => void) => { const b = el("button", { class: "text", type: "button" }, words); b.onclick = go; return b; };
  const lampButton = button("", () => { goal.blue = goal.blue > .5 ? 0 : 1; aim(); tell(); wake(); }), save = button("Save a picture", () => void keep()), bar = el("div", { class: "bar" }, button("Back", s.leave), el("label", { class: "steps" }, el("span", {}, "Closer"), range, el("span", {}, "Further back")), ...(two ? [lampButton] : []), save), root = el("div", { id: "wall" }, stage, hint, bar);
  const tell = () => { const on = goal.blue > .5; lampButton.textContent = on ? "White lamp" : "Blue lamp"; glow.classList.toggle("cold", on); };

  // ---- where the eye and the lamp are, and where they are going ----
  let W = innerWidth, H = innerHeight, quality = 1, point = { x: -.42, y: .5 }, frame = 0, last = 0, gone = false, script: { t0: number; ms: number; from: Pose; at: (k: number, from: Pose) => Pose; done: () => void } | null = null;
  /** The whole board with some wall round it. */
  const home = () => s.wish.boardMm / 2 / VIEW / Math.min(.77, .82 * W / H), raise = () => -H * .035;
  /** The view that lies exactly over the flat ring. */
  const flat = (): Pose => { const r = s.from(); return { ...pose, away: s.wish.boardMm * H / 2 / VIEW / Math.max(1, r.width), x: 0, y: 0, yaw: 0, pitch: 0, shift: [r.left + r.width / 2 - W / 2, r.top + r.height / 2 - H / 2], real: 0, rise: 0, veil: 0, blue: 0 }; };
  const goal: Pose = { away: home(), x: 0, y: 0, yaw: 0, pitch: 0, shift: [0, raise()], lamp: [0, 0, 640], real: 1, rise: 1, veil: 1, blue: s.blue ? 1 : 0 }; let pose: Pose = { ...goal };
  /** The lamp hangs in front of the wall where the pointer is, and the eye leans the same way. */
  function aim(o = goal) { const half = o.away * VIEW, lean = s.still ? 0 : clamp(.13 * (home() / o.away) ** .35, .05, .3), span = Math.max(half * 1.25, 430) * (o.blue > .5 ? .6 : 1); o.lamp = [o.x + point.x * span * Math.max(1, W / H) * .85, o.y + point.y * span, clamp(half * 1.6, 500, 1150)]; o.yaw = point.x * lean; o.pitch = point.y * lean * .75; }
  /** Steps to `away`. The spot under the pointer stays there on the way in; on the way back the board returns to the middle. */
  function walk(away: number, to?: { x: number; y: number }) {
    away = clamp(away, NEAR, FAR); const d = (goal.away - away) * VIEW, near = 1 - part(Math.log(away / NEAR) / Math.log(home() / NEAR), .25, 1), reach = s.wish.boardMm * .48 * near; if (to) { goal.x += to.x * d * W / H; goal.y += to.y * d; } else if (Math.hypot(goal.x, goal.y) < 1 && away < goal.away) goal.y = EYES * near;
    const r = Math.hypot(goal.x, goal.y); if (r > reach) { goal.x *= reach / r; goal.y *= reach / r; } goal.away = away; goal.shift = [0, raise() * clamp(away / home(), 0, 1)]; aim(); show(); }
  function show() { const v = 1000 * Math.log(goal.away / NEAR) / Math.log(FAR / NEAR), words = goal.away < 950 ? `${Math.round(goal.away / 10)} centimetres away` : `${(goal.away / 1000).toFixed(1)} metres away`; range.value = String(v); range.setAttribute("aria-valuetext", words); }
  /** Any move by the person ends the entrance and carries on from wherever it is. */
  const take = () => { if (script && !gone) { script = null; hint.classList.add("on"); } };

  // ---- drawing, only while something moves ----
  const slow: number[] = []; const fit = (q = quality) => drawing.size(W, H, Math.min(devicePixelRatio || 1, 2, Math.sqrt(5.2e6 / (W * H))) * q);
  function wake() { if (!frame) { last = 0; frame = requestAnimationFrame(step); } }
  function step(now: number) {
    const dt = last ? now - last : 16; frame = 0; let moving = false;
    if (script) { script.t0 ||= now; const k = s.still ? 1 : clamp((now - script.t0) / script.ms, 0, 1); pose = script.at(k, script.from); if (k === 1) { const end = script.done; script = null; end(); if (gone) return; } moving = true; }
    else { const eased = (a: number, b: number, ms: number, tiny: number) => { if (Math.abs(b - a) <= tiny || s.still) return b; moving = true; return mix(a, b, 1 - Math.exp(-Math.min(dt, 60) / ms)); };
      const p = pose, g = goal, px = p.away * VIEW / H; pose = { away: Math.exp(eased(Math.log(p.away), Math.log(g.away), 170, 2e-4)), x: eased(p.x, g.x, 170, px * .1), y: eased(p.y, g.y, 170, px * .1), yaw: eased(p.yaw, g.yaw, 190, 2e-4), pitch: eased(p.pitch, g.pitch, 190, 2e-4), shift: [eased(p.shift[0], g.shift[0], 170, .05), eased(p.shift[1], g.shift[1], 170, .05)], lamp: g.lamp.map((v, i) => eased(p.lamp[i]!, v, 85, .4)) as Pose["lamp"], real: eased(p.real, 1, 260, .002), rise: eased(p.rise, 1, 260, .002), veil: eased(p.veil, 1, 260, .002), blue: eased(p.blue, g.blue, 210, .002) }; }
    // a slower graphics card gets fewer pixels while things move, and all of them once they stop
    if (last && moving) { slow.push(dt); if (slow.length === 24) { slow.sort((a, b) => a - b); if (slow[12]! > 24 && quality > .5) quality *= .82; slow.length = 0; } } else slow.length = 0;
    fit(moving ? quality : 1); drawing.draw(pose); last = now; if (moving) frame = requestAnimationFrame(step); }

  // ---- in and out: one movement, from the flat ring to the object and back ----
  function enter() {
    const eye = Math.log(200), start = flat(); pose = start; script = { t0: 0, ms: IN, from: start, done: () => { hint.classList.add("on"); }, at: (k, a) => {
      // the thread rises as the eye goes in among it; then one long step back, and it is them again
      const g = goal, near = part(k, .04, .44), back = part(k, .46, 1), dip = near * (1 - back), away = Math.exp(mix(mix(Math.log(a.away), eye, near), Math.log(g.away), back)), end = part(k, .1, .5); return { away, x: g.x * back, y: EYES * dip, yaw: g.yaw * end + .2 * dip, pitch: g.pitch * end - .1 * dip, shift: [a.shift[0] * (1 - near), a.shift[1] * (1 - near) + g.shift[1] * back], lamp: [g.lamp[0] - 260 * dip, g.lamp[1], g.lamp[2]], real: part(k, .02, .3), rise: part(k, .05, .4), veil: part(k, .02, .4), blue: a.blue + (g.blue - a.blue) * back }; } }; wake(); }
  function close() { if (gone) return; gone = true; root.classList.remove("ready"); root.inert = true; const end = flat(); script = { t0: 0, ms: OUT, from: pose, done: clear, at: (k, a) => { const m = ease(k), b = { ...a }; for (const n of ["x", "y", "yaw", "pitch", "real", "rise", "blue"] as const) b[n] = mix(a[n], end[n], m); b.away = Math.exp(mix(Math.log(a.away), Math.log(end.away), m)); b.shift = [mix(a.shift[0], end.shift[0], m), mix(a.shift[1], end.shift[1], m)]; b.veil = a.veil * (1 - part(k, .35, 1)); return b; } }; s.still ? clear() : wake(); }
  function clear() { s.uncovered(); cancelAnimationFrame(frame); off.abort(); gone = true; root.remove(); canvas.removeEventListener("webglcontextlost", lost); drawing.close(); }
  const lost = (e: Event) => { e.preventDefault(); if (gone) return clear(); clear(); s.lost(); };

  // ---- hands ----
  const off = new AbortController(), on = <K extends keyof WindowEventMap>(what: K, go: (e: WindowEventMap[K]) => void, more: AddEventListenerOptions = {}) => addEventListener(what, go, { signal: off.signal, ...more });
  const follow = (x: number, y: number) => { point = { x: clamp(x / W * 2 - 1, -1, 1), y: clamp(1 - y / H * 2, -1, 1) }; glow.style.translate = `${x}px ${y}px`; aim(); if (!script) wake(); };
  root.onpointermove = root.onpointerdown = e => { if (!e.buttons || stage.contains(e.target as Node)) follow(e.clientX, e.clientY); };
  root.addEventListener("wheel", e => { e.preventDefault(); if (gone) return; take(); hint.classList.add("used"); walk(goal.away * Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * (e.ctrlKey ? .008 : .0022)), point); wake(); }, { passive: false });
  range.oninput = () => { take(); hint.classList.add("used"); walk(NEAR * (FAR / NEAR) ** (+range.value / 1000)); wake(); };
  on("keydown", e => {
    if (gone || e.ctrlKey || e.metaKey || e.altKey) return; const step_ = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[e.key], near = ({ "+": .8, "=": .8, "-": 1.25, "_": 1.25 } as Record<string, number>)[e.key];
    if (e.key === "Escape") { e.preventDefault(); s.leave(); } else if (near) { e.preventDefault(); take(); hint.classList.add("used"); walk(goal.away * near); wake(); } else if (step_ && e.target !== range) { e.preventDefault(); follow((clamp(point.x + step_[0] * .08, -1, 1) + 1) / 2 * W, (1 - clamp(point.y + step_[1] * .1, -1, 1)) / 2 * H); } });
  on("resize", () => { W = innerWidth; H = innerHeight; goal.away = clamp(goal.away, NEAR, FAR); goal.shift = [0, raise() * clamp(goal.away / home(), 0, 1)]; aim(); wake(); });
  // a photo dropped or pasted here belongs to the page underneath, which nobody can see
  for (const what of ["drop", "paste"] as const) on(what, e => { e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true });
  canvas.addEventListener("webglcontextlost", lost);
  /** What is on the wall now, drawn once more with more pixels. */
  async function keep() { const big = Math.min(3, Math.max(1, 2160 / H)); drawing.size(W, H, big); drawing.draw(pose); const made = new Promise<Blob | null>(ok => canvas.toBlob(ok, "image/png")); fit(1); drawing.draw(pose); const b = await made; if (b) { s.save(b); save.textContent = "Saved to your downloads"; setTimeout(() => { save.textContent = "Save a picture"; }, 2600); } }

  tell(); aim(); show(); document.body.append(root); glow.style.translate = `${(point.x + 1) / 2 * W}px ${(1 - point.y) / 2 * H}px`; 
  // the whole scene is drawn once behind the flat one, so the graphics card has it ready before anything moves
  try { pose = flat(); pose.blue = s.blue ? 1 : 0; fit(); drawing.draw({ ...goal }); drawing.draw(pose); } catch (e) { clear(); throw e; }
  s.covered(); if (s.still) { pose = { ...goal }; hint.classList.add("on"); wake(); } else enter(); root.classList.add("ready"); stage.focus({ preventScroll: true }); return { close };
}
