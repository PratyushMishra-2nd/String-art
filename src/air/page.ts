// The sculpture's room: you walk round a tangle until you stand in the right place.
import { warm } from "../photo/index.ts";
import { Drawing, type Pose } from "./draw.ts";
import { around, frameFor, MOST_PEOPLE, spotsOf, spotTurn, stepFrame, type Frame, type V3 } from "./frame.ts";
import { wind } from "./index.ts";
import { RoomMap } from "./map.ts";
import { find, type Found } from "./people.ts";
import first from "./first.json";
import pair from "./step.json";
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T, root = document.documentElement, room = $("#room"), canvas = $<HTMLCanvasElement>("canvas"), words = $("#words"), hint = $("#hint"), ways = $("#ways"), file = $<HTMLInputElement>("#file");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), mix = (a: number, b: number, k: number) => a + (b - a) * k, DEG = Math.PI / 180;
const NEAR = 1150, FAR = 3050, TURN = 2 * Math.PI, TORCH_ASIDE = 33 * DEG, NUMBER = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
/** Where you stand: the way round, the distance and how far above or below the right height. `torch` is the way round of the torch. */
type Stand = { turn: number; away: number; high: number; night: number; torch: number; wound: number };
/** What hangs in the room. `mine` is who you chose, in order; without it, it is the sample. */
type Hung = { frame: Frame; people: number; path: number[]; mine: Found[] | null };
const SAMPLE: Hung = { frame: frameFor(first.people), people: first.people, path: first.path, mine: null }, CHANGE: Hung = { frame: stepFrame(), people: 2, path: pair.path, mine: null };
let hung = SAMPLE, at: Stand = { turn: -41 * DEG, away: 2950, high: 60, night: 0, torch: 0, wound: 1 }, goal: Stand = { ...at }, seen = new Set<number>(), W = innerWidth, H = innerHeight, quality = 1, queued = 0, last = 0, held = false, busy = false, note = "";
/** A walk that is under way. Any touch of the room ends it. */
let walk: { t0: number; ms: number; from: Stand; step: (k: number, a: Stand) => Stand; done?: () => void } | null = null;
let drawing: Drawing;

// ---- words on the wall ----
let saying = 0; function say(t: string, ms = 0) { clearTimeout(saying); words.classList.remove("on"); saying = window.setTimeout(() => { words.textContent = t; words.classList.toggle("on", !!t); if (ms) saying = window.setTimeout(() => words.classList.remove("on"), ms); }, words.textContent && !still ? 350 : 0); }
const tip = (t: string) => { if (t) hint.textContent = t; hint.classList.toggle("on", !!t); };
type Way = [label: string, go: () => void, main?: "main"];
let pressed = 0;
/** What can be done here, as words under the headline. At most one is the main one. */
function offer(list: (Way | Node | null)[]) { ways.replaceChildren(...list.filter(w => w !== null).map(w => { if (w instanceof Node) return w; const b = document.createElement("button"); b.type = "button"; b.textContent = w[0]; if (w[2]) b.className = w[2]; b.onclick = e => { if (e.detail && performance.now() - pressed < 350) return; pressed = performance.now(); w[1](); }; return b; })); }
/** The usual choices, for where you are now. */
function usual() {
  if (busy) return offer([]); const dark = goal.night > .5, all = seen.size >= spotsOf(hung.frame);
  offer([[dark ? "Move the lamp" : "Walk me to the next face", next, all && !hung.mine ? undefined : "main"], [dark ? "Turn on the lights" : "Turn off the lights", () => lights(!dark)], hung.people < 2 ? null : hung.frame.spots ? ["Spread them round the ball", () => rewind(false)] : ["Turn one into another", () => rewind(true)], [hung.mine ? "Use other photos" : "Use my photos", choose, all && !hung.mine ? "main" : undefined]]);
}

