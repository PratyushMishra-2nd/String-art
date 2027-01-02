// The app's screens. The board never leaves: only the words beside it change, and the line is pulled to whatever comes next.
import type { Ground, Plan, Portrait, Wish } from "./engine/contract.ts";
import { startEngine } from "./engine/index.ts";
import { Floor } from "./floor.ts";
import { canFilm, canSend, film, named as fileOf, picture, save, send } from "./give.ts";
import { unwrap, wrap, type Gift } from "./link.ts";
import { bringBack, forgetBuild, fromPaper, openMake, originOf, savedBuilds, type Saved } from "./make/index.ts";
import opening from "./opening.json";
import { cropOf, frame, live, readPhoto, warm, type Crop, type Found } from "./photo/index.ts";
import { circle, Winder } from "./thread.ts";
import { canDraw } from "./wall/able.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, board = $("board"), panel = $("panel"), over = $<HTMLCanvasElement>("photo-over"), eye = $<HTMLVideoElement>("eye"), file = $<HTMLInputElement>("file");
const BOARD = 510, NAILS = 240, LINES = 4000, count = (n: number) => n.toLocaleString("en-IN");
type Attrs = Record<string, unknown>;
/** Makes an element. Keys that start with "on" are handlers; the rest are attributes. */
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: (Node | string | null)[]): HTMLElementTagNameMap[K] { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (k.startsWith("on")) (e as any)[k] = v; else if (k.startsWith("aria-") ? v != null : v !== false && v != null) e.setAttribute(k, v === true && !k.startsWith("aria-") ? "" : String(v)); e.append(...kids.filter(q => q !== null)); return e; }
let shownAt = -1e9;
/** The second tap of a double tap lands on the next screen, so a screen ignores taps until people can have seen it. Keys (detail 0) are never ignored. */
const once = (go: () => void) => (e: MouseEvent) => { if (!e.detail || performance.now() - shownAt > 350) go(); };
const loop = (words: string, go: () => void, second = false) => h("button", { class: second ? "loop second" : "loop", type: "button", onclick: once(go) }, words), text = (words: string, go: () => void) => h("button", { class: "text", type: "button", onclick: once(go) }, words), note = (words: string, extra = "") => h("p", { class: `note ${extra}` }, words);

// ---- the board ----
let shown = $<HTMLCanvasElement>("portrait"), winder = new Winder(shown, opening, size(), undefined, {}), turn = 0;
function size() { return Math.max(480, Math.min(1000, Math.round(board.clientWidth * Math.min(2, devicePixelRatio || 1)))); }
const smooth = (t: number) => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, tick = () => new Promise<number>(requestAnimationFrame);
/** The plan now on the board. */
let onBoard: Plan | null = null;
/** Plays `each` from 0 to 1. Stops early, returning false, when something newer takes the board. */
async function play(ms: number, each: (k: number) => void, mine = turn) { const t0 = performance.now(); for (;;) { if (mine !== turn) return false; const k = still ? 1 : Math.min(1, (performance.now() - t0) / ms); each(k); if (k === 1) return true; await tick(); } }
function winderFor(plan: Plan, w: Pick<Wish, "ground" | "nails" | "threadMm">, canvas = shown, px = size()) { return new Winder(canvas, { nails: w.nails.length, path: plan.path }, px, px * w.threadMm / BOARD, { ground: w.ground, second: plan.second, at: w.nails }); }
/** Puts a plan on the board: at once while someone is changing it, or by unwinding the old thread and winding the new. */
async function put(plan: Plan, w: Pick<Wish, "ground" | "nails" | "threadMm">, wind: boolean) {
  const mine = ++turn, dark = w.ground === "dark" && !plan.second; if (wind && !still) { const from = winder.done; if (!await play(420, k => winder.to(from * (1 - k * k)), mine)) return; }
  board.dataset.ground = dark ? "dark" : "light"; onBoard = plan; winder = winderFor(plan, w); if (wind) { await play(2100, k => winder.to(winder.lines * smooth(k)), mine); } else winder.to(winder.lines);
}

// ---- the panel ----
const floor = new Floor($<HTMLCanvasElement>("floor"), board, [$("photo"), $("camera")], [panel.querySelector("h1")!, panel.querySelector(".note")!], still);
let leave: (() => void) | null = null;
/** Changes the words beside the board. The line goes round every `.loop`. */
function screen(title: string, ...kids: (Node | null)[]) { leave?.(); leave = null; shownAt = performance.now(); board.classList.remove("rub", "shift", "photo"); for (const a of ["tabindex", "role", "aria-label"]) board.removeAttribute(a); spot.hidden = true; board.onkeydown = null; board.onclick = null; board.onpointerdown = board.onpointermove = board.onpointerup = board.onpointercancel = null; const head = h("h2", { tabindex: "-1" }, title); panel.replaceChildren(head, ...kids.filter(k => k !== null)); see.disconnect(); for (const e of [panel, ...panel.children]) see.observe(e); lead(); head.focus({ preventScroll: true }); scrollTo({ top: 0 }); }
const spot = h("div", { id: "spot", hidden: true }); board.append(spot);
/** Where the buttons are now. The line is laid again whenever that changes: a longer message, a stretched box, a late font. */
const where = () => [...panel.children, ...panel.querySelectorAll(".loop")].map(e => { const r = e.getBoundingClientRect(); return `${Math.round(r.left)} ${Math.round(r.top + scrollY)} ${Math.round(r.width)} ${Math.round(r.height)}`; }).join();
let laid = ""; const see = new ResizeObserver(() => { const now = where(); if (now === laid) return; laid = now; floor.layout(); if (still) floor.draw(); });
function lead() { laid = where(); floor.lead([...panel.querySelectorAll<HTMLElement>(".loop")], ([...panel.children] as HTMLElement[]).filter(e => !e.classList.contains("ways"))); }
const say = (words: string) => { const p = panel.querySelector<HTMLElement>("[data-say]"); if (p && p.textContent !== words) p.textContent = words; };

