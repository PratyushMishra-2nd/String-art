// The app's screens. The board never leaves: only the words beside it change, and the line is pulled to whatever comes next.
import type { Ground, Plan, Portrait, Wish } from "./engine/contract.ts";
import { startEngine } from "./engine/index.ts";
import { Floor } from "./floor.ts";
import { canFilm, canSend, film, named as fileOf, picture, save, send } from "./give.ts";
import { unwrap, wrap, type Gift } from "./link.ts";
import { bringBack, fromPaper, openMake, savedBuilds } from "./make/index.ts";
import opening from "./opening.json";
import { cropOf, frame, live, readPhoto, warm, type Crop, type Found } from "./photo/index.ts";
import { circle, Winder } from "./thread.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, board = $("board"), panel = $("panel"), over = $<HTMLCanvasElement>("photo-over"), eye = $<HTMLVideoElement>("eye"), file = $<HTMLInputElement>("file");
const BOARD = 510, NAILS = 240, LINES = 3000, count = (n: number) => n.toLocaleString("en-IN");
type Attrs = Record<string, unknown>;
/** Makes an element. Keys that start with "on" are handlers; the rest are attributes. */
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: (Node | string | null)[]): HTMLElementTagNameMap[K] { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (k.startsWith("on")) (e as any)[k] = v; else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : String(v)); e.append(...kids.filter(q => q !== null)); return e; }
const loop = (words: string, go: () => void, second = false) => h("button", { class: second ? "loop second" : "loop", type: "button", onclick: go }, words), text = (words: string, go: () => void) => h("button", { class: "text", type: "button", onclick: go }, words), note = (words: string, extra = "") => h("p", { class: `note ${extra}` }, words);

// ---- the board ----
let shown = $<HTMLCanvasElement>("portrait"), winder = new Winder(shown, opening, size(), undefined, {}), turn = 0;
function size() { return Math.max(480, Math.min(1000, Math.round(board.clientWidth * Math.min(2, devicePixelRatio || 1)))); }
const smooth = (t: number) => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, tick = () => new Promise<number>(requestAnimationFrame);
/** Plays `each` from 0 to 1. Stops early, returning false, when something newer takes the board. */
async function play(ms: number, each: (k: number) => void, mine = turn) { const t0 = performance.now(); for (;;) { if (mine !== turn) return false; const k = still ? 1 : Math.min(1, (performance.now() - t0) / ms); each(k); if (k === 1) return true; await tick(); } }
function winderFor(plan: Plan, w: Pick<Wish, "ground" | "nails" | "threadMm">, canvas = shown, px = size()) { return new Winder(canvas, { nails: w.nails.length, path: plan.path }, px, px * w.threadMm / BOARD, { ground: w.ground, second: plan.second, at: w.nails }); }
/** Puts a plan on the board: at once while someone is changing it, or by unwinding the old thread and winding the new. */
async function put(plan: Plan, w: Pick<Wish, "ground" | "nails" | "threadMm">, wind: boolean) {
  const mine = ++turn, dark = w.ground === "dark" && !plan.second; if (wind && !still) { const from = winder.done; if (!await play(420, k => winder.to(from * (1 - k * k)), mine)) return; }
  board.dataset.ground = dark ? "dark" : "light"; winder = winderFor(plan, w); if (wind) { await play(2100, k => winder.to(winder.lines * smooth(k)), mine); } else winder.to(winder.lines);
}

// ---- the panel ----
const floor = new Floor($<HTMLCanvasElement>("floor"), board, [$("photo"), $("camera")], [panel.querySelector("h1")!, panel.querySelector(".note")!], still);
let leave: (() => void) | null = null;
/** Changes the words beside the board. The line goes round every `.loop`. */
function screen(title: string, ...kids: (Node | null)[]) { leave?.(); leave = null; board.classList.remove("rub", "shift", "photo"); board.onclick = null; board.onpointerdown = board.onpointermove = board.onpointerup = board.onpointercancel = null; const head = h("h2", { tabindex: "-1" }, title); panel.replaceChildren(head, ...kids.filter(k => k !== null)); lead(); head.focus({ preventScroll: true }); scrollTo({ top: 0 }); }
function lead() { floor.lead([...panel.querySelectorAll<HTMLElement>(".loop")], ([...panel.children] as HTMLElement[]).filter(e => !e.classList.contains("ways"))); }
const say = (words: string) => { const p = panel.querySelector<HTMLElement>("[data-say]"); if (!p || p.textContent === words) return; const first = panel.querySelector(".loop"), y = first?.getBoundingClientRect().top; p.textContent = words; if (first && Math.abs(first.getBoundingClientRect().top - y!) > .5) floor.layout(); };

