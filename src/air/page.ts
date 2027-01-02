// The sculpture's room: you walk round a tangle until you stand in the right place.
import { cropOf, frame as portraitOf, headOf, readPhoto, warm, type Found } from "../photo/index.ts";
import type { Person } from "./ask.ts";
import { Drawing, type Pose } from "./draw.ts";
import { around, frameFor, spotTurn, spotsOf, stepFrame, type Frame, type V3 } from "./frame.ts";
import { wind } from "./index.ts";
import first from "./first.json";
import pair from "./step.json";
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T, root = document.documentElement, room = $("#room"), canvas = $<HTMLCanvasElement>("canvas"), words = $("#words"), hint = $("#hint"), nextB = $<HTMLButtonElement>("#next"), darkB = $<HTMLButtonElement>("#dark"), pickB = $<HTMLButtonElement>("#pick"), stepB = $<HTMLButtonElement>("#step"), file = $<HTMLInputElement>("#file");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), mix = (a: number, b: number, k: number) => a + (b - a) * k, DEG = Math.PI / 180;
const NEAR = 1150, FAR = 3050, MOST = 3, TURN = 2 * Math.PI, TORCH_ASIDE = 33 * DEG, NUMBER = ["no", "one", "two", "three", "four"];
/** Where you stand: the way round, the distance and how far above or below the right height. `torch` is the way round of the torch. */
type Stand = { turn: number; away: number; high: number; night: number; torch: number; wound: number };
let frame: Frame = frameFor(first.people), people = first.people, path = first.path, at: Stand = { turn: -41 * DEG, away: 2950, high: 60, night: 0, torch: 0, wound: 1 }, goal: Stand = { ...at }, seen = new Set<number>(), W = innerWidth, H = innerHeight, quality = 1, queued = 0, last = 0, held = false;
/** A walk that is under way. Any touch of the room ends it. */
let walk: { t0: number; ms: number; from: Stand; step: (k: number, a: Stand) => Stand; done?: () => void } | null = null;
let drawing: Drawing;

// ---- words ----
let saying = 0; function say(t: string, ms = 0) { clearTimeout(saying); words.classList.remove("on"); saying = window.setTimeout(() => { words.textContent = t; words.classList.toggle("on", !!t); if (ms) saying = window.setTimeout(() => words.classList.remove("on"), ms); }, words.textContent && !still ? 350 : 0); }
const tip = (t: string) => { if (t) hint.textContent = t; hint.classList.toggle("on", !!t); };

// ---- where things are ----
const spots = () => Array.from({ length: spotsOf(frame) }, (_, i) => spotTurn(frame, i)), wrap = (a: number) => a - TURN * Math.round(a / TURN);
/** The spot you are nearest to, and how far off it you are, in radians. Going once round brings you back to the same one. */
const nearest = (turn: number) => spots().map((s, i) => ({ i, off: wrap(turn - s) })).sort((a, b) => Math.abs(a.off) - Math.abs(b.off))[0]!;
function pose(s: Stand): Pose {
  // at night the torch stands where you stood, and you step back and to the side to see the wall behind the ball
  const n = ease(clamp(s.night, 0, 1)), turn = mix(s.turn, s.torch + TORCH_ASIDE, n), away = mix(s.away, 2560, n), eye = around(turn, away, mix(s.high, 170, n)), far = clamp((s.away - frame.away) / 950, 0, 1), behind = around(s.torch + Math.PI, 1150, 0), to = [behind[0] * n, mix(-250 * far, -60, n), behind[2] * n] as V3;
  const wide = mix(mix(.285, .47, far), .385, n), lens = Math.max(wide, (.235 + .2 * far + .2 * n) * H / W * 1.02);
  return { eye, to, lens, lamp: around(s.torch, frame.away, 0), night: n, wound: s.wound, pupil: 1.3, drop: -.035 * (1 - far) * (1 - n), here: -1 };
}