// ---- the design ----
type Kind = { key: string; name: string; ground: Ground; wide?: boolean; nails: number; threadMm: number; lines: number };
const KINDS: Kind[] = [
  { key: "light", name: "Close up", ground: "light", nails: NAILS, threadMm: .2, lines: LINES },
  { key: "wide", name: "Further back", ground: "light", wide: true, nails: NAILS, threadMm: .2, lines: LINES }, { key: "fine", name: "Fine thread", ground: "light", nails: 300, threadMm: .12, lines: 6000 } ];
/** Two people need finer thread and more of it, or the hidden one is only a smudge. */
const PAIR = { nails: circle(300), threadMm: .12, lines: 8000 };
type Made = { wish: Wish; plan: Plan; crop: Crop | null };
/** `made` holds each version with whatever was changed in it; `first` is how it was before any change. */
type Shot = { image: ImageBitmap; face: Found | null; faces: Found[]; notes: string[]; made: Map<string, Made & { first: Made }>; crop: Crop | null };
let shot: Shot | null = null, kind = KINDS[0]!, wish: Wish | null = null, plan: Plan | null = null, single: { wish: Wish; plan: Plan } | null = null, message = "";
const engine = startEngine(), trials = startEngine();
const wishFor = (k: Kind, portrait: Portrait): Wish => ({ portrait, nails: circle(k.nails), ground: k.ground, threadMm: k.threadMm, boardMm: BOARD, lines: k.lines, contrast: 1 });
const wider = (c: Crop): Crop => ({ x: c.x - c.size * .2, y: c.y - c.size * .13, size: c.size * 1.4 });
/** Solves the wish as it is now. While one is being solved, only the newest waits. */
async function solve(wind = false) { const w = wish; if (!w) return; const p = await engine.solve(w); if (!p || w !== wish) return; plan = p; await put(p, w, wind); return p; }
/** Draws the photo in the board's place, for "hold to see the photo". */
function photoOver(p: Portrait | null) { const g = over.getContext("2d")!; if (!shot) return; const c = p && cropOf(p) || shot.crop; over.width = over.height = 640; if (c) { g.fillStyle = "#777"; g.fillRect(0, 0, 640, 640); g.drawImage(shot.image, c.x, c.y, c.size, c.size, 0, 0, 640, 640); } }
const compare = () => { const b = h("button", { class: "text", type: "button" }, "Hold to see the photo"), on = () => board.classList.add("photo"), off = () => board.classList.remove("photo"); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); on(); }; b.onpointerup = b.onpointercancel = b.onblur = off; b.onkeydown = e => { if (e.key === " " || e.key === "Enter") on(); }; b.onkeyup = off; b.oncontextmenu = e => e.preventDefault(); return b; };
const fail = (e: unknown, back: () => void) => { console.error(e); screen("That didn't work", note((e as Error)?.message || "Something went wrong."), h("div", { class: "ways" }, loop("Try again", back))); };

// ---- the way back ----
type Step = "home" | "camera" | "gift" | "who" | "choose" | "fix" | "keep" | "hide" | "give" | "builds" | "make" | "wall";
let popping = false, maker: { close(): void } | null = null, present: Gift | null = null; const depth = () => (history.state?.depth ?? 0) as number;
/** Every screen is a step that the phone's own Back button undoes. */
function step(s: Step) { if (!popping && history.state?.step !== s) history.pushState({ step: s, depth: depth() + 1 }, ""); }
const backOr = (go: () => void) => () => { if (depth() > 0) history.back(); else go(); };
const steps: Record<Step, () => unknown> = { home: () => home(), camera: () => camera(), gift: () => present ? gift(present) : home(), who: () => shot ? who() : home(), choose: () => shot ? choose() : home(), fix: () => shot && plan ? fix() : home(), keep: () => plan ? keep() : home(), hide: () => plan ? hide() : home(), give: () => plan ? give() : home(), builds: () => builds(), make: () => plan ? keep() : home(), wall: () => plan ? keep() : home() };
addEventListener("popstate", e => { const s = e.state?.step as Step | undefined; if (!s) return; popping = true; try { if (maker) { const m = maker; maker = null; m.close(); } void steps[s](); } finally { popping = false; } });
/** The design outlives a reload, because phones throw pages away when another app needs the memory. */
const pack = (v: unknown) => JSON.stringify(v, (_, x) => x instanceof Uint8Array ? { b64: btoa(Array.from(x, c => String.fromCharCode(c)).join("")) } : x), unpack = (t: string) => JSON.parse(t, (_, x) => typeof x?.b64 === "string" ? Uint8Array.from(atob(x.b64), c => c.charCodeAt(0)) : x);
const remember = () => { try { sessionStorage.setItem("design", pack({ wish, plan, single, kind: kind.key, message })); } catch { /* too big, or not allowed: only a reload loses it */ } };