// ---- the design ----
type Kind = { key: string; name: string; ground: Ground; wide?: boolean; nails: number; threadMm: number; lines: number };
const KINDS: Kind[] = [
  { key: "light", name: "Close up", ground: "light", nails: NAILS, threadMm: .2, lines: LINES },
  { key: "wide", name: "Further back", ground: "light", wide: true, nails: NAILS, threadMm: .2, lines: LINES }, { key: "fine", name: "Fine thread", ground: "light", nails: 300, threadMm: .12, lines: 6000 } ];
type Shot = { image: ImageBitmap; face: Found | null; faces: Found[]; notes: string[]; crop: Crop | null };
let shot: Shot | null = null, kind = KINDS[0]!, wish: Wish | null = null, plan: Plan | null = null, hidden: { portrait: Portrait } | null = null, named = "";
const engine = startEngine(), trials = startEngine();
const wishFor = (k: Kind, portrait: Portrait): Wish => ({ portrait, nails: circle(k.nails), ground: k.ground, threadMm: k.threadMm, boardMm: BOARD, lines: k.lines, contrast: 1 });
const wider = (c: Crop): Crop => ({ x: c.x - c.size * .2, y: c.y - c.size * .13, size: c.size * 1.4 });
/** Solves the wish as it is now. While one is being solved, only the newest waits. */
async function solve(wind = false) { const w = wish; if (!w) return; const p = await engine.solve(w); if (!p || w !== wish) return; plan = p; await put(p, w, wind); return p; }
/** Draws the photo in the board's place, for "hold to see the photo". */
function photoOver(p: Portrait | null) { const g = over.getContext("2d")!; if (!shot) return; const c = p && cropOf(p) || shot.crop; over.width = over.height = 640; if (c) { g.fillStyle = "#777"; g.fillRect(0, 0, 640, 640); g.drawImage(shot.image, c.x, c.y, c.size, c.size, 0, 0, 640, 640); } }
const compare = () => { const b = h("button", { class: "text", type: "button" }, "Hold to see the photo"), on = () => board.classList.add("photo"), off = () => board.classList.remove("photo"); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); on(); }; b.onpointerup = b.onpointercancel = b.onblur = off; b.onkeydown = e => { if (e.key === " " || e.key === "Enter") on(); }; b.onkeyup = off; b.oncontextmenu = e => e.preventDefault(); return b; };
const fail = (e: unknown, back: () => void) => { console.error(e); screen("That didn't work", note((e as Error)?.message || "Something went wrong."), h("div", { class: "ways" }, loop("Try again", back))); };

// ---- 1. open ----
async function home(first = false) {
  if (!first) { shot = null; wish = null; plan = null; hidden = null; const w = { ground: "light" as const, nails: circle(opening.nails), threadMm: .2 }; screen("One thread. Someone you love.", h("div", { class: "ways" }, loop("Choose a photo", pick), loop("Use my camera", camera, true)), note("Your photo stays on this device.")); void put({ path: opening.path } as Plan, w, true); }
  else { $("photo").onclick = pick; $("camera").onclick = camera; }
  const saved = await savedBuilds().catch(() => []); if (panel.querySelector(".loop.second") && !shot) { panel.append(h("div", { class: "row" }, ...saved.slice(0, 2).map(s => text(`Carry on with ${(s as { name?: string }).name || "your build"}`, () => make({ saved: s }))), saved.length ? null : text("I have a saved build", () => { leave?.(); leave = null; $("open").hidden = true; $("make").hidden = false; bringBack($("make"), engine, back); }))); lead(); }
}
let chosen: (f: File) => void = begin;
function pick() { void warm().catch(() => {}); chosen = begin; file.value = ""; file.click(); }
file.onchange = () => { const f = file.files?.[0]; if (f) chosen(f); };
async function read(f: Blob) { try { return await createImageBitmap(f, { imageOrientation: "from-image" }); } catch { throw new Error("This photo could not be opened. Try a JPG or PNG."); } }
async function begin(f: Blob) { try { const image = await read(f); screen("Looking for them", note("One moment.")); const { faces, notes } = await readPhoto(image); shot = { image, faces, notes, face: faces[0] ?? null, crop: null }; faces.length > 1 ? who() : await choose(); } catch (e) { fail(e, pick); } }