// ---- drawing, only while something moves ----
const slow: number[] = [], fit = (q: number) => drawing.size(W, H, Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.6e6 / (W * H))) * q);
function wake() { if (!queued) { last = 0; queued = requestAnimationFrame(step); } }
function step(now: number) {
  queued = 0; const dt = last ? Math.min(60, now - last) : 16; let moving = false;
  if (walk) { const w = walk; w.t0 ||= now; const k = still ? 1 : clamp((now - w.t0) / w.ms, 0, 1); at = w.step(k, w.from); goal = { ...at }; moving = true; if (k === 1) { walk = null; w.done?.(); } }
  else {
    const go = (a: number, b: number, ms: number, tiny: number) => { if (Math.abs(a - b) < tiny || still) return b; moving = true; return mix(a, b, 1 - Math.exp(-dt / ms)); };
    if (!held && goal.night < .5) { const n = nearest(goal.turn); if (Math.abs(n.off) < 7 * DEG && Math.abs(goal.away - frame.away) < 420) { goal.turn -= n.off; goal.away = frame.away; goal.high = 0; } } // the last step is taken for you
    if (!held && goal.night > .5) { const n = nearest(goal.torch); if (Math.abs(n.off) < 6 * DEG) goal.torch -= n.off; }
    at = { turn: go(at.turn, goal.turn, 210, 4e-5), away: go(at.away, goal.away, 210, .2), high: go(at.high, goal.high, 210, .1), night: go(at.night, goal.night, 420, .002), torch: go(at.torch, goal.torch, 190, 4e-5), wound: at.wound };
  }
  arrive();
  // a slower graphics chip gets fewer pixels while things move, and all of them once they stop
  if (last && moving) { slow.push(now - last); if (slow.length === 20) { slow.sort((a, b) => a - b); if (slow[10]! > 26 && quality > .45) quality *= .8; slow.length = 0; } } else slow.length = 0;
  fit(moving ? quality : 1); drawing.draw(pose(at)); last = now; if (moving) queued = requestAnimationFrame(step);
}
/** Has someone just come together? */
let here = -1, dark = false;
function arrive() {
  if (dark !== at.night > .5) return; const n = nearest(dark ? at.torch : at.turn), on = Math.abs(n.off) < .35 * DEG && (dark ? at.night > .9 : at.night < .1 && Math.abs(at.away - frame.away) < 30 && Math.abs(at.high) < 25) && at.wound === 1 && !busy ? n.i : -1; if (on === here) return; const was = here; here = on;
  if (on < 0) { if (was >= 0) say(""); return; }
  seen.add(on); if (frame.spots) { say(dark ? on ? "And now\nsomeone else." : "The same thread,\ndrawn by light." : on ? "And they turn into\nsomeone else." : "Now take one\nslow step."); return dark ? undefined : tip("Drag slowly. One face turns into the other."); }
  const left = people - [...seen].filter(i => i < people).length, heart = on >= people;
  if (dark) return say(heart ? "Its shadow is a heart." : left ? "The same thread,\ndrawn by light." : "One lamp.\nEveryone you love.");
  say(heart ? "And from the side,\na heart." : seen.size === 1 ? "Until you stand\nright here." : left ? "Someone else.\nIn the same thread." : people > 1 ? `One thread.\n${NUMBER[people]!.replace(/^./, c => c.toUpperCase())} people.` : "There you are.");
  tip(seen.size >= spotsOf(frame) ? "" : seen.size > 1 ? "Keep walking. There is one more." : people > 1 ? "Drag to walk round it. Someone else is in there." : "Drag to walk round it. Something else is in there.");
}