// ---- 1. open ----
async function home(first = false) {
  if (!first) { step("home"); const w = { ground: "light" as const, nails: circle(opening.nails), threadMm: .2 }; screen("One thread. Someone you love.", h("div", { class: "ways" }, loop("Choose a photo", pick), loop("Use my camera", camera, true)), note("Your photo stays on this device.")); void put({ path: opening.path } as Plan, w, true); }
  else { $("photo").onclick = pick; $("camera").onclick = camera; }
  const mine = shownAt, [last] = await savedBuilds().catch(() => []); if (mine !== shownAt) return;
  const row = h("div", { class: "row" }, last ? text(`Carry on with ${last.name || "your build"}`, () => make({ saved: last })) : null, text("I have a saved build", () => last ? builds() : restore()), roomy.matches && canDraw() ? text("See thread hang in the air", () => { location.href = "./air.html"; }) : null); panel.append(row); see.observe(row); lead();
}
const face = (s: Saved) => { const c = h("canvas", { "aria-hidden": "true" }); winderFor(s.plan, s.wish, c, 128).to(1e9); return c; };
/** Every build on this device. The ones with thread on them come first. */
async function builds() {
  step("builds"); const mine = ++asked, all = await savedBuilds().catch(() => []); if (mine !== asked) return; if (!all.length) return void restore();
  screen("Your builds", h("ul", { class: "builds" }, ...all.map(s => { const li = h("li", {}, h("button", { class: "build", type: "button", onclick: once(() => make({ saved: s })) }, face(s), h("b", {}, s.name || "My portrait"), h("span", {}, s.done ? `${count(s.done)} of ${count(s.finish)} lines wound` : "Not wound yet", `, ${new Date(s.touched).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`))), del = text("Delete", () => { if (del.textContent === "Delete") { del.textContent = "Delete for good?"; return; } void forgetBuild(s.id).then(() => { li.remove(); if (!panel.querySelector(".build")) backOr(home)(); }); }); li.append(del); return li; })), h("div", { class: "ways" }, loop("Open a saved file", restore)), h("div", { class: "row" }, text("Back", backOr(home))));
}
let asked = 0;
let chosen: (f: File) => void = begin;
function pick() { void warm().catch(() => {}); chosen = begin; file.value = ""; file.click(); }
file.onchange = () => { const f = file.files?.[0]; if (f) chosen(f); };
async function read(f: Blob) { try { return await createImageBitmap(f, { imageOrientation: "from-image" }); } catch { throw new Error("This photo could not be opened. Try a JPG or PNG."); } }
async function begin(f: Blob) { const mine = ++asked; try { const image = await read(f); if (mine !== asked) return; screen("Looking for them", note("One moment.")); const { faces, notes } = await readPhoto(image); if (mine !== asked) return; shot = { image, faces, notes, face: faces[0] ?? null, made: new Map(), crop: null }; faces.length > 1 ? who() : await choose(); } catch (e) { if (mine === asked) fail(e, pick); } }

// ---- which face ----
function who() { step("who"); const s = shot!; screen("Who is it?", h("div", { class: `picks people${s.faces.length > 4 ? " many" : ""}` }, ...s.faces.slice(0, 8).map((f, i) => { const c = h("canvas", { width: 160, height: 160 }), d = Math.max(f.width, f.height) * 1.35; c.getContext("2d")!.drawImage(s.image, f.x + f.width / 2 - d / 2, f.y + f.height / 2 - d / 2, d, d, 0, 0, 160, 160); return h("button", { class: "pick", type: "button", "aria-label": `Person ${i + 1}`, onclick: () => { if (s.face !== f) { s.face = f; s.crop = null; s.made = new Map(); } choose().catch(e => fail(e, pick)); } }, c); })), note(s.faces.length === 2 ? "Pick one. You can hide the other behind them later." : "Pick one.")); }