// ---- which face ----
function who() { const s = shot!; screen("Who is it?", h("div", { class: `picks people${s.faces.length > 4 ? " many" : ""}` }, ...s.faces.slice(0, 8).map((f, i) => { const c = h("canvas", { width: 160, height: 160 }), d = Math.max(f.width, f.height) * 1.35; c.getContext("2d")!.drawImage(s.image, f.x + f.width / 2 - d / 2, f.y + f.height / 2 - d / 2, d, d, 0, 0, 160, 160); return h("button", { class: "pick", type: "button", "aria-label": `Person ${i + 1}`, onclick: () => { s.face = f; choose().catch(e => fail(e, pick)); } }, c); })), note(s.faces.length === 2 ? "Pick one. You can hide the other behind them later." : "Pick one.")); }

// ---- 2. choose ----
async function choose() {
  const s = shot!, near = await frame(s.image, s.face, s.crop); if (shot !== s) return; s.crop ??= cropOf(near); photoOver(near); kind = KINDS[0]!; hidden = null; wish = wishFor(kind, near);
  const advice = s.face ? s.face.notes?.[0] : s.notes[0], made = new Map<string, { wish: Wish; plan: Plan }>(), size = (m: { wish: Wish; plan: Plan }) => `${count(m.plan.path.length - 1)} lines, ${count(Math.round(length(m.plan, m.wish)))} metres of thread`, measure = note("\u00a0"); measure.dataset.say = "";
  const picks = KINDS.map(k => h("button", { class: `pick ${k.ground}`, type: "button", "aria-pressed": k === kind, disabled: true, onclick: () => { const m = made.get(k.key); if (!m) return; kind = k; wish = m.wish; plan = m.plan; say(size(m)); picks.forEach((b, i) => b.setAttribute("aria-pressed", String(KINDS[i] === k))); photoOver(m.wish.portrait); void put(m.plan, m.wish, true); } }, h("canvas"), k.name));
  screen(s.face ? "Which one is them?" : "Which one do you like?", h("div", { class: "picks" }, ...picks), measure, advice ? note(advice, "advice") : null, h("div", { class: "ways" }, loop("This one", fix)), h("div", { class: "row" }, compare(), text("Another photo", pick)));
  let first = true; for (const [i, k] of KINDS.entries()) {
    const portrait = k.wide && s.crop ? await frame(s.image, s.face, wider(s.crop)) : near, w = k === KINDS[0] ? wish! : wishFor(k, portrait), p = await (first ? engine : trials).solve(w); if (shot !== s || !p) return;
    made.set(k.key, { wish: w, plan: p }); picks[i]!.disabled = false; winderFor(p, w, picks[i]!.querySelector("canvas")!, 260).to(1e9); if (first) { first = false; plan = p; say(size({ wish: w, plan: p })); void put(p, w, true); } }
  // the careful cut-out may arrive after the first portrait; use it if they are still here and have not chosen
  if (await warm().catch(() => false) && shot === s && wish === made.get("light")?.wish && panel.contains(picks[0]!)) { const better = await frame(s.image, s.face, null); if (better.grey.some((v, i) => Math.abs(v - near.grey[i]!) > 12) && wish === made.get("light")?.wish) { const w = wishFor(kind, better), p = await engine.solve(w); if (p && panel.contains(picks[0]!) && wish === made.get("light")?.wish) { wish = w; plan = p; made.set("light", { wish: w, plan: p }); await put(p, w, false); } } }
}

