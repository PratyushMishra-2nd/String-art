// The sculpture's room: you walk round a tangle until you stand in the right place.
import { warm } from "../photo/index.ts";
import { Drawing, type Pose } from "./draw.ts";
import { around, frameFor, growFrame, MOST_PEOPLE, spotsOf, spotTurn, stepFrame, type Frame, type V3 } from "./frame.ts";
import { stop as unwind, wind } from "./index.ts";
import { unwrap, wrap as packed } from "./link.ts";
import { RoomMap } from "./map.ts";
import { find, type Found } from "./people.ts";
import { Home } from "./room.ts";
import { canFilm, film, picture, type Stand } from "./share.ts";
import { canSend, named, save, send } from "../give.ts";
import first from "./first.json";
import grow from "./grow.json";
import pair from "./step.json";
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T, root = document.documentElement, room = $("#room"), canvas = $<HTMLCanvasElement>("canvas"), words = $("#words"), hint = $("#hint"), ways = $("#ways"), file = $<HTMLInputElement>("#file");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), mix = (a: number, b: number, k: number) => a + (b - a) * k, DEG = Math.PI / 180;
const NEAR = 1150, FAR = 3050, TURN = 2 * Math.PI, TORCH_ASIDE = 33 * DEG, NUMBER = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
/** What hangs in the room. `mine` is who you chose, in order. `grown`: one person, young to old. `note` is the words that go with it. */
type Hung = { frame: Frame; people: number; path: number[]; mine?: Found[]; gift?: boolean; grown?: boolean; /** Who the sample people are. */ names?: string[]; note: string };
const SAMPLE: Hung = { frame: frameFor(first.people), people: first.people, path: first.path, note: "", names: ["This is the Mona Lisa.", "This is Abraham Lincoln.", "This is Mae Jemison, an astronaut."] }, CHANGE: Hung = { frame: stepFrame(), people: 2, path: pair.path, note: "" }, LIFE: Hung = { frame: growFrame(3), people: 3, path: grow.path, note: "", grown: true, names: ["Marie Curie at 16.", "Marie Curie at about 33.", "Marie Curie at about 53."] }, GIFT = unwrap(location.hash), BROKEN = !GIFT && location.hash.length > 1;
let hung: Hung = GIFT ? { ...GIFT, gift: true } : SAMPLE, at: Stand = { turn: -41 * DEG, away: 2950, high: 60, night: 0, torch: 0, wound: 1 }, goal: Stand = { ...at }, seen = new Set<number>(), W = innerWidth, H = innerHeight, quality = 1, queued = 0, last = 0, held = false, busy = false, note = "";
/** A walk that is under way. Any touch of the room ends it. */
let walk: { t0: number; ms: number; from: Stand; step: (k: number, a: Stand) => Stand; done?: () => void } | null = null;
let drawing: Drawing, filming = false;

// ---- words on the wall ----
let saying = 0; function say(t: string, ms = 0) { clearTimeout(saying); words.classList.remove("on"); saying = window.setTimeout(() => { words.textContent = t; words.classList.toggle("on", !!t); if (ms) saying = window.setTimeout(() => words.classList.remove("on"), ms); }, words.textContent && !still ? 350 : 0); }
const tip = (t: string) => { if (t) hint.textContent = t; hint.classList.toggle("on", !!t); };
type Way = [label: string, go: () => void, main?: "main"];
let pressed = 0;
/** What can be done here, as words under the headline. At most one is the main one. */
function offer(list: (Way | Node | null)[]) { ways.replaceChildren(...list.filter(w => w !== null).map(w => { if (w instanceof Node) return w; const b = document.createElement("button"); b.type = "button"; b.textContent = w[0]; if (w[2]) b.className = w[2]; b.onclick = e => { if (e.detail && performance.now() - pressed < 350) return; pressed = performance.now(); w[1](); }; return b; })); }
/** The usual choices, for where you are now. Each keeps its place, so the next press is never a surprise. */
function usual() {
  menu = false; if (busy) return offer([]); const dark = goal.night > .5;
  offer([[dark ? "Move the lamp" : "Walk me to the next face", next, "main"], [dark ? "Turn on the lights" : "Turn off the lights", () => lights(!dark)], hung.people < 2 || hung.gift || (hung.grown && hung.mine) ? null : hung.frame.spots ? [hung.grown ? "Back to the first three" : "Spread them round the ball", () => rewind(false)] : ["Turn one into another", () => rewind(true)], hung.mine || hung.gift || hung.grown ? null : ["Watch a girl grow up", () => { day(); hang(LIFE); unveil(); }], [hung.mine ? "Use other photos" : "Use my photos", choose], ["Take it home", share]]);
}