// ---- 2. choose ----
async function choose() {
  const s = shot!, made = s.made, size = (m: Made) => `${count(m.plan.path.length - 1)} lines, ${count(Math.round(length(m.plan, m.wish)))} metres of thread`, all = () => made.size === KINDS.length, mine = ++asked; step("choose");
  const near = made.size ? null : await frame(s.image, s.face, null); if (shot !== s || mine !== asked) return; if (near) s.crop = cropOf(near); if (!made.has(kind.key)) kind = KINDS[0]!; single = null;
  const advice = s.face ? s.face.notes?.[0] : s.notes[0], measure = note("\u00a0"); measure.dataset.say = "";
  const use = (k: Kind, wind: boolean) => { const m = made.get(k.key); if (!m) return; kind = k; wish = m.wish; plan = m.plan; s.crop = m.crop; say(size(m)); picks.forEach((b, i) => b.setAttribute("aria-pressed", String(KINDS[i] === k))); photoOver(m.wish.portrait); void put(m.plan, m.wish, wind); };
  const picks = KINDS.map(k => h("button", { class: `pick ${k.ground}`, type: "button", "aria-pressed": k === kind, disabled: true, onclick: () => use(k, true) }, h("canvas"), k.name)), ready = (i: number) => { const m = made.get(KINDS[i]!.key)!; picks[i]!.disabled = false; winderFor(m.plan, m.wish, picks[i]!.querySelector("canvas")!, 260).to(1e9); };
  screen(s.face ? "Which one is them?" : "Which one do you like?", h("div", { class: "picks" }, ...picks), measure, advice ? note(advice, "advice") : null, h("div", { class: "ways" }, loop("This one", fix)), h("div", { class: "row" }, compare(), text("Another photo", pick)));
  if (near) photoOver(near); KINDS.forEach((k, i) => { if (made.has(k.key)) ready(i); }); if (made.size) use(kind, false); if (all()) return;
  const add = (k: Kind, w: Wish, p: Plan) => { const m = { wish: w, plan: p, crop: cropOf(w.portrait) }; made.set(k.key, { ...m, first: m }); };
  const front = near ?? made.get(KINDS[0]!.key)!.wish.portrait, close = cropOf(front);
  for (const [i, k] of KINDS.entries()) { if (made.has(k.key)) continue;
    const portrait = k.wide && close ? await frame(s.image, s.face, wider(close)) : front, w = wishFor(k, portrait), p = await (i ? trials : engine).solve(w); if (shot !== s || s.made !== made || !p) return;
    add(k, w, p); if (panel.contains(picks[i]!)) { ready(i); if (!i) use(k, true); } }
  // the careful cut-out may arrive after the first portrait; use it if they are still here and have not chosen
  const first = made.get(KINDS[0]!.key)!, here = () => shot === s && s.made === made && panel.contains(picks[0]!) && wish === first.wish;
  if (await warm().catch(() => false) && here()) { const better = await frame(s.image, s.face, null); if (here() && better.grey.some((v, i) => Math.abs(v - front.grey[i]!) > 12)) { const w = wishFor(KINDS[0]!, better), p = await engine.solve(w); if (p && here()) { add(KINDS[0]!, w, p); ready(0); use(KINDS[0]!, false); } } }
}