// ---- where things are ----
const spots = () => Array.from({ length: spotsOf(hung.frame) }, (_, i) => spotTurn(hung.frame, i)), wrap = (a: number) => a - TURN * Math.round(a / TURN);
/** The spot you are nearest to, and how far off it you are, in radians. Going once round brings you back to the same one. */
const nearest = (turn: number) => spots().map((s, i) => ({ i, off: wrap(turn - s) })).sort((a, b) => Math.abs(a.off) - Math.abs(b.off))[0]!;
/** The spot after this one on the way round, or this one if you are not standing on it yet. */
const after = (turn: number) => { const n = nearest(turn); return Math.abs(n.off) < 2 * DEG ? (n.i + 1) % spotsOf(hung.frame) : n.i; };
function pose(s: Stand): Pose {
  // at night the torch stands where you stood, and you step back and to the side to see the wall behind the ball
  const n = ease(clamp(s.night, 0, 1)), turn = mix(s.turn, s.torch + TORCH_ASIDE, n), away = mix(s.away, 2560, n), eye = around(turn, away, mix(s.high, 170, n)), far = clamp((s.away - hung.frame.away) / 950, 0, 1), behind = around(s.torch + Math.PI, 1150, 0), to = [behind[0] * n, mix(-250 * far, -60, n), behind[2] * n] as V3;
  const wide = mix(mix(.285, .47, far), .385, n), lens = Math.max(wide, (.235 + .2 * far + .2 * n) * H / W * 1.02);
  return { eye, to, lens, lamp: around(s.torch, hung.frame.away, 0), night: n, wound: s.wound, pupil: 1.3, drop: -.035 * (1 - far) * (1 - n), here: -1 };
}

// ---- drawing, only while something moves ----
const slow: number[] = [], fit = (q: number) => drawing.size(W, H, Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.6e6 / (W * H))) * q), map = new RoomMap($("#map"), i => visit(i), (turn, done) => carry(turn, done));
function wake() { if (!queued) { last = 0; queued = requestAnimationFrame(step); } }
function step(now: number) {
  queued = 0; const dt = last ? Math.min(60, now - last) : 16; let moving = false; const f = hung.frame;
  if (walk) { const w = walk; w.t0 ||= now; const k = still ? 1 : clamp((now - w.t0) / w.ms, 0, 1); at = w.step(k, w.from); goal = { ...at }; moving = true; if (k === 1) { walk = null; root.classList.remove("walking"); w.done?.(); } }
  else {
    const go = (a: number, b: number, ms: number, tiny: number) => { if (Math.abs(a - b) < tiny || still) return b; moving = true; return mix(a, b, 1 - Math.exp(-dt / ms)); };
    if (!held && goal.night < .5) { const n = nearest(goal.turn); if (Math.abs(n.off) < 7 * DEG && Math.abs(goal.away - f.away) < 420) { goal.turn -= n.off; goal.away = f.away; goal.high = 0; } } // the last step is taken for you
    if (!held && goal.night > .5) { const n = nearest(goal.torch); if (Math.abs(n.off) < 6 * DEG) goal.torch -= n.off; }
    at = { turn: go(at.turn, goal.turn, 210, 4e-5), away: go(at.away, goal.away, 210, .2), high: go(at.high, goal.high, 210, .1), night: go(at.night, goal.night, 420, .002), torch: go(at.torch, goal.torch, 190, 4e-5), wound: at.wound };
  }
  arrive(); const night = at.night > .5; map.stand(night ? at.torch : at.turn, night ? f.away : at.away, night);
  // a slower graphics chip gets fewer pixels while things move, and all of them once they stop
  if (last && moving) { slow.push(now - last); if (slow.length === 20) { slow.sort((a, b) => a - b); if (slow[10]! > 26 && quality > .45) quality *= .8; slow.length = 0; } } else slow.length = 0;
  fit(moving ? quality : 1); drawing.draw(pose(at)); last = now; if (moving) queued = requestAnimationFrame(step);
}
/** A walk or another slow change. The choices step aside until it is over. */
function start(ms: number, step: (k: number, a: Stand) => Stand, done?: () => void) { walk = { t0: 0, ms, from: at, step, done: () => { done?.(); } }; root.classList.add("walking"); wake(); }
function stop() { if (walk) { walk = null; root.classList.remove("walking"); goal = { ...at }; } }
/** Has someone just come together? */
let here = -1;
function arrive() {
  const dark = goal.night > .5; if (dark !== at.night > .5) return; const f = hung.frame, n = nearest(dark ? at.torch : at.turn), on = Math.abs(n.off) < .35 * DEG && (dark ? at.night > .9 : at.night < .1 && Math.abs(at.away - f.away) < 30 && Math.abs(at.high) < 25) && at.wound === 1 && !busy ? n.i : -1; if (on === here) return; const was = here; here = on;
  if (on < 0) { if (was >= 0) say(""); return; }
  const fresh = !seen.has(on); seen.add(on); if (fresh && on < hung.people) map.found(on, hung.path, f); const all = seen.size >= spotsOf(f), heart = on >= hung.people, left = hung.people - [...seen].filter(i => i < hung.people).length;
  if (dark) say(heart ? "Its shadow\nis a heart." : f.spots ? on ? "And now\nsomeone else." : "The same thread,\ndrawn by light." : left ? "The same thread,\ndrawn by light." : "One lamp.\nEveryone you love.");
  else if (f.spots) { say(on === 0 ? "Now take one\nslow step." : "And they turn into\nsomeone else."); tip("Drag slowly. One face turns into the other."); }
  else { say(heart ? "And from the side,\na heart." : seen.size === 1 ? "Until you stand\nright here." : left ? "Someone else.\nIn the same thread." : hung.people > 1 ? `One thread.\n${NUMBER[hung.people]!.replace(/^./, c => c.toUpperCase())} people.` : "There you are."); tip(all ? "" : seen.size > 1 ? `Keep walking. There ${left === 1 ? "is one more" : `are ${NUMBER[left]} more`}.` : hung.people > 1 ? "Drag to walk round it. Someone else is in there." : "Drag to walk round it. Something else is in there."); }
  if (note) { tip(note); note = ""; } if (!menu) usual();
}
/** A smaller set of choices is open, so arriving somewhere does not replace it. */
let menu = false;