// ---- 3. fix ----
function fix() {
  if (!wish || !plan || !shot) return; const s = shot, start = wish, most = kind.lines; let mode: "rub" | "shift" = "rub"; const marks: Uint8Array[] = [];
  const slider = (name: string, min: number, max: number, step: number, value: number, words: (v: number) => string, change: (v: number) => void) => { const out = h("output", {}, words(value)), i = h("input", { type: "range", min, max, step, value, "aria-label": name, oninput: () => { out.textContent = words(+i.value); change(+i.value); }, onchange: () => settle() }); return h("label", { class: "slide" }, h("span", {}, name), out, i); };
  const again = (w: Partial<Wish>) => { wish = { ...wish!, ...w }; void solve(); };
  const hint = note(""); hint.dataset.say = "";
  const rub = text("Add detail", () => set("rub")), shift = text("Move photo", () => set("shift")), undo = text("Undo", () => { const c = marks.pop(); if (c) again({ portrait: { grey: wish!.portrait.grey, care: c } }); undo.hidden = !marks.length; }); undo.hidden = true;
  const zoom = slider("Zoom", 0, 100, 1, 50, () => "", v => { if (s.crop) { const c = s.crop, z = base * 2 ** ((50 - v) / 50); s.crop = { x: c.x + (c.size - z) / 2, y: c.y + (c.size - z) / 2, size: z }; look(); } }), tone = slider("Contrast", 0, 2, .05, wish.contrast, v => v < .7 ? "soft" : v > 1.35 ? "strong" : "", v => again({ contrast: v }));
  const lines = slider("Lines", 600, most, 50, Math.min(most, plan.path.length - 1), v => count(v), v => { wish = { ...wish!, lines: v }; plan = { ...full, path: full.path.slice(0, v + 1) }; turn++; winder.to(v); }); let full = plan, base = s.crop?.size ?? 1, waiting = false, dirty = false;
  if (kind.wide) { s.crop = wider(s.crop!); base = s.crop.size; }
  /** While the photo moves, show the photo itself: thread takes a third of a second to follow. */
  let moving = 0; function look() { photoOver(null); board.classList.add("photo"); clearTimeout(moving); moving = window.setTimeout(settle, 600); }
  function settle() { if (!moving) return; clearTimeout(moving); moving = 0; void reframe().then(() => { if (!moving) board.classList.remove("photo"); }); }
  async function reframe() { if (waiting) { dirty = true; return; } waiting = true; do { dirty = false; const p = await frame(s.image, s.face, s.crop).catch(() => null); if (p && wish) { photoOver(p); marks.length = 0; undo.hidden = true; again({ portrait: p, lines: most }); } } while (dirty); waiting = false; }
  function set(m: "rub" | "shift") { mode = m; rub.setAttribute("aria-pressed", String(m === "rub")); shift.setAttribute("aria-pressed", String(m === "shift")); board.classList.toggle("rub", m === "rub"); board.classList.toggle("shift", m === "shift"); zoom.hidden = m === "rub"; tone.hidden = lines.hidden = m === "shift"; hint.textContent = m === "rub" ? "Rub the eyes or the smile for more thread." : "Drag the photo inside the ring."; undo.hidden = m !== "rub" || !marks.length; lead(); }
  screen(s.face ? "More like them" : "Move it into the ring", h("div", { class: "row" }, rub, shift, undo), hint, lines, tone, zoom, h("div", { class: "ways" }, loop("Done", () => { wish = { ...wish!, lines: plan!.path.length - 1 }; keep(); })), h("div", { class: "row" }, compare(), text("Start again", () => { wish = start; choose().catch(e => fail(e, pick)); })));
  // a solve in this screen always asks for the most lines, so the lines slider only ever shows fewer of the same list
  const solved = engine.solve; engine.solve = async w => { const p = await solved({ ...w, lines: most }); if (!p) return p; full = p; const v = +lines.querySelector("input")!.value; return { ...p, path: p.path.slice(0, v + 1) }; }; leave = () => { engine.solve = solved; };
  if (full.path.length - 1 < most && plan.stopped === "asked") again({});
  let last: { x: number; y: number } | null = null; const at = (e: PointerEvent) => { const r = board.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  function mark(p: { x: number; y: number }) { const care = wish!.portrait.care.slice(), R = 15, cx = p.x * 256, cy = p.y * 256; for (let y = Math.max(0, cy - R | 0); y < Math.min(256, cy + R); y++) for (let x = Math.max(0, cx - R | 0); x < Math.min(256, cx + R); x++) { const d = Math.hypot(x - cx, y - cy) / R; if (d < 1) { const i = y * 256 + x; care[i] = Math.min(140, care[i]! + 22 * (1 - d * d)); } } again({ portrait: { grey: wish!.portrait.grey, care } }); }
  board.onpointerdown = e => { if (e.button) return; board.setPointerCapture(e.pointerId); last = at(e); if (mode === "rub") { marks.push(wish!.portrait.care.slice()); if (marks.length > 30) marks.shift(); undo.hidden = false; mark(last); } };
  board.onpointermove = e => { if (!last) return; const p = at(e); if (mode === "rub") { if (Math.hypot(p.x - last.x, p.y - last.y) > .02) { mark(p); last = p; } } else if (s.crop) { s.crop = { ...s.crop, x: s.crop.x - (p.x - last.x) * s.crop.size, y: s.crop.y - (p.y - last.y) * s.crop.size }; last = p; look(); } };
  board.onpointerup = board.onpointercancel = () => { last = null; settle(); }; set(s.face ? "rub" : "shift");
}

// ---- 4. keep ----
function keep() {
  if (!wish || !plan) return; const w = wish, metres = Math.round(length(plan, w)), two = !!plan.second;
  screen(two ? "Two people. One ring." : "This is one thread", note(two ? `${count(winder.lines)} lines, in blue and yellow. In blue light, the second person appears.` : `${count(winder.lines)} lines, ${count(metres)} metres, never cut.`),
    two ? reveal() : null, h("div", { class: "ways" }, loop("Give it to someone", give), loop("Make it for real", () => make({ plan: plan!, wish: wish!, name: named || "My portrait" }), true)),
    h("div", { class: "row" }, two ? text("Bring back one person", () => { hidden = null; wish = { ...w, hidden: undefined, lines: kind.lines }; void solve(true).then(keep); }) : text("Hide someone behind them", hide), shot ? text(two ? "Another photo" : "Change it", two ? pick : fix) : text("Make your own", pick)));
}
/** Metres of thread on the board. */
function length(p: Plan, w: Wish) { const one = (a: number[]) => { let d = 0; for (let i = 1; i < a.length; i++) { const u = w.nails[a[i - 1]!]!, v = w.nails[a[i]!]!; d += Math.hypot(u[0] - v[0], u[1] - v[1]); } return d; }; return (one(p.path) + (p.second ? one(p.second.path) : 0)) * w.boardMm / 1000; }
function reveal() { const b = text("Show who is hidden", () => { const on = b.getAttribute("aria-pressed") !== "true", from = winder.secret; b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "Back to daylight" : "Show who is hidden"; turn++; void play(500, k => { winder.secret = from + ((on ? 1 : 0) - from) * smooth(k); winder.show(); }); }); b.setAttribute("aria-pressed", "false"); return h("div", { class: "row" }, b); }

// ---- the hidden person ----
function hide() {
  const others = shot?.faces.filter(f => f !== shot!.face) ?? [], go = async (from: () => Promise<Portrait>) => { try { screen("Winding them in", note("Blue for the person everyone sees. Yellow for the one behind.")); const portrait = await from(); hidden = { portrait }; wish = { ...wish!, ground: "light", hidden: portrait, lines: 4000, nails: circle(NAILS), threadMm: .2 }; if (await solve(true)) keep(); } catch (e) { fail(e, hide); } };
  const bring = () => { void warm().catch(() => {}); chosen = f => go(async () => { const image = await read(f), { faces } = await readPhoto(image); if (!faces.length) throw new Error("I can't find a face in that photo. Try one where they look at the camera."); return frame(image, faces[0]!, null); }); file.value = ""; file.click(); };
  screen("Hide someone behind them", note("The ring shows one person. In blue light, someone else appears. On a wall, that means blue thread, yellow thread and a blue light or filter. We have only tried this on screen, not with real thread."), h("div", { class: "ways" }, others.length ? loop("The other person in this photo", () => go(() => frame(shot!.image, others[0]!, null))) : loop("Choose their photo", bring), ...(others.length ? [loop("Another photo", bring, true)] : [])), h("div", { class: "row" }, text("Back", keep)));
}

// ---- give ----
function give() {
  if (!wish || !plan) return; const p = plan, w = wish, words = h("textarea", { maxlength: 140, placeholder: "For Amma, from all of us", "aria-label": "A few words to go with it" }); words.value = named; const line = () => named = words.value.trim(), caption = () => line() || (p.second ? "Two people. One ring." : "One thread."), title = "one-thread";
  const run = async (what: string, job: (s: AbortSignal) => Promise<string | null>) => { const stop = new AbortController(), buttons = [...panel.querySelectorAll("button")]; line(); buttons.forEach(b => b.disabled = true); say(what); leave = () => stop.abort(); try { const r = await job(stop.signal); if (r !== null) say(r); } catch (e) { if ((e as Error).name !== "AbortError") { console.error(e); say((e as Error).message || "That didn't work."); } } finally { buttons.forEach(b => b.disabled = false); } };
  /** A phone gets a fresh button to tap, because its share sheet only opens straight from a tap. Anything else saves at once. */
  const hand = (b: Blob, what: string) => { const f = fileOf(b, title), kept = () => { save(f); return `Saved the ${what} to your downloads.`; }; if (!canSend(f)) return kept(); const said = note("Send it to their chat, or keep it on your phone."); said.dataset.say = ""; screen(`Your ${what} is ready`, said, h("div", { class: "ways" }, loop("Send it", () => void send(f).then(ok => { if (ok) say("Sent."); }, e => say((e as Error).message))), loop("Save it", () => say(kept()), true)), h("div", { class: "row" }, text("Back", give))); return null; };
  const status = note("The film shows the thread winding into them. It takes about 10 seconds to record."); status.dataset.say = "";
  screen("Give it to someone", words, h("div", { class: "ways" }, canFilm() ? loop("Make the film", () => run("Recording", async s => { turn++; const b = await film(winder, caption(), p.second ? "And someone behind them." : null, k => say(`Recording, ${Math.round(k * 100)}%`), s); leave = null; return hand(b, "film"); })) : loop("Save the picture", still1), ...(canFilm() ? [loop("Save the picture", still1, true)] : [])), status,
    h("div", { class: "row" }, text("Copy a link that unwraps itself", () => run("", async () => { const url = location.href.split("#")[0] + wrap({ nails: w.nails.length, path: p.path, second: p.second, ground: w.ground, note: named }); await navigator.clipboard.writeText(url); return `Copied. The link is ${count(url.length)} letters long and holds the whole portrait, so some chat apps may cut it. ${location.protocol === "file:" || location.hostname === "127.0.0.1" ? "It only opens on this computer until the app is online." : ""}`; })), text("Back", keep)));
  function still1() { void run("", async () => { turn++; winder.secret = 0; winder.to(winder.lines); return hand(await picture(winder, caption()), "picture"); }); }
}
/** Someone opened a link: bare nails, and a thread waiting for them. */
function gift(g: Gift) {
  const w: Wish = { portrait: { grey: new Uint8Array(65536).fill(115), care: new Uint8Array(65536).fill(10) }, nails: circle(g.nails), ground: g.ground, threadMm: g.nails > 270 ? .12 : .2, boardMm: BOARD, lines: g.path.length - 1, contrast: 1 }, p: Plan = { path: g.path, second: g.second, stopped: "asked", ms: 0, engine: "blood" };
  const pull = async () => { screen("Keep looking"); const mine = ++turn; if (!await play(7000, k => winder.to(winder.lines * smooth(k)), mine)) return; history.replaceState(null, "", location.pathname + location.search);
    screen(g.note || "It's you", g.second ? note("Someone else is in there too.") : null, g.second ? reveal() : null, h("div", { class: "ways" }, loop("Make one for someone", pick)), h("div", { class: "row" }, text("Make this one for real", () => make({ plan: p, wish: w, name: g.note.slice(0, 40) || "My portrait" })))); };
  turn++; board.dataset.ground = g.ground; winder = winderFor(p, w); winder.to(0); shot = null; screen("Someone made you this", note("It is one thread. Pull it."), h("div", { class: "ways" }, loop("Pull the thread", pull))); board.onclick = pull;
}

// ---- camera ----
async function camera() {
  void warm().catch(() => {}); let stream: MediaStream; try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } } }); } catch { return screen("No camera", note("The browser did not let us use the camera. A photo works just as well."), h("div", { class: "ways" }, loop("Choose a photo", pick)), h("div", { class: "row" }, text("Try the camera again", camera))); }
  eye.srcObject = stream; await eye.play(); let on = true, seen = 0; const stop = () => { on = false; stream.getTracks().forEach(t => t.stop()); eye.srcObject = null; }, hint = note("Look at the camera. The thread is finding you."); hint.dataset.say = "";
  screen("Hold still", hint, h("div", { class: "ways" }, loop("Keep this one", async () => { const image = await createImageBitmap(eye), c = h("canvas", { width: image.width, height: image.height }), g = c.getContext("2d")!; g.translate(image.width, 0); g.scale(-1, 1); g.drawImage(image, 0, 0); stop(); const b = await new Promise<Blob | null>(ok => c.toBlob(ok, "image/jpeg", .95)); if (b) await begin(b); })), h("div", { class: "row" }, text("Choose a photo instead", pick), text("Back", () => home()))); leave = stop;
  board.dataset.ground = "light"; const nails = circle(NAILS);
  while (on) { const p = await live(eye).catch(() => null); if (!on) break; if (!p) { if (performance.now() - seen > 2500 && seen) say("I can't see a face. Move into the light."); await tick(); continue; } seen = performance.now(); say("Hold still and it gets sharper.");
    const w: Wish = { portrait: mirrored(p), nails, ground: "light", threadMm: .2, boardMm: BOARD, lines: 2200, contrast: 1 }, q = await engine.solve(w); if (on && q) { turn++; winder = winderFor(q, w, shown, Math.min(640, size())); winder.to(winder.lines); } await tick(); }
}
function mirrored(p: Portrait): Portrait { const f = (a: Uint8Array) => { const o = new Uint8Array(a.length); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) o[y * 256 + x] = a[y * 256 + 255 - x]!; return o; }; return { grey: f(p.grey), care: f(p.care) }; }