// ---- 3. fix ----
const trim = (p: Plan, lines: number): Plan => lines < p.path.length - 1 ? { ...p, path: p.path.slice(0, lines + 1), stopped: "asked" } : p;
function fix() {
  if (!wish || !plan || !shot) return; step("fix"); if (plan.second && single) ({ wish, plan } = single); single = null;
  const s = shot, most = kind.lines, base = s.crop?.size ?? 1, marks: Uint8Array[] = [];
  /** Always solved for the most lines. The slider shows the first `limit` of them, and that is what is kept. */
  let full = plan, limit = plan.path.length - 1, mode: "rub" | "shift" = "rub", solving = 0, waiting = false, dirty = false, moving = 0; if (onBoard !== plan) void put(plan, wish, false);
  const slider = (name: string, min: number, max: number, step: number, value: number, words: (v: number) => string, change: (v: number) => void) => { const out = h("output", {}, words(value)), i = h("input", { type: "range", min, max, step, value, "aria-label": name, oninput: () => { change(+i.value); out.textContent = words(+i.value); }, onchange: () => settle() }); return Object.assign(h("label", { class: "slide" }, h("span", {}, name), out, i), { tell: () => { out.textContent = words(+i.value); } }); };
  async function again(w: Partial<Wish>) { const mine = wish = { ...wish!, ...w }; solving++; try { const p = await engine.solve({ ...mine, lines: most }); if (!p || mine !== wish) return; full = p; plan = onBoard = trim(p, limit); turn++; winder = winderFor(p, mine); winder.to(limit); lines.tell(); } finally { solving--; } }
  const hint = note(""); hint.dataset.say = "";
  const rub = text("Add detail", () => set("rub")), shift = text("Move photo", () => set("shift")), undo = text("Undo", () => { const c = marks.pop(); if (c) void again({ portrait: { grey: wish!.portrait.grey, care: c } }); undo.hidden = !marks.length; }); undo.hidden = true;
  const zoom = slider("Zoom", 0, 100, 1, 50, () => "", v => { if (s.crop) { const c = s.crop, z = base * 2 ** ((50 - v) / 50); s.crop = { x: c.x + (c.size - z) / 2, y: c.y + (c.size - z) / 2, size: z }; look(); } }), tone = slider("Contrast", 0, 2, .05, wish.contrast, v => v < .7 ? "soft" : v > 1.35 ? "strong" : "", v => void again({ contrast: v }));
  const lines = slider("Lines", 600, most, 50, plan.stopped === "asked" ? limit : most, v => count(Math.min(v, full.path.length - 1)), v => { limit = v; plan = onBoard = trim(full, v); turn++; winder.to(v); }); if (plan.stopped !== "asked") limit = most;
  /** While the photo moves, show the photo itself: thread takes a third of a second to follow. */
  function look() { photoOver(null); board.classList.add("photo"); clearTimeout(moving); moving = window.setTimeout(settle, 600); }
  function settle() { if (!moving) return; clearTimeout(moving); moving = 0; void reframe().then(() => { if (!moving) board.classList.remove("photo"); }); }
  async function reframe() { if (waiting) { dirty = true; return; } waiting = true; try { do { dirty = false; const p = await frame(s.image, s.face, s.crop).catch(() => null); if (p && wish) { photoOver(p); marks.length = 0; undo.hidden = true; await again({ portrait: p }); } } while (dirty); } finally { waiting = false; } }
  const say_ = { rub: "Rub the eyes or the smile for more thread.", shift: "Drag the photo inside the ring." };
  function set(m: "rub" | "shift") { mode = m; rub.setAttribute("aria-pressed", String(m === "rub")); shift.setAttribute("aria-pressed", String(m === "shift")); board.classList.toggle("rub", m === "rub"); board.classList.toggle("shift", m === "shift"); board.setAttribute("aria-label", m === "rub" ? "The portrait. Arrow keys move a mark, Space adds thread there." : "The portrait. Arrow keys move the photo."); spot.hidden = true; zoom.hidden = m === "rub"; tone.hidden = lines.hidden = m === "shift"; hint.textContent = say_[m]; undo.hidden = m !== "rub" || !marks.length; lead(); }
  const done = async () => { const here = shownAt; settle(); while (waiting || solving || moving) { await tick(); if (here !== shownAt) return; } plan = trim(full, limit); wish = { ...wish!, lines: plan.path.length - 1 }; const m = { wish, plan, crop: s.crop }; s.made.set(kind.key, { ...m, first: s.made.get(kind.key)?.first ?? m }); turn++; onBoard = plan; winder = winderFor(plan, wish); winder.to(winder.lines); keep(); };
  screen(s.face ? "More like them" : "Move it into the ring", h("div", { class: "row" }, rub, shift, undo), hint, lines, tone, zoom, h("div", { class: "ways" }, loop("Done", () => void done())), h("div", { class: "row" }, compare(), text("Start again", () => { const m = s.made.get(kind.key); if (m) { s.made.set(kind.key, { ...m.first, first: m.first }); ({ wish, plan } = m.first); s.crop = m.first.crop; photoOver(wish.portrait); void put(plan, wish, false); fix(); } })));
  leave = () => clearTimeout(moving);
  if (plan.stopped === "asked" && limit < most) void again({});
  let last: { x: number; y: number } | null = null; const at = (e: PointerEvent) => { const r = board.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  function mark(p: { x: number; y: number }) { const care = wish!.portrait.care.slice(), R = 15, cx = p.x * 256, cy = p.y * 256; for (let y = Math.max(0, cy - R | 0); y < Math.min(256, cy + R); y++) for (let x = Math.max(0, cx - R | 0); x < Math.min(256, cx + R); x++) { const d = Math.hypot(x - cx, y - cy) / R; if (d < 1) { const i = y * 256 + x; care[i] = Math.min(140, care[i]! + 22 * (1 - d * d)); } } void again({ portrait: { grey: wish!.portrait.grey, care } }); }
  const press = () => { marks.push(wish!.portrait.care.slice()); if (marks.length > 30) marks.shift(); undo.hidden = false; }, move = (dx: number, dy: number) => { if (s.crop) { s.crop = { ...s.crop, x: s.crop.x - dx * s.crop.size, y: s.crop.y - dy * s.crop.size }; look(); } };
  board.onpointerdown = e => { if (e.button) return; spot.hidden = true; board.setPointerCapture(e.pointerId); last = at(e); if (mode === "rub") { press(); mark(last); } };
  board.onpointermove = e => { if (!last) return; const p = at(e); if (mode === "rub") { if (Math.hypot(p.x - last.x, p.y - last.y) > .02) { mark(p); last = p; } } else { move(p.x - last.x, p.y - last.y); last = p; } };
  board.onpointerup = board.onpointercancel = () => { last = null; settle(); };
  // the same two jobs with keys
  const mine = { x: .5, y: .42 }; board.tabIndex = 0; board.setAttribute("role", "application");
  board.onkeydown = e => { const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]; if (mode === "shift") { if (d) { e.preventDefault(); move(d[0] * .02, d[1] * .02); } return; } if (d) { mine.x = Math.max(.08, Math.min(.92, mine.x + d[0] * .03)); mine.y = Math.max(.08, Math.min(.92, mine.y + d[1] * .03)); } else if (e.key === " " || e.key === "Enter") { if (!e.repeat) press(); mark(mine); } else return; e.preventDefault(); spot.hidden = false; spot.style.left = `${mine.x * 100}%`; spot.style.top = `${mine.y * 100}%`; };
  set(s.face ? "rub" : "shift");
}