// ---- walking ----
/** Walks to a spot: back from the ball, round it, and up to the footprints. The last stretch is slow, because that is where it happens. */
function walkTo(turn: number, ms: number, done?: () => void) {
  const from = at, d = turn - from.turn, f = hung.frame; if (f.spots && Math.abs(d) < .6) return start(5200, (k, a) => ({ ...a, turn: mix(a.turn, turn, ease(k)), away: mix(a.away, f.away, ease(Math.min(1, k * 2))), high: mix(a.high, 0, ease(Math.min(1, k * 2))) }), done); // one slow step to the side, no nearer and no further
  const out = Math.max(from.away, Math.min(2850, 2000 + 900 * Math.min(1, Math.abs(d))));
  start(ms, (k, a) => { const r = k < .3 ? mix(a.away, out, ease(k / .3)) : mix(out, f.away, ease(clamp((k - .3) / .4, 0, 1))); return { ...a, turn: a.turn + d * ease(k ** .9), away: r, high: mix(a.high, 0, ease(k)) }; }, done);
}
/** Walks to a spot, or takes the lamp there when it is dark. */
function visit(i: number) {
  if (busy) return; stop(); tip(""); const t = spotTurn(hung.frame, i);
  if (goal.night > .5) { const to = goal.torch + wrap(t - goal.torch); start(1800 + 1800 * Math.min(1, Math.abs(to - goal.torch)), (k, b) => ({ ...b, torch: mix(b.torch, to, ease(k)), night: 1 })); return; }
  const way = wrap(t - at.turn); walkTo(at.turn + way, 2600 + 2000 * Math.min(1.6, Math.abs(way)));
}
const next = () => visit(after(goal.night > .5 ? goal.torch : at.turn));
function lights(off: boolean) {
  stop(); tip(""); say(""); root.classList.toggle("dark", off); here = -1;
  if (off) { const to = at.turn - nearest(at.turn).off; at = { ...at, torch: to - 34 * DEG }; goal = { ...at, night: 1 }; start(6200, (k, a) => ({ ...a, night: clamp(k / .3, 0, 1), torch: mix(a.torch, to, ease(clamp((k - .34) / .66, 0, 1))) }), () => tip("Drag to move the lamp.")); goal.night = 1; }
  else { at = { ...at, turn: at.torch + TORCH_ASIDE }; goal = { ...at, turn: at.torch - nearest(at.torch).off, away: hung.frame.away, high: 0, night: 0 }; } usual(); wake();
}
/** Back to daylight at once, where the eye already is. */
function day() { stop(); if (goal.night > .5) { at = { ...at, turn: at.torch + TORCH_ASIDE, away: 2900 }; root.classList.remove("dark"); } goal = { ...at, night: 0 }; here = -1; }