// ---- make it for real ----
function make(start: Parameters<typeof openMake>[1]) { leave?.(); leave = null; const root = $("make"); $("open").hidden = true; root.hidden = false; openMake(root, start, engine, back); scrollTo(0, 0); }
function back() { $("make").hidden = true; $("make").replaceChildren(); $("open").hidden = false; floor.layout(); plan && wish ? keep() : void home(); }

// ---- begin ----
let calm = 0; function frameLoop() { if (!$("open").hidden) floor.draw(); if (!still) requestAnimationFrame(frameLoop); }
addEventListener("resize", () => { clearTimeout(calm); floor.layout(); floor.draw(); }); document.fonts.ready.then(() => { floor.layout(); floor.draw(); }); requestAnimationFrame(frameLoop);
if (still) new MutationObserver(() => requestAnimationFrame(() => { floor.layout(); floor.draw(); })).observe(panel, { childList: true, subtree: true });
else { addEventListener("pointermove", e => floor.point(e.pointerType !== "mouse" ? null : [e.clientX + scrollX, e.clientY + scrollY])); document.documentElement.addEventListener("pointerleave", () => floor.point(null)); }
document.addEventListener("paste", e => { const f = [...e.clipboardData?.files ?? []].find(f => f.type.startsWith("image/")); if (f) begin(f); }); addEventListener("dragover", e => e.preventDefault()); addEventListener("drop", e => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) begin(f); });
winder.to(winder.lines); const sent = unwrap(location.hash);
if (sent) gift(sent); else if (fromPaper()) { $("open").hidden = true; $("make").hidden = false; bringBack($("make"), engine, back); }
else { void home(true); if (location.hash.startsWith("#for=")) { panel.append(note("That link was cut short on its way, so the portrait in it is lost. Ask for the film or the picture instead.", "advice")); lead(); } if (!still) void (async () => { const mine = turn; await play(900, () => {}, mine) && await play(1200, k => winder.to(winder.lines * (1 - smooth(k))), mine) && await play(2900, k => winder.to(winder.lines * smooth(k)), mine); })(); }