// ---- 4. keep ----
function keep() {
  if (!wish || !plan) return; step("keep"); const w = wish, metres = Math.round(length(plan, w)), two = !!plan.second; if (onBoard !== plan) void put(plan, w, false); remember(); const n = winder.lines;
  screen(two ? "Two people. One ring." : "This is one thread", note(two ? `${count(n)} lines, in blue and yellow. In blue light, the second person appears.` : `${count(n)} lines, ${count(metres)} metres, never cut.`),
    two ? reveal() : null, h("div", { class: "ways" }, loop("Give it to someone", give), loop("Make it for real", () => make({ plan: plan!, wish: wish!, name: "My portrait" }), true), roomy.matches && canDraw() ? loop("See it on the wall", () => void hang(), true) : null),
    sorry ? note(sorry, "advice") : null, h("div", { class: "row" }, two ? (single ? text("Bring back one person", () => { ({ wish, plan } = single!); single = null; void put(plan!, wish!, true); keep(); }) : null) : text("Hide someone behind them", hide), shot ? text(two ? "Another photo" : "Change it", two ? pick : fix) : text("Choose another photo", pick))); sorry = "";
}
// ---- on the wall: laptops only, and loaded only when asked for ----
const roomy = matchMedia("(min-width: 900px) and (min-height: 560px)"), NO_WALL = "This browser could not draw the wall. Your portrait is safe."; let sorry = "";
async function hang() {
  const mine = shownAt, p = plan!, w = wish!, page = $("open"), bare = (on: boolean) => { page.classList.toggle("bare", on); page.inert = on; };
  try {
    const { openWall } = await import("./wall/index.ts"); if (mine !== shownAt) return; turn++; if (winder.done < winder.lines) winder.to(winder.lines); const blue = winder.secret > .5;
    const wall = openWall({ plan: p, wish: w, from: () => board.getBoundingClientRect(), blue, still, covered: () => { bare(true); winder.secret = 0; winder.show(); }, uncovered: () => bare(false), leave: () => history.back(), lost: () => { sorry = NO_WALL; history.back(); }, save: b => save(fileOf(b, "on-the-wall")) });
    step("wall"); maker = wall;
  } catch (e) { console.error(e); bare(false); if (mine === shownAt) { sorry = NO_WALL; keep(); } }
}
/** Metres of thread on the board. */
function length(p: Plan, w: Wish) { const one = (a: number[]) => { let d = 0; for (let i = 1; i < a.length; i++) { const u = w.nails[a[i - 1]!]!, v = w.nails[a[i]!]!; d += Math.hypot(u[0] - v[0], u[1] - v[1]); } return d; }; return (one(p.path) + (p.second ? one(p.second.path) : 0)) * w.boardMm / 1000; }
function reveal() { const b = text("Show who is hidden", () => { const on = b.getAttribute("aria-pressed") !== "true", from = winder.secret; b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "Back to daylight" : "Show who is hidden"; turn++; void play(500, k => { winder.secret = from + ((on ? 1 : 0) - from) * smooth(k); winder.show(); }); }); b.setAttribute("aria-pressed", "false"); return h("div", { class: "row" }, b); }

// ---- the hidden person ----
function hide() {
  step("hide"); if (plan!.second && single) ({ wish, plan } = single); const one = { wish: wish!, plan: plan! }; if (onBoard !== plan) void put(plan!, wish!, false);
  const others = shot?.faces.filter(f => f !== shot!.face) ?? [], go = async (from: () => Promise<Portrait>) => { try { screen("Winding them in", note("Blue for the person everyone sees. Yellow for the one behind.")); const mine = ++asked, portrait = await from(); if (mine !== asked) return; single = one; wish = { ...one.wish, ground: "light", hidden: portrait, ...PAIR }; if (await solve(true)) keep(); } catch (e) { fail(e, hide); } };
  const bring = () => { void warm().catch(() => {}); chosen = f => go(async () => { const image = await read(f), { faces } = await readPhoto(image); if (!faces.length) throw new Error("I can't find a face in that photo. Try one where they look at the camera."); return frame(image, faces[0]!, null); }); file.value = ""; file.click(); };
  screen("Hide someone behind them", note("The ring shows one person. In blue light, someone else appears. On a wall, that means blue thread, yellow thread and a blue light or filter. We have only tried this on screen, not with real thread."), h("div", { class: "ways" }, others.length ? loop("The other person in this photo", () => go(() => frame(shot!.image, others[0]!, null))) : loop("Choose their photo", bring), ...(others.length ? [loop("Another photo", bring, true)] : [])), h("div", { class: "row" }, text("Back", backOr(keep))));
}