// ---- walking ----
/** Walks to a spot: back from the ball, round it, and up to the footprints. The last stretch is slow, because that is where it happens. */
function walkTo(turn: number, ms: number, done?: () => void) {
  if (frame.spots && Math.abs(turn - at.turn) < .6) { walk = { t0: 0, ms: 5200, from: at, done, step: (k, a) => ({ ...a, turn: mix(a.turn, turn, ease(k)), away: mix(a.away, frame.away, ease(Math.min(1, k * 2))), high: mix(a.high, 0, ease(Math.min(1, k * 2))) }) }; return wake(); } // one slow step to the side, no nearer and no further
  const from = at, d = turn - from.turn, out = Math.max(from.away, Math.min(2850, 2000 + 900 * Math.min(1, Math.abs(d) / 1)));
  walk = { t0: 0, ms, from, done, step: (k, a) => { const r = k < .3 ? mix(a.away, out, ease(k / .3)) : mix(out, frame.away, ease(clamp((k - .3) / .4, 0, 1))); return { ...a, turn: a.turn + d * ease(k ** .9), away: r, high: mix(a.high, 0, ease(k)) }; } }; wake();
}
function next() { // the next one on the way round, to the right
  tip(""); if (goal.night > .5) { const n = nearest(goal.torch), i = Math.abs(n.off) < 2 * DEG ? (n.i + 1) % spotsOf(frame) : n.i, to = goal.torch + wrap(spotTurn(frame, i) - goal.torch), from = at; walk = { t0: 0, ms: 3600, from, step: (k, b) => ({ ...b, torch: mix(b.torch, to, ease(k)), night: 1 }) }; return wake(); }
  const n = nearest(at.turn), on = Math.abs(n.off) < 2 * DEG, i = on ? (n.i + 1) % spotsOf(frame) : n.i, t = spotTurn(frame, i); walkTo(at.turn + wrap(t - at.turn), 2600 + 2000 * Math.min(1.6, Math.abs(wrap(t - at.turn))));
}
function lights(off: boolean) {
  walk = null; tip(""); say(""); dark = off; darkB.textContent = off ? "Turn on the lights" : "Turn off the lights"; root.classList.toggle("dark", off); nextB.textContent = off ? "Move the lamp to the next face" : "Walk me to the next face"; here = -1;
  if (off) { const n = nearest(at.turn), to = at.turn - n.off, from = { ...at, torch: to - 34 * DEG }; at = from; walk = { t0: 0, ms: 6200, from, step: (k, a) => ({ ...a, night: clamp(k / .3, 0, 1), torch: mix(a.torch, to, ease(clamp((k - .34) / .66, 0, 1))) }), done: () => tip("Drag to move the lamp.") }; }
  else { const n = nearest(at.torch); goal = { ...at, turn: at.torch - n.off, away: frame.away, high: 0, night: 0 }; at = { ...at, turn: at.torch + TORCH_ASIDE }; }
  wake();
}

// ---- hands ----
let grip: { x: number; y: number; id: number } | null = null, moved = 0;
room.onpointerdown = e => { if (busy) return; room.setPointerCapture(e.pointerId); grip = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved = 0; held = true; };
room.onpointermove = e => { if (!grip || e.pointerId !== grip.id) return; const dx = e.clientX - grip.x, dy = e.clientY - grip.y; grip = { ...grip, x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy); if (moved < 4) return; if (walk) { walk = null; goal = { ...at }; } tip(""); // dragging the room to the left walks you to the right
  if (goal.night > .5) goal.torch -= dx / W * 1.9; else { goal.turn -= dx / W * 2.6; goal.high = clamp(goal.high + dy * 1.1, -620, 620); } wake(); };
