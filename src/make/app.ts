// One build, from the design on screen to the portrait on the wall. Holds the state, saves it, and moves between the screens.
import type { Engine, Plan } from "../engine/contract.ts";
import { boardMm, label, layNails, linesFor, metres, problem, secondsPerLine, type Board } from "./board.ts";
import { h, num, time, span } from "./dom.ts";
import { apart, glance, shows } from "./harm.ts";
import { correct, keepsWound, linesOf, woundSoFar, type Line } from "./lines.ts";
import { Picture } from "./picture.ts";
import { Shell, type View } from "./shell.ts";
import { keep, keepPlace, type Saved, type Stage } from "./store.ts";
import { Awake, Voice } from "./voice.ts";
import { setup } from "./screens/setup.ts";
import { paper } from "./screens/paper.ts";
import { check } from "./screens/check.ts";
import { safe } from "./screens/safe.ts";
import { Wind } from "./screens/wind.ts";
import { end } from "./screens/end.ts";

export type Change = { board?: Board; threadMm?: number; lines?: number };
export type Draft = { board: Board; threadMm: number; plan: Plan; lines: number };
const STAGES: [Stage, string][] = [["setup", "Set up"], ["template", "Template"], ["check", "Check"], ["safe", "Keep safe"], ["wind", "Wind"]];

export class Make {
  readonly shell: Shell; readonly voice: Voice; readonly awake = new Awake(); readonly wind: Wind; picture!: Picture; lines!: Line[]; saves = true; private drawn = ""; private closed = false; private later = 0; private width = 0; private shown: [number?, Plan?, number?, Make["nails"]?] = [];
  constructor(root: HTMLElement, public s: Saved, readonly engine: Engine, private gone: () => void) {
    this.shell = new Shell(root); this.wind = new Wind(this); this.voice = new Voice(w => this.wind.heard(w)); document.addEventListener("visibilitychange", this.hidden); addEventListener("pagehide", this.hidden); addEventListener("storage", this.other); addEventListener("resize", this.redraw);
    void navigator.storage?.persist?.().catch(() => {}); this.refresh(); this.go(s.stage); void this.save();
  }
  close() { if (this.closed) return; this.closed = true; void this.save(); clearTimeout(this.later); this.wind.close(); this.voice.close(); this.awake.close(); document.removeEventListener("visibilitychange", this.hidden); removeEventListener("pagehide", this.hidden); removeEventListener("storage", this.other); removeEventListener("resize", this.redraw); this.shell.close(); this.gone(); }

  // ---- facts
  get n() { return this.s.board.count; }
  get nails() { return this.s.wish.nails; }
  get dark() { return this.s.wish.ground === "dark"; }
  get two() { return !!this.s.plan.second; }
  get thin() { return this.s.wish.threadMm / this.s.wish.boardMm; }
  get who() { return this.s.name || "your portrait"; }
  say(i: number) { return label(i, this.n); }
  /** Metres from one line to another, along the real board. */
  length(from: number, to: number, colour?: string) { const k = this.s.wish.boardMm / 1000; let sum = 0; for (let i = from; i < to; i++) { const l = this.lines[i]!; if (colour && l.colour !== colour) continue; const a = this.nails[l.from]!, b = this.nails[l.to]!; sum += Math.hypot(a[0] - b[0], a[1] - b[1]); } return sum * k; }
  /** This person's own seconds for a line, once there are enough to go by. */
  get own() { const p = this.s.pace; return p.length < 12 ? null : p.reduce((a, b) => a + b) / p.length; }
  left(lines: number) { const own = this.own; if (own) return `about ${time(own * lines)}`; const [a, b] = secondsPerLine(this.s.board.ringMm); return span(a * lines, b * lines); }

  // ---- saving
  /** After every line. The place is on the device before the next tap. */
  place() { this.s.touched = Date.now(); const quick = keepPlace(this.s); clearTimeout(this.later); if (!quick || this.s.done % 10 === 0) void this.save(); else this.later = window.setTimeout(() => void this.save(), 1500); }
  /** A build is put away from the first step after set-up. Before that it is only a look round. */
  async save() { clearTimeout(this.later); if (this.s.stage === "setup" && !this.s.done) return true; this.s.touched = Date.now(); this.saves = await keep(this.s); return this.saves; }
  private hidden = () => { if (document.visibilityState === "hidden") { void this.save(); this.wind.rest(); } };
  /** The same build open in another tab: follow it, so that neither writes over the other. */
  private other = (e: StorageEvent) => { if (e.key !== `make.at.${this.s.id}` || !e.newValue) return; try { const [done, touched] = JSON.parse(e.newValue) as [number, number]; if (touched > this.s.touched && done !== this.s.done && done <= this.s.finish) { this.s.done = done; this.s.touched = touched; if (this.shell.el.dataset.view === "wind") this.wind.show(); } } catch { /* not ours */ } };