// ---- hands ----
let grip: { x: number; y: number; id: number } | null = null, moved = 0, resting = 0;
/** You let go after a little while without a key or a turn of the wheel. */
const rest = (ms: number) => { held = true; clearTimeout(resting); resting = window.setTimeout(() => { held = false; wake(); }, ms); wake(); };
room.onpointerdown = e => { if (busy) return; room.setPointerCapture(e.pointerId); grip = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved = 0; held = true; };
room.onpointermove = e => { if (!grip || e.pointerId !== grip.id) return; const dx = e.clientX - grip.x, dy = e.clientY - grip.y; grip = { ...grip, x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy); if (moved < 4) return; stop(); tip(""); // dragging the room to the left walks you to the right
  if (goal.night > .5) goal.torch -= dx / W * 1.9; else { goal.turn -= dx / W * (hung.frame.spots ? 1.3 : 2.6); goal.high = clamp(goal.high + dy * 1.1, -620, 620); } wake(); };
room.onpointerup = room.onpointercancel = () => { grip = null; held = false; wake(); };
function carry(turn: number, done: boolean) { if (busy) return; stop(); tip(""); held = !done; if (goal.night > .5) goal.torch += wrap(turn - goal.torch); else { goal.turn += wrap(turn - goal.turn); goal.high = 0; } wake(); }
const nearer = (k: number) => { if (busy || goal.night > .5) return; stop(); goal.away = clamp(goal.away * k, NEAR, FAR); tip(""); rest(260); };
room.addEventListener("wheel", e => { e.preventDefault(); nearer(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -200, 200) * .0012)); }, { passive: false });
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey || busy || e.target instanceof HTMLInputElement) return; const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key], up = { ArrowUp: 60, ArrowDown: -60 }[e.key], near = ({ "+": .93, "=": .93, "-": 1.07 } as Record<string, number>)[e.key]; if (near) return nearer(near); if (e.key === "Enter" && document.activeElement === room) return next(); if (!way && !up) return; e.preventDefault(); stop(); tip("");
  if (goal.night > .5) goal.torch += (way ?? 0) * 4 * DEG; else { goal.turn += (way ?? 0) * 4 * DEG; goal.high = clamp(goal.high + (up ?? 0), -620, 620); } rest(500);
});
addEventListener("resize", () => { W = innerWidth; H = innerHeight; wake(); });
addEventListener("dragover", e => e.preventDefault()); addEventListener("drop", e => { e.preventDefault(); const f = [...e.dataTransfer?.files ?? []].filter(q => q.type.startsWith("image/")); if (f.length && !busy) void use(f); });
file.onchange = () => { if (file.files?.length) void use([...file.files]); };