room.onpointerup = room.onpointercancel = () => { grip = null; held = false; wake(); };
const stepBack = (k: number) => { if (busy || goal.night > .5) return; if (walk) { walk = null; goal = { ...at }; } goal.away = clamp(goal.away * k, NEAR, FAR); tip(""); held = true; clearTimeout(resting); resting = window.setTimeout(() => { held = false; wake(); }, 260); wake(); }; let resting = 0;
room.addEventListener("wheel", e => { e.preventDefault(); stepBack(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -200, 200) * .0012)); }, { passive: false });
addEventListener("keydown", e => { if (e.ctrlKey || e.metaKey || e.altKey || busy) return; const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key], up = { ArrowUp: 60, ArrowDown: -60 }[e.key], near = ({ "+": .93, "=": .93, "-": 1.07 } as Record<string, number>)[e.key]; if (near) return stepBack(near); if (e.key === "Enter" && document.activeElement === room) return next(); if (!way && !up) return; e.preventDefault(); if (walk) { walk = null; goal = { ...at }; } tip("");
  if (goal.night > .5) goal.torch += (way ?? 0) * 4 * DEG; else { goal.turn += (way ?? 0) * 4 * DEG; goal.high = clamp(goal.high + (up ?? 0), -620, 620); } held = true; clearTimeout(resting); resting = window.setTimeout(() => { held = false; wake(); }, 500); wake(); });
let pressed = 0; const press = (b: HTMLButtonElement, go: () => void) => { b.onclick = e => { if (e.detail && performance.now() - pressed < 400) return; pressed = performance.now(); if (!busy) go(); }; };
press(nextB, next); press(darkB, () => lights(goal.night < .5 && !(walk && at.night > 0))); press(pickB, () => { void warm().catch(() => {}); file.value = ""; file.click(); });
addEventListener("resize", () => { W = innerWidth; H = innerHeight; wake(); });
addEventListener("dragover", e => e.preventDefault()); addEventListener("drop", e => { e.preventDefault(); const f = [...e.dataTransfer?.files ?? []].filter(q => q.type.startsWith("image/")); if (f.length && !busy) void use(f); });
file.onchange = () => { if (file.files?.length) void use([...file.files]); };

// ---- your own people ----
/** What was left out of your photos, said again once the first face is up. */
let left = "";
let busy = false, mine: Person[] | null = null;
const personOf = async (image: ImageBitmap, q: Found): Promise<Person> => { const p = await portraitOf(image, q, null); return { ...p, head: headOf(p) }; };
/** Nothing can be pressed while thread is being wound. */
function hold() { const all = [nextB, darkB, pickB, stepB]; busy = true; for (const b of all) b.disabled = true; return () => { busy = false; for (const b of all) b.disabled = false; }; }
async function use(files: File[]) {
  const back = hold();
  if (goal.night > .5) { at = { ...at, turn: at.torch + TORCH_ASIDE, away: 2900 }; goal = { ...at, night: 0 }; dark = false; darkB.textContent = "Turn off the lights"; root.classList.remove("dark"); nextB.textContent = "Walk me to the next face"; } tip("Looking for faces. Your photos stay on this device."); say("");
  try {
    const found: Person[] = []; let missed = 0, more = false, careful = await Promise.race([warm(), new Promise<boolean>(ok => setTimeout(() => ok(false), 9000))]).catch(() => false); void careful;
    for (const f of files) { if (found.length >= MOST) { more = true; break; } let image: ImageBitmap; try { image = await createImageBitmap(f, { imageOrientation: "from-image" }); } catch { throw new Error("One of those could not be opened. Try a JPG or PNG."); }
      const { faces } = await readPhoto(image); if (!faces.length) missed++; if (files.length === 1 && faces.length > MOST) more = true; if (!faces.length && files.length === 1) throw new Error("I can't find a face in that photo. Try one where they look at the camera."); for (const q of faces.slice(0, files.length > 1 ? 1 : MOST)) if (found.length < MOST) found.push(await personOf(image, q)); }
    if (!found.length) throw new Error("I can't find a face in those photos. Try ones where they look at the camera.");
    left = [missed ? `No face found in ${missed === 1 ? "one photo" : `${NUMBER[missed] ?? missed} photos`}, so ${missed === 1 ? "it was" : "they were"} left out.` : "", more ? `This ball holds three people, so I used the ${files.length > 1 ? "first" : "biggest"} three.` : ""].filter(Boolean).join(" ");
    mine = found; windUp(found, false, back);
  } catch (e) { back(); tip(e instanceof Error ? e.message : String(e)); }
}