// ---- where things are ----
const spots = () => Array.from({ length: spotsOf(hung.frame) }, (_, i) => spotTurn(hung.frame, i)), wrap = (a: number) => a - TURN * Math.round(a / TURN);
/** The spot you are nearest to, and how far off it you are, in radians. Going once round brings you back to the same one. */
const nearest = (turn: number) => spots().map((s, i) => ({ i, off: wrap(turn - s) })).sort((a, b) => Math.abs(a.off) - Math.abs(b.off))[0]!;
/** The spot after this one on the way round, or this one if you are not standing on it yet. */
const after = (turn: number) => { const n = nearest(turn); return Math.abs(n.off) < 2 * DEG ? (n.i + 1) % spotsOf(hung.frame) : n.i; };
function pose(s: Stand, tall = H / W, up = H > W ? .05 : 0): Pose {
  // at night the torch stands where you stood, and you step back and to the side to see the wall behind the ball
  const n = ease(clamp(s.night, 0, 1)), turn = mix(s.turn, s.torch + TORCH_ASIDE, n), away = mix(s.away, 2560, n), eye = around(turn, away, mix(s.high, 170, n)), far = clamp((s.away - hung.frame.away) / 950, 0, 1), behind = around(s.torch + Math.PI, 1150, 0), to = [behind[0] * n, mix(-250 * far, -60, n), behind[2] * n] as V3;
  const wide = mix(mix(.285, .47, far), .385, n), lens = Math.max(wide, (.235 + .2 * far + .2 * n) * tall * 1.02);
  return { eye, to, lens, lamp: around(s.torch, hung.frame.away, 0), night: n, wound: s.wound, pupil: 1.3, drop: -.035 * (1 - far) * (1 - n) - up, here: -1 };
}

// ---- drawing, only while something moves ----
const slow: number[] = [], fit = (q: number) => drawing.size(W, H, Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.6e6 / (W * H))) * q), map = new RoomMap($("#map"), i => visit(i), (turn, done) => carry(turn, done));
function wake() { if (!queued && !filming) { last = 0; queued = requestAnimationFrame(step); } }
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
  if (menu) return; const lastOne = on === hung.people - 1, count = `One thread.\n${capital(NUMBER[hung.people]!)} people.`;
  if (dark) say(heart ? "Its shadow\nis a heart." : hung.grown ? "The same thread,\ndrawn by light." : f.spots ? on ? "And now\nsomeone else." : "The same thread,\ndrawn by light." : left || hung.people < 2 ? "The same thread,\ndrawn by light." : "One lamp.\nEveryone you love.");
  else if (hung.grown) { say(on === 0 ? "This is\nthe beginning." : lastOne ? "A whole life\nin one thread." : "The same eyes.\nLater."); tip(all ? "" : f.spots ? "Take a slow step to the side, and keep going." : "Walk on. The years go by as you walk."); }
  else if (f.spots) { say(on === 0 ? "Now take one\nslow step." : "And they turn into\nsomeone else."); tip("Drag slowly. One face turns into the other."); }
  else { say(heart ? "And from the side,\na heart." : hung.gift && hung.note && seen.size === 1 ? hung.note : seen.size === 1 ? "Until you stand\nright here." : left ? "Someone else.\nIn the same thread." : hung.people > 1 ? count : "There you are."); tip(all ? "" : seen.size > 1 ? `Keep walking. There ${left === 1 ? "is one more" : `are ${NUMBER[left]} more`}.` : hung.people > 1 ? "Drag to walk round it. Someone else is in there." : "Drag to walk round it. Something else is in there."); }
  if (hung.names && !dark) tip([hung.names[on], hint.classList.contains("on") ? hint.textContent : ""].filter(Boolean).join(" "));
  if (note) { tip(note); note = ""; } if (!menu) usual();
}
const capital = (t: string) => t.replace(/^./, c => c.toUpperCase());
/** Another set of choices is open, so arriving somewhere does not replace it. */
let menu = false;