// ---- hanging another one ----
/** Nothing can be pressed while thread is being planned. */
function hold(on: boolean) { busy = on; map.busy = on; root.classList.toggle("busy", on); usual(); }
function hang(h: Hung) { hung = h; drawing.hang(h.path, h.frame); }
/** Winds it up in front of you, then walks you to the first face. */
function unveil() {
  seen = new Set(); here = -1; menu = false; map.hang(hung.frame); at = { ...at, wound: 0, turn: (hung.frame.spots ? -60 : -90 / hung.frame.hoops - 22) * DEG, away: 2700, high: 40, night: 0 }; goal = { ...at };
  start(5200, (k, s) => ({ ...s, turn: s.turn + 24 * DEG * ease(k), wound: k * k * (3 - 2 * k) }), () => { hold(false); tip(note); say("A new tangle.", 2200); walkTo(0, 6400); });
}
/** Plans one thread for these people, and hangs it as soon as there is a whole one. It gets better while you watch. */
function plan(who: Found[], change: boolean) {
  hold(true); menu = false; say(""); tip([note, who.length > 1 ? `Winding ${NUMBER[who.length]} people into one thread.` : "Winding them into one thread."].filter(Boolean).join(" ")); let up = false;
  wind({ people: who.map(f => f.person), ...(change ? { frame: stepFrame() } : {}) }, (p, done) => {
    hang({ frame: p.frame, people: who.length, path: p.path, mine: who }); (window as any).plan = p; if (!up) { up = true; unveil(); } wake();
    if (done) console.info(`${p.engine}: ${p.path.length - 1} lines, first after ${Math.round(p.firstMs)} ms, best after ${Math.round(p.ms)} ms`);
  }, e => { hold(false); tip(e.message); });
}
/** One step apart, so that one turns into the other, or spread round the ball again. */
function rewind(change: boolean) { day(); say(""); if (hung.mine) return plan(change ? hung.mine.slice(0, 2) : hung.mine, change); hold(true); tip(""); hang(change ? CHANGE : SAMPLE); unveil(); }

// ---- your own people ----
function choose() { void warm().catch(() => {}); file.value = ""; file.click(); }
async function use(files: File[]) {
  day(); hold(true); note = ""; tip("Looking for faces. Your photos stay on this device."); say("");
  try {
    const { found, missed, more } = await find(files), who = found.slice(0, MOST_PEOPLE); hold(false);
    note = [missed ? `No face found in ${missed === 1 ? "one photo" : `${NUMBER[missed] ?? missed} photos`}, so ${missed === 1 ? "it was" : "they were"} left out.` : "", more || found.length > who.length ? `This ball holds ${NUMBER[MOST_PEOPLE]} people, so I used the ${files.length > 1 ? "first" : "biggest"} ${NUMBER[MOST_PEOPLE]}.` : ""].filter(Boolean).join(" ");
    plan(who, false);
  } catch (e) { hold(false); tip(e instanceof Error ? e.message : String(e)); }
}

// ---- begin ----
try {
  drawing = new Drawing(canvas); hang(hung); map.hang(hung.frame); canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); tip("The graphics chip stopped. Load the page again."); });
  if (still) { at = { ...at, turn: 0, away: hung.frame.away, high: 0 }; goal = { ...at }; }
  fit(1); drawing.draw(pose(at)); root.classList.add("ready"); usual();
  if (!still) { say("Just a tangle\nof thread."); start(4200, (k, a) => ({ ...a, turn: a.turn + 13 * DEG * k * k * (2 - k), away: a.away - 120 * k * k }), () => { setTimeout(() => say(""), 900); walkTo(0, 8200); }); }
  wake();
} catch { root.classList.add("ready"); offer([]); $("#map").hidden = true; tip("This browser can't draw the room. Try Chrome, Edge or Firefox on a laptop."); }
(window as any).air = { get at() { return at; }, go: (s: Partial<Stand>) => { stop(); at = { ...at, ...s }; goal = { ...at }; held = true; wake(); }, draw: () => drawing.draw(pose(at)), drawing: () => drawing, size: fit, find };