  // ---- the picture on the board
  refresh() { this.lines = linesOf(this.s.plan); this.shell.el.dataset.ground = this.dark ? "dark" : "light"; this.drawn = ""; this.draw(); }
  /** Shows the first `n` lines, by default as many as are wound. */
  draw(n = this.s.stage === "wind" ? this.s.done : this.s.finish, plan: Plan = this.s.plan, thin = this.thin, nails = this.nails) {
    this.shown = [n, plan, thin, nails]; this.width = this.shell.board.clientWidth; const size = Math.max(320, Math.min(1000, Math.round((this.shell.board.clientWidth || 320) * Math.min(2, devicePixelRatio || 1)))), key = `${size} ${thin} ${plan.path.length} ${this.s.rev}`; if (plan !== this.s.plan || nails !== this.nails) { new Picture(this.shell.canvas, nails, plan, thin, this.dark, size).to(n); this.drawn = ""; }
    else { if (key !== this.drawn) { this.picture = new Picture(this.shell.canvas, nails, plan, thin, this.dark, size); this.drawn = key; } this.picture.to(n); } this.shell.canvas.setAttribute("aria-label", n >= this.s.finish ? `${this.who}, finished: ${num(n)} lines` : `${this.who} with ${num(n)} of ${num(this.s.finish)} lines wound`);
  }
  /** After a change of size, exactly the same picture again: a phone also resizes when its address bar slides away. */
  private redraw = () => { if (this.shell.board.clientWidth !== this.width) this.draw(...this.shown); };

  // ---- planning again
  /** A new plan for the board as it is, with every wound line kept. Nothing changes until `accept`. */
  async plan(c: Change): Promise<{ draft: Draft } | { why: string } | null> {
    const s = this.s, board = c.board ?? s.board, threadMm = c.threadMm ?? s.wish.threadMm, lines = Math.max(s.done, c.lines ?? s.wish.lines), why = problem(board, threadMm, Math.max(300, lines)); if (why) return { why };
    let base = s.plan; if (board.count !== this.n) { const wound = linesOf(base).slice(0, s.done), top = Math.max(0, ...wound.flatMap(l => [this.say(l.from), this.say(l.to)])); if (s.done && top > board.count) return { why: `Your lines so far use nail ${top}, so the board must have at least ${top}. Count again, or check the numbers.` }; const to = (p: number[]) => p.map(i => this.say(i) % board.count); base = { ...base, path: to(base.path), ...base.second && { second: { ...base.second, path: to(base.second.path) } } }; }
    const wish = { ...s.wish, nails: layNails(board), boardMm: boardMm(board), threadMm, lines, ...woundSoFar(base, s.done) };
    try { const plan = await this.engine.solve(wish); if (!plan || this.closed) return null; if (!keepsWound(base, plan, s.done)) return { why: "The new plan didn't keep every line you have wound, so I threw it away. Your old plan is unchanged." }; return { draft: { board, threadMm, plan, lines } }; }
    catch { return { why: "Planning didn't work this time. Your old plan is unchanged, so you can carry on with it." }; }
  }
  accept(d: Draft) { const s = this.s; s.board = d.board; s.wish = { ...s.wish, nails: layNails(d.board), boardMm: boardMm(d.board), threadMm: d.threadMm, lines: d.lines }; s.plan = d.plan; s.finish = linesOf(d.plan).length; s.rev++; this.refresh(); if (!s.done) this.approve(); void this.save(); }
  usualLines(ringMm = this.s.board.ringMm, threadMm = this.s.wish.threadMm) { return linesFor(ringMm, threadMm, this.two); }
  /** Remembers the picture the person said yes to. */
  approve() { this.s.aim = glance(this.nails, this.lines.slice(0, this.s.finish), this.thin); }
  /** How far a set of lines ends up from the picture they said yes to. */
  off(lines: Line[], nails = this.nails, thin = this.thin) { this.s.aim ??= glance(this.nails, this.lines, this.thin); return apart(this.s.aim, glance(nails, lines, thin)); }
  /** Writes down a wrong nail for the line just wound. True when it would show from across a room. */
  wrong(i: number, nail: number) { const before = glance(this.nails, this.lines.slice(0, this.s.finish), this.thin); this.s.plan = correct(this.s.plan, i, nail); this.s.rev++; this.refresh(); return shows(apart(before, glance(this.nails, this.lines.slice(0, this.s.finish), this.thin))); }
  metresOf(path: number[]) { return metres(this.nails, path, this.s.wish.boardMm); }

  // ---- moving between screens
  private way(now: Stage) {
    if (now === "end") return this.shell.top.replaceChildren(h("button.m-leave", { type: "button", onclick: () => this.close() }, "Close")); const at = STAGES.findIndex(([k]) => k === now), reach = Math.max(at, STAGES.findIndex(([k]) => k === this.s.stage)); this.shell.top.replaceChildren(h("button.m-leave", { type: "button", onclick: () => this.close() }, "Close"), h("nav.m-way", { "aria-label": "Steps" }, h("ol", {}, ...STAGES.map(([k, say], i) => h("li", { class: i < at ? "past" : i === at ? "now" : "" }, h("button", { type: "button", disabled: i > reach, "aria-current": i === at ? "step" : null, onclick: () => i !== at && this.go(k) }, say))))));
  }
  show(v: View) { this.shell.show(v); }
  go(to: Stage) {
    const s = this.s; if (to === "wind" || to === "end" || s.stage !== "wind") s.stage = to; this.wind.rest(); this.awake.hold(to === "wind"); if (to !== "wind") { this.way(to); this.draw(s.done && to !== "end" && s.stage === "wind" ? s.done : s.finish); }
    if (to === "setup") setup(this); else if (to === "template") paper(this); else if (to === "check") check(this); else if (to === "safe") safe(this); else if (to === "wind") { if (!s.aim) this.approve(); this.wind.show(); } else end(this); void this.save();
  }
}