/** Winds these people in front of you, then walks you to the first of them. */
function windUp(who: Person[], step: boolean, back: () => void) {
  tip(who.length > 1 ? `Winding ${NUMBER[who.length]} people into one thread.` : "Winding them into one thread."); const note = left; left = ""; if (note) tip(note); let shown = false;
  wind({ people: who, ...(step ? { frame: stepFrame() } : {}) }, (p, done) => {
    hang(p.path, p.frame, who.length); (window as any).plan = p; if (!shown) { shown = true; fresh(back, note); }
    wake(); if (done) console.info(`${p.engine}: ${p.path.length - 1} lines, first after ${Math.round(p.firstMs)} ms, best after ${Math.round(p.ms)} ms`);
  }, e => { back(); tip(e.message); });
}
function hang(p: number[], f: Frame, n: number) { frame = f; path = p; people = n; drawing.hang(path, frame); stepB.hidden = n < 2; stepB.textContent = f.spots ? "All the way round" : "Turn one into another"; }
function fresh(back: () => void, note = "") { seen = new Set(); here = -1; const a = { ...at, wound: 0, turn: (frame.spots ? -60 : -90 / frame.hoops - 22) * DEG, away: 2700, high: 40, night: 0 }; at = a; goal = { ...a }; walk = { t0: 0, ms: 5200, from: a, step: (k, s) => ({ ...s, turn: s.turn + 24 * DEG * ease(k), wound: k * k * (3 - 2 * k) }), done: () => { back(); tip(note); say("A new tangle.", 2200); walkTo(0, 6400, () => { arrive(); if (note) tip(note); }); } }; wake(); }
/** The first two people, one step apart, so one turns into the other as you walk past. Press again to spread everyone round the ball. */
function apart() {
  const on = !frame.spots, back = hold(); if (goal.night > .5) { at = { ...at, turn: at.torch + TORCH_ASIDE }; dark = false; darkB.textContent = "Turn off the lights"; root.classList.remove("dark"); nextB.textContent = "Walk me to the next face"; } at = { ...at, night: 0 }; goal = { ...at }; walk = null; say("");
  if (mine) return windUp(on ? mine.slice(0, 2) : mine, on, back); tip(""); hang(on ? pair.path : first.path, on ? stepFrame() : frameFor(first.people), on ? 2 : first.people); fresh(back);
}
press(stepB, apart);

// ---- begin ----
try {
  drawing = new Drawing(canvas); drawing.hang(path, frame); canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); tip("The graphics chip stopped. Load the page again."); });
  if (still) { at = { ...at, turn: 0, away: frame.away, high: 0 }; goal = { ...at }; }
  fit(1); drawing.draw(pose(at)); root.classList.add("ready");
  if (!still) { say("Just a tangle\nof thread."); walk = { t0: 0, ms: 4200, from: at, step: (k, a) => ({ ...a, turn: a.turn + 13 * DEG * k * k * (2 - k), away: a.away - 120 * k * k }), done: () => { setTimeout(() => say(""), 900); walkTo(0, 8200); } }; }
  wake();
} catch { root.classList.add("ready"); tip("This browser can't draw the room. Try Chrome, Edge or Firefox on a laptop."); for (const b of [nextB, darkB, pickB, stepB]) b.hidden = true; }
(window as any).air = { get at() { return at; }, go: (s: Partial<Stand>) => { walk = null; at = { ...at, ...s }; goal = { ...at }; held = true; wake(); }, draw: () => drawing.draw(pose(at)), drawing: () => drawing, size: fit, photo: { warm, readPhoto, portraitOf, headOf, cropOf } };