// ---- give ----
function give() {
  if (!wish || !plan) return; step("give"); const p = plan, w = wish, words = h("textarea", { maxlength: 140, placeholder: "For Amma, from all of us", "aria-label": "A few words to go with it" }); words.value = message; if (onBoard !== p) void put(p, w, false); const line = () => message = words.value.trim(), caption = () => line() || (p.second ? "Two people. One ring." : "One thread."), title = "one-thread";
  const run = async (what: string, job: (s: AbortSignal) => Promise<string | null>, stopper?: HTMLButtonElement) => { const stop = new AbortController(), buttons = [...panel.querySelectorAll("button")], was = stopper && { words: stopper.textContent, go: stopper.onclick }; line(); buttons.forEach(b => b.disabled = b !== stopper); if (stopper) { stopper.textContent = "Stop"; stopper.onclick = () => stop.abort(); } say(what); leave = () => stop.abort(); try { const r = await job(stop.signal); if (r !== null) say(r); } catch (e) { if ((e as Error).name === "AbortError") say("Stopped."); else { console.error(e); say((e as Error).message || "That didn't work."); } } finally { buttons.forEach(b => b.disabled = false); if (stopper && was) { stopper.textContent = was.words; stopper.onclick = was.go; } } };
  /** A phone gets a fresh button to tap, because its share sheet only opens straight from a tap. Anything else saves at once. */
  const hand = (b: Blob, what: string) => { const f = fileOf(b, title), kept = () => { save(f); return `Saved the ${what} to your downloads.`; }; if (!canSend(f)) return kept(); const said = note("Send it to their chat, or keep it on your phone."); said.dataset.say = ""; screen(`Your ${what} is ready`, said, h("div", { class: "ways" }, loop("Send it", () => void send(f).then(ok => { if (ok) say("Sent."); }, e => say((e as Error).message))), loop("Save it", () => say(kept()), true)), h("div", { class: "row" }, text("Back", give))); return null; };
  const status = note("The film shows the thread winding into them. It takes about 10 seconds to record."); status.dataset.say = "";
  const reel: HTMLButtonElement = loop("Make the film", () => run("Recording", async s => { turn++; const b = await film(winder, caption(), p.second ? "And someone behind them." : null, k => say(`Recording, ${Math.round(k * 100)}%`), s); leave = null; return hand(b, "film"); }, reel));
  screen("Give it to someone", words, h("div", { class: "ways" }, canFilm() ? reel : loop("Save the picture", still1), ...(canFilm() ? [loop("Save the picture", still1, true)] : [])), status,
    h("div", { class: "row" }, text("Copy a link that unwraps itself", () => run("", async () => { const url = location.href.split("#")[0] + wrap({ nails: w.nails.length, path: p.path, second: p.second, ground: w.ground, note: message }); await navigator.clipboard.writeText(url); return `Copied. The link is ${count(url.length)} letters long and holds the whole portrait, so some chat apps may cut it. ${location.protocol === "file:" || location.hostname === "127.0.0.1" ? "It only opens on this computer until the app is online." : ""}`; })), text("Back", backOr(keep))));
  function still1() { void run("", async () => { turn++; winder.secret = 0; winder.to(winder.lines); return hand(await picture(winder, caption()), "picture"); }); }
}
/** Someone opened a link: bare nails, and a thread waiting for them. */
function gift(g: Gift) {
  present = g;
  const w: Wish = { portrait: { grey: new Uint8Array(65536).fill(115), care: new Uint8Array(65536).fill(10) }, nails: circle(g.nails), ground: g.ground, threadMm: g.nails > 270 ? .12 : .2, boardMm: BOARD, lines: g.path.length - 1, contrast: 1 }, p: Plan = { path: g.path, second: g.second, stopped: "asked", ms: 0, engine: "blood" };
  const pull = async () => { screen("Keep looking"); const mine = ++turn; if (!await play(7000, k => winder.to(winder.lines * smooth(k)), mine)) return; history.replaceState(history.state, "", location.pathname + location.search);
    screen(g.note || "It's you", g.second ? note("Someone else is in there too.") : null, g.second ? reveal() : null, h("div", { class: "ways" }, loop("Make one for someone", pick)), h("div", { class: "row" }, text("Make this one for real", () => make({ plan: p, wish: w, name: "My portrait" })))); };
  turn++; board.dataset.ground = g.ground; onBoard = p; winder = winderFor(p, w); winder.to(0); screen("Someone made you this", note("It is one thread. Pull it."), h("div", { class: "ways" }, loop("Pull the thread", pull))); board.onclick = pull;
}