// ---- walking ----
/** Walks to a spot: back from the ball, round it, and up to the footprints. The last stretch is slow, because that is where it happens. */
function walkTo(turn: number, ms: number, done?: () => void, wound = (_: number) => 1) {
  const from = at, d = turn - from.turn, f = hung.frame; if (f.spots && Math.abs(d) < .6) return start(5200, (k, a) => ({ ...a, wound: 1, turn: mix(a.turn, turn, ease(k)), away: mix(a.away, f.away, ease(Math.min(1, k * 2))), high: mix(a.high, 0, ease(Math.min(1, k * 2))) }), done); // one slow step to the side, no nearer and no further
  const out = Math.max(from.away, Math.min(2850, 2000 + 900 * Math.min(1, Math.abs(d))));
  start(ms, (k, a) => { const r = k < .3 ? mix(a.away, out, ease(k / .3)) : mix(out, f.away, ease(clamp((k - .3) / .4, 0, 1))); return { ...a, wound: wound(k), turn: a.turn + d * ease(k ** .9), away: r, high: mix(a.high, 0, ease(k)) }; }, done);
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
/** Nothing else can be pressed while faces are looked for or thread is wound. */
function hold(on: boolean) { busy = on; map.busy = on; root.classList.toggle("busy", on); usual(); }
function hang(h: Hung) { hung = h; drawing.hang(h.path, h.frame); }
/** Another sculpture in the same place: nobody is found yet, and you walk to the first face while it is wound. */
function unveil() {
  seen = new Set(); here = -1; map.hang(hung.frame); goal = { ...at }; hold(false); tip(note); const from = at.turn - TURN * Math.round(at.turn / TURN), far = hung.frame.spots ? -.9 : Math.abs(from) < .5 ? .9 * (from < 0 ? -1 : 1) : from; // never past the second face on the way to the first
  at = { ...at, turn: far, wound: still ? 1 : .04 };
  walkTo(0, 6000, () => { at.wound = 1; }, k => .04 + .96 * ease(Math.min(1, k / .55)));
}
/** Winds one thread for these people. You see it go on from the first turn, and it gets finer after it is whole. */
function plan(who: Found[], frame: Frame | undefined, grown = false) {
  const before = hung, whole = { people: who.length, mine: who, note: "", grown }; let on = false; hold(true); menu = true; say("Winding them\ninto one thread."); here = -1; if (who.length > 4) note = [note, `${capital(NUMBER[who.length]!)} people is a lot to ask of one thread, so each is a little fainter.`].filter(Boolean).join(" ");
  offer([["Stop", () => { unwind(); note = ""; hang(before); map.hang(before.frame); at.wound = 1; seen = new Set(); hold(false); say(""); tip(""); }]]);
  at = { ...at, wound: 1, high: 60, night: 0 }; goal = { ...at }; tip("Getting the nails ready.");
  wind({ people: who.map(f => f.person), ...(frame ? { frame } : {}) }, (p, stage) => {
    hang({ ...whole, frame: p.frame, path: p.path }); (window as any).plan = { ...p, stage };
    if (!on) { on = true; map.hang(p.frame); if (!still) { walk = { t0: 0, ms: 9e4, from: { ...at }, step: (k, a) => ({ ...a, turn: a.turn + 9 * k, away: mix(a.away, 2650, ease(Math.min(1, k * 40))) }) }; } }
    if (stage === "winding") tip(`${(p.path.length - 1).toLocaleString("en-IN")} lines so far, all one thread.`);
    if (stage === "whole") { seen = new Set(); here = -1; stop(); hold(false); say(""); tip(note); walkTo(at.turn - wrap(at.turn), 5200); }
    if (stage === "done") console.info(`${p.engine}: ${p.path.length - 1} lines, first after ${Math.round(p.firstMs)} ms, best after ${Math.round(p.ms)} ms`); wake();
  }, e => { hang(before); map.hang(before.frame); hold(false); say(""); tip(e.message); }); wake();
}
/** One step apart, so that one turns into the other, or spread round the ball again. */
function rewind(change: boolean) { day(); say(""); if (hung.mine) return plan(change ? hung.mine.slice(0, 2) : hung.mine, change ? stepFrame() : undefined); tip(""); hang(change ? CHANGE : SAMPLE); unveil(); }

// ---- your own people ----
function choose() { file.value = ""; file.click(); }
/** Faces in a row. Those who go in carry their number; tap one to leave it out, tap again to put it last. */
function faces(all: Found[], who: Found[], change?: (who: Found[]) => void) {
  const row = document.createElement("div"); row.className = "faces"; all.forEach((f, i) => { const b = document.createElement("button"), n = who.indexOf(f) + 1, tag = document.createElement("b"); b.type = "button"; b.className = n ? "in" : ""; b.disabled = !change; b.setAttribute("aria-label", `Face ${i + 1}, ${n ? `goes in as number ${n}` : "left out"}`); tag.textContent = n ? String(n) : ""; b.append(f.face, tag); b.onclick = () => change?.(n ? who.filter(q => q !== f) : who.length < MOST_PEOPLE ? [...who, f] : who); row.append(b); }); return row;
}
function pick(all: Found[], who: Found[]) {
  const n = who.length; menu = true; say("Who goes in?"); tip(n ? [note, "Tap a face to leave it out. Tap it again to put it last."].filter(Boolean).join(" ") : "Tap at least one face.");
  offer([faces(all, who, w => pick(all, w)), n ? [n > 1 ? `Wind these ${NUMBER[n]} together` : "Wind this one", () => { note = ""; plan(who, undefined); }, "main"] : null, n > 1 ? ["It is one person, youngest first", () => { note = ""; plan(who, growFrame(n), true); }] : null, ["Never mind", () => { note = ""; say(""); tip(""); here = -1; usual(); wake(); }]]);
}
async function use(files: File[]) {
  day(); hold(true); note = ""; menu = true; say("Looking\nfor faces."); tip("Your photos stay on this device.");
  try {
    const { found, missed, more } = await find(files, all => offer([faces(all, [])])), who = found.slice(0, MOST_PEOPLE); hold(false);
    note = [missed ? `No face found in ${missed === 1 ? "one photo" : `${NUMBER[missed] ?? missed} photos`}, so ${missed === 1 ? "it was" : "they were"} left out.` : "", more || found.length > who.length ? `One ball holds ${NUMBER[MOST_PEOPLE]} people at most.` : ""].filter(Boolean).join(" ");
    if (found.length === 1) plan(who, undefined); else pick(found, who);
  } catch (e) { hold(false); say(""); tip(e instanceof Error ? e.message : String(e)); }
}

// ---- share ----
const line = document.createElement("input"); line.type = "text"; line.maxLength = 60; line.placeholder = "For Amma"; line.setAttribute("aria-label", "A few words to go with it"); line.oninput = () => { hung.note = line.value.trim(); };
const spoken = () => hung.note || (hung.grown ? "A whole life\nin one thread." : hung.people > 1 ? `One thread.\n${capital(NUMBER[hung.people]!)} people.` : "One thread.\nOne face.");
function share() {
  day(); menu = true; say("Take it home."); tip("Write a few words to go with it, if you like."); line.value = hung.note;
  offer([line, canFilm() ? ["Film the walk", () => void shoot(), "main"] : null, ["Save a picture", () => void still_()], ["Copy a link", () => void copy()], ["Build the real one", () => { const own = packed({ frame: hung.frame, people: hung.people, path: hung.path, note: hung.note }); history.replaceState(null, "", own); location.href = `./build.html${own}`; }], ["See it in my room", () => { wall.value = ""; wall.click(); }], ["Back", () => { say(""); tip(""); here = -1; usual(); wake(); }]]); wake();
}
// ---- your own room ----
const wall = $<HTMLInputElement>("#wall"), paper = $<HTMLCanvasElement>("#home"); let home: Home | null = null, closeUp = false;
wall.onchange = () => { const f = wall.files?.[0]; if (f) void enter(f); };
async function enter(f: File) {
  stop(); menu = true; home ??= new Home(paper, () => drawing, () => hung.frame, () => {}); try { await home.open(f); } catch { return tip("That could not be opened. Try a JPG or PNG."); }
  filming = true; cancelAnimationFrame(queued); queued = 0; closeUp = root.classList.contains("dark"); paper.hidden = false; root.classList.add("athome", "dark"); ruler();
}
function ruler() { home!.measure(); say("How big\nis your room?"); tip("Pull the two dots to the top and the bottom of a door. Most doors are about 2 metres, so the ball gets its real size."); offer([["That is the door", () => { home!.measured(); hangUp(); }, "main"], ["There is no door", () => { home!.measuring = false; home!.grow(1); hangUp("Roll the mouse wheel, or press Bigger and Smaller, until it looks right.", true); }], ["Back", leave]]); }
function hangUp(t = `It is ${home!.wide} cm across. Drag the ball to move it, and the glowing dot to move the light.`, sizes = false) { say("In your room."); tip(t); offer([["Turn it to the next face", () => home!.next(), "main"], ...(sizes ? [["Bigger", () => home!.grow(1.12)], ["Smaller", () => home!.grow(1 / 1.12)]] as Way[] : []), ["Save a picture", () => void home!.picture().then(b => { const f = named(b, title()); if (canSend(f)) void send(f).catch(e => tip(e.message)); else { save(f); tip("The picture is in your downloads."); } })], ["Measure again", ruler], ["Use another photo", () => { wall.value = ""; wall.click(); }], ["Back", leave]]); }
function leave() { paper.hidden = true; filming = false; root.classList.remove("athome"); root.classList.toggle("dark", closeUp); last = 0; share(); }

const scene = () => ({ drawing, frame: hung.frame, people: hung.people, words: spoken(), view: (s: Stand, tall: number) => pose(s, tall, 0) }), title = () => (hung.note || "one-thread").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "one-thread";
/** The room stands still while a picture or film is made with its canvas. */
async function borrow<T>(job: () => Promise<T>) { stop(); filming = true; cancelAnimationFrame(queued); queued = 0; map.busy = true; root.classList.add("filming"); try { return await job(); } finally { filming = false; map.busy = false; root.classList.remove("filming"); last = 0; fit(1); wake(); } }
async function still_() { tip("One moment."); try { const f = named(await borrow(() => picture(scene())), title()); if (canSend(f)) ready(f, "Your picture\nis ready."); else { save(f); tip("The picture is in your downloads."); } } catch (e) { tip(e instanceof Error ? e.message : String(e)); } }
async function shoot() {
  const off = new AbortController(); say("Filming\nthe walk."); offer([["Stop", () => off.abort()]]);
  try { ready(named(await borrow(() => film(scene(), quality < .8 ? .6 : 1, left => tip(`${left} seconds left. Keep this page open.`), off.signal)), title()), "Your film\nis ready."); } catch (e) { share(); if ((e as Error).name !== "AbortError") tip(e instanceof Error ? e.message : String(e)); }
}
function ready(f: File, words: string) { menu = true; say(words); tip(`${(f.size / 1e6).toFixed(1)} MB. It was made on this device.`); offer([canSend(f) ? ["Send it", () => void send(f).catch(e => tip(e.message)), "main"] : null, ["Save it", () => { save(f); tip("It is in your downloads."); }, canSend(f) ? undefined : "main"], ["Back", share]]); }
async function copy() {
  const url = location.origin + location.pathname + packed({ frame: hung.frame, people: hung.people, path: hung.path, note: hung.note });
  try { await navigator.clipboard.writeText(url); tip("Link copied. It is long, because the whole thread is inside it. Anyone who has it can walk round these faces. Your photos are not in it."); } catch { tip("This browser would not copy the link."); }
}

// ---- begin ----
try {
  drawing = new Drawing(canvas); hang(hung); map.hang(hung.frame); canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); tip("The graphics chip stopped. Load the page again."); });
  if (still) { at = { ...at, turn: 0, away: hung.frame.away, high: 0 }; goal = { ...at }; }
  fit(1); drawing.draw(pose(at)); root.classList.add("ready"); usual();
  if (BROKEN) { history.replaceState(null, "", location.pathname); menu = true; say("This link came\nthrough broken."); tip("Part of it is missing, so their sculpture is not here. Ask them to send the link again, or the film or the picture instead. What hangs here is only our sample."); offer([["Show me the sample", () => { tip(""); usual(); walkTo(0, 5200); }, "main"]]); }
  else if (!still) { say(GIFT ? "Someone wound this\nfor you." : "Just a tangle\nof thread."); start(4200, (k, a) => ({ ...a, turn: a.turn + 13 * DEG * k * k * (2 - k), away: a.away - 120 * k * k }), () => { setTimeout(() => say(""), 900); walkTo(0, 8200); }); }
  wake();
} catch { root.classList.add("ready"); offer([]); $("#map").hidden = true; tip("This browser can't draw the room. Try Chrome, Edge or Firefox on a laptop."); }
(window as any).air = { get at() { return at; }, go: (s: Partial<Stand>) => { stop(); at = { ...at, ...s }; goal = { ...at }; held = true; wake(); }, draw: () => drawing.draw(pose(at)), drawing: () => drawing, size: fit, find };
// Leaving gives the memory back at once: a phone with several of these open can run out.
addEventListener("pagehide", () => { unwind(); cancelAnimationFrame(queued); drawing?.close(); }); addEventListener("pageshow", e => { if (e.persisted) location.reload(); }); addEventListener("hashchange", () => location.reload());