// ---- camera ----
async function camera() {
  step("camera"); const mine = ++asked;
  void warm().catch(() => {}); let stream: MediaStream; try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } } }); } catch { return screen("No camera", note("The browser did not let us use the camera. A photo works just as well."), h("div", { class: "ways" }, loop("Choose a photo", pick)), h("div", { class: "row" }, text("Try the camera again", camera))); }
  if (mine !== asked) return stream.getTracks().forEach(t => t.stop()); eye.srcObject = stream; await eye.play(); let on = true, seen = 0; const stop = () => { on = false; stream.getTracks().forEach(t => t.stop()); eye.srcObject = null; }, hint = note("Look at the camera. The thread is finding you."); hint.dataset.say = "";
  screen("Hold still", hint, h("div", { class: "ways" }, loop("Keep this one", async () => { const image = await createImageBitmap(eye), c = h("canvas", { width: image.width, height: image.height }), g = c.getContext("2d")!; g.translate(image.width, 0); g.scale(-1, 1); g.drawImage(image, 0, 0); stop(); const b = await new Promise<Blob | null>(ok => c.toBlob(ok, "image/jpeg", .95)); if (b) await begin(b); })), h("div", { class: "row" }, text("Choose a photo instead", pick), text("Back", backOr(home)))); leave = stop;
  board.dataset.ground = "light"; const nails = circle(NAILS);
  while (on) { const p = await live(eye).catch(() => null); if (!on) break; if (!p) { if (performance.now() - seen > 2500 && seen) say("I can't see a face. Move into the light."); await tick(); continue; } seen = performance.now(); say("Hold still and it gets sharper.");
    const w: Wish = { portrait: mirrored(p), nails, ground: "light", threadMm: .2, boardMm: BOARD, lines: 2200, contrast: 1 }, q = await engine.solve(w); if (on && q) { turn++; onBoard = q; winder = winderFor(q, w, shown, Math.min(640, size())); winder.to(winder.lines); } await tick(); }
}
function mirrored(p: Portrait): Portrait { const f = (a: Uint8Array) => { const o = new Uint8Array(a.length); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) o[y * 256 + x] = a[y * 256 + 255 - x]!; return o; }; return { grey: f(p.grey), care: f(p.care) }; }

// ---- make it for real ----
/** Opens the maker's side. A design that is already being wound carries on where it was. */
async function make(start: Parameters<typeof openMake>[1]) {
  const mine = ++asked; if ("plan" in start) { const id = originOf(start.plan), had = (await savedBuilds().catch(() => [])).find(b => b.origin === id); if (mine !== asked) return; if (had) start = { saved: had }; }
  enter(root => openMake(root, start, engine, back));
}
const restore = () => enter(root => bringBack(root, engine, back));
function enter(open: (root: HTMLElement) => { close(): void }) { leave?.(); leave = null; step("make"); $("open").hidden = true; $("make").hidden = false; maker = open($("make")); scrollTo(0, 0); }
/** Runs when the maker's side has closed, by its own button or by the phone's Back. */
function back() { $("make").hidden = true; $("make").replaceChildren(); $("open").hidden = false; floor.layout(); if (!maker) return; maker = null; backOr(home)(); }

// ---- begin ----
let calm = 0; function frameLoop() { if (!$("open").hidden && !maker) floor.draw(); if (!still) requestAnimationFrame(frameLoop); }
addEventListener("resize", () => { clearTimeout(calm); floor.layout(); floor.draw(); }); document.fonts.ready.then(() => { floor.layout(); floor.draw(); }); requestAnimationFrame(frameLoop);
if (still) new MutationObserver(() => requestAnimationFrame(() => { floor.layout(); floor.draw(); })).observe(panel, { childList: true, subtree: true });
else { addEventListener("pointermove", e => floor.point(e.pointerType !== "mouse" ? null : [e.clientX + scrollX, e.clientY + scrollY])); document.documentElement.addEventListener("pointerleave", () => floor.point(null)); }
document.addEventListener("paste", e => { const f = [...e.clipboardData?.files ?? []].find(f => f.type.startsWith("image/")); if (f) begin(f); }); addEventListener("dragover", e => e.preventDefault()); addEventListener("drop", e => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) begin(f); });
winder.to(winder.lines); const sent = unwrap(location.hash);
const left = history.state as { step?: Step; depth?: number } | null, stored = (() => { try { const t = sessionStorage.getItem("design"); return t ? unpack(t) as { wish: Wish; plan: Plan; single: typeof single; kind: string; message: string } : null; } catch { return null; } })();
if (stored) { ({ wish, plan, single, message } = stored); kind = KINDS.find(k => k.key === stored.kind) ?? kind; }
if (sent) { history.replaceState({ step: "gift", depth: 0 }, ""); gift(sent); } else if (fromPaper()) { history.replaceState({ step: "home", depth: 0 }, ""); restore(); }
else if (plan && left?.step && !["home", "camera", "builds"].includes(left.step)) { history.replaceState({ step: "keep", depth: left.depth ?? 0 }, ""); $("photo").onclick = pick; keep(); }
else { history.replaceState({ step: "home", depth: left?.depth ?? 0 }, ""); void home(true); if (location.hash.startsWith("#for=")) { panel.append(note("That link was cut short on its way, so the portrait in it is lost. Ask for the film or the picture instead.", "advice")); lead(); } if (!still) void (async () => { const mine = turn; await play(900, () => {}, mine) && await play(1200, k => winder.to(winder.lines * (1 - smooth(k))), mine) && await play(2900, k => winder.to(winder.lines * smooth(k)), mine); })(); }
