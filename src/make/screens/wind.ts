// The player. The next nail, as big as the phone allows; the board as it should look; and one large thing to press.
import type { Make } from "../app.ts";
import { h, num, s as svg } from "../dom.ts";
import { clock, roundWay } from "../lines.ts";
import { loop, p, round } from "../shell.ts";
import { digits, type Word } from "../voice.ts";
import { help } from "./help.ts";
import { look } from "./look.ts";

const SAVE = 100, CHECK = 300, SITTING = 20 * 60;
export class Wind {
  /** Speaks each nail; and, when `calling`, moves on by itself. */
  talking = false; calling = false; private timer = 0; private last = 0; private carded = -1; private sat = 0; private rested = false; private near = "";
  constructor(private m: Make) { addEventListener("keydown", this.key); }
  close() { this.rest(); removeEventListener("keydown", this.key); }
  /** Stops calling, for example when the phone is put away. The place never runs on without the person. */
  rest() { clearTimeout(this.timer); this.timer = 0; this.last = 0; if (this.calling) { this.calling = false; this.m.voice.hush(); if (this.here) this.show(); } }
  private get here() { return this.m.shell.el.dataset.view === "wind"; }
  private get card(): "tie" | "swap" | null { const { m } = this, d = m.s.done; if (this.carded === d || d >= m.s.finish) return null; if (d === 0) return "tie"; return m.lines[d]!.colour !== m.lines[d - 1]!.colour ? "swap" : null; }
  /** Yellow has its own nail to start from. */
  private fresh(colour?: string) { return !this.m.lines.slice(0, this.m.s.done).some(l => l.colour === colour); }

  // ---- doing
  next = () => {
    const { m } = this, s = m.s; if (s.done >= s.finish) return m.go("end"); if (this.card) { this.carded = s.done; this.last = performance.now(); this.show(); this.speak(); this.again(); return; }
    const now = performance.now(), gap = this.last ? (now - this.last) / 1000 : 0; this.last = now; if (gap > 1.5 && gap < 45) { s.pace.push(gap); if (s.pace.length > 80) s.pace.shift(); s.seconds += gap; this.sat += gap; } else if (gap >= 45) s.seconds += 45;
    const day = new Date().toLocaleDateString("en-CA"); if (s.days.at(-1) !== day) s.days.push(day);
    s.done++; m.place(); navigator.vibrate?.(12); if (s.done >= s.finish) { this.rest(); m.voice.say("That was the last line."); return m.go("end"); }
    if (s.done === CHECK && !s.lookedAt300 && !s.measured) { s.lookedAt300 = true; const spoke = this.calling; this.rest(); if (spoke) m.voice.say("Stop for a moment. Compare your board with the picture."); return look(m, true); }
    this.show(); this.speak(); this.again();
  };
  back = () => { const { m } = this, s = m.s; if (this.carded === s.done && s.done === 0) { this.carded = -1; return this.show(); } if (!s.done) return; s.done--; this.carded = s.done; this.last = 0; m.place(); this.show(); this.speak(); this.again(); };
  repeat = () => this.speak(true);
  call = () => { const { m } = this; if (this.calling) { this.calling = false; clearTimeout(this.timer); m.voice.hush(); this.show(); return; } this.talking = this.calling = true; this.last = 0; m.voice.headset(`${m.who}, next nail`); this.show(); this.speak(); this.again(); };
  heard(w: Word | "press") { if (!this.here) return; if (w === "next") this.next(); else if (w === "back") this.back(); else if (w === "again") this.repeat(); else if (w === "stop") { if (this.calling) this.call(); } else if (w === "go") { if (!this.calling) this.call(); } else if (this.calling || this.rested) { this.rested = this.calling; this.call(); } else this.next(); }
  private again() { clearTimeout(this.timer); if (!this.calling || !this.here) return; const more = this.card ? 14 : this.m.s.done % SAVE === 0 && this.m.s.done ? 8 : 0; this.timer = window.setTimeout(this.next, (this.m.s.voice.every + more) * 1000); }
  private speak(always = false) {
    const { m } = this, s = m.s; if (!this.talking && !always) { m.shell.live.textContent = `Nail ${this.card ? "" : m.say(m.lines[s.done]!.to)}`; return; } const l = m.lines[s.done]!;
    if (this.card === "tie") return m.voice.say(`Tie the thread to nail ${digits(m.say(l.from))}.`); if (this.card === "swap") return m.voice.say(`Change to ${l.colour} thread. ${this.fresh(l.colour) ? "Tie it to" : "It is waiting on"} nail ${digits(m.say(l.from))}.`);
    m.voice.say(`${digits(m.say(l.to))}${s.voice.where ? `. ${clock(m.nails[l.to]!).words}` : ""}${s.done && s.done % SAVE === 0 ? `. First, a save point: go round nail ${digits(m.say(l.from))} twice more.` : ""}`);
  }
  private key = (e: KeyboardEvent) => {
    if (!this.here || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return; const on = e.target instanceof HTMLButtonElement && !e.target.dataset.next, k = e.key; if (on && (k === "Enter" || k === " ")) return; if (e.repeat && k !== "ArrowLeft") { if ([" ", "Enter", "ArrowRight"].includes(k)) e.preventDefault(); return; }
    const f = { " ": this.next, Enter: this.next, ArrowRight: this.next, PageDown: this.next, ArrowLeft: this.back, PageUp: this.back, Backspace: this.back, r: this.repeat, R: this.repeat, v: this.call, V: this.call }[k]; if (f) { e.preventDefault(); f(); }
  };

  // ---- showing
  // the buttons stay the same ones from line to line
  private go = h<HTMLButtonElement>("button.m-loop.m-next", { type: "button", "data-next": "1", onclick: () => this.next() }); private talk = h<HTMLButtonElement>("button.m-side", { type: "button", onclick: () => this.call() }); private undo = h<HTMLButtonElement>("button.m-side", { type: "button", onclick: () => this.back() }, icon("back"), h("span", {}, "Back")); private keys = h("div.m-keys", {}, this.undo, this.go, this.talk);
  private note() {
    const { m } = this, s = m.s, d = s.done, l = m.lines[d]!; if (d && d % SAVE === 0) return `Save point. Go round nail ${m.say(l.from)} twice more.${d === SAVE ? " If the thread ever snaps, it can't come loose past here." : ""}${this.sat > SITTING ? " A good place to stop for today." : ""}`;
    if (d >= s.finish * .4 && d < s.finish * .4 + 12) return "Step back and look. A face usually shows for the first time about now.";
    if (s.spool) { const left = s.spool.metres - m.length(s.spool.from, d) * 1.04; if (left < 12 && left > -8) return "This spool is nearly empty. When it ends, press Help, then “The thread ran out”."; } if (!m.saves) return "This browser isn't saving. Press Help and keep a file before you close it."; return "";
  }
  private tint(colour?: string) { return colour === "blue" ? "#2f5fe0" : colour === "yellow" ? "#f2c200" : "#fff8f0"; }
  /** How full the spool looks: what is left of the thread in hand. */
  private spool(at: HTMLElement) { const { m } = this, c = m.lines[Math.min(m.s.done, m.lines.length - 1)]!.colour, whole = m.length(0, m.s.finish, c); return { at, full: whole ? m.length(m.s.done, m.s.finish, c) / whole : 0, tint: this.tint(c) }; }
  show() {
    const { m } = this, s = m.s, d = Math.min(s.done, s.finish - 1), l = m.lines[d]!, card = this.card, count = m.say(l.to), from = m.say(l.from), after = m.lines.slice(d + 1, Math.min(d + 4, s.finish)), next = after.find(x => x.colour === l.colour), way = next ? roundWay(m.nails[l.from]!, m.nails[l.to]!, m.nails[next.to]!) : "clockwise", place = clock(m.nails[l.to]!); m.draw(s.done);
    m.shell.top.replaceChildren(h("button.m-leave", { type: "button", onclick: () => m.close() }, "Close"), h("p.m-count", {}, h("b", {}, num(s.done + 1)), ` of ${num(s.finish)}`), h("button.m-leave", { type: "button", onclick: () => { this.rest(); help(m); } }, "Help"));
    const go = this.go; go.textContent = card === "tie" ? "Tied on" : card === "swap" ? "Changed" : "Next"; const spool = h("div.m-spool", { "aria-hidden": "true" }), rest = m.length(s.done, s.finish);
    const { talk, keys, undo } = this; talk.setAttribute("aria-pressed", String(this.calling)); talk.replaceChildren(icon(this.calling ? "pause" : "speak"), h("span", {}, this.calling ? "Pause" : "Voice")); undo.disabled = !s.done && this.carded !== 0;
    const words = card ? "" : this.note(), swatch = l.colour && h("p.m-colour", { "data-colour": l.colour }, `${l.colour === "blue" ? "Blue" : "Yellow"} thread`), old = d ? m.lines[d - 1]! : null;
    const big = card === "tie" ? h("div.m-card", {}, h("h1", { tabindex: -1 }, `Tie the thread to nail ${from}`), swatch, p(`It is at the ${clock(m.nails[l.from]!).words}. Use a double knot and a dot of glue.`), p("A small arrow will show which way to go round each nail."), m.two && p("Two Faces has not been proven in real thread yet. If the first hundred lines look wrong to you, trust your eyes.")) : card === "swap" ? h("div.m-card", {}, h("h1", { tabindex: -1, "data-colour": l.colour }, `Change to ${l.colour}`), p(`Hook the ${old!.colour} spool round nail ${m.say(old!.to)} and leave it there. ${this.fresh(l.colour) ? `Tie the ${l.colour} thread to nail ${from}.` : `The ${l.colour} thread is waiting on nail ${from}.`}`)) :
      h("div.m-now", {}, swatch, h("p.m-from", {}, "From ", h("b", {}, from), " to"), h("button.m-num", { type: "button", "aria-label": `Nail ${count}. Say it again`, onclick: this.repeat }, `${count}`), h("p.m-where", {}, `${place.hour} o'clock, ${place.words}`, h("span", {}, turn(way), way)), words ? p(words, "m-note") : h("p.m-then", {}, after.length ? "Then " : "The last one", ...after.flatMap((x, i) => [i ? "  " : "", h("b", { "data-colour": x.colour !== l.colour ? x.colour : null }, m.say(x.to))])));
    const pace = this.calling && h("div.m-pace", { role: "group", "aria-label": "Pace" }, h("button", { type: "button", "aria-label": "Faster", onclick: () => this.every(-1) }, "−"), h("span", {}, `a nail every ${s.voice.every} s`), h("button", { type: "button", "aria-label": "Slower", onclick: () => this.every(1) }, "+"));
    const at = document.activeElement, held = !this.here || at === document.body || at instanceof HTMLElement && !!at.dataset.next, a = m.nails[l.from]!, b = m.nails[l.to]!, L = Math.hypot(a[0] - b[0], a[1] - b[1]) * 1000, moved = this.near !== `${d}${card}`; this.near = `${d}${card}`;
    const over = card ? [svg("circle", { class: "m-target", cx: a[0] * 1000, cy: a[1] * 1000, r: 22 })] : [svg("line", { class: "m-under", x1: a[0] * 1000, y1: a[1] * 1000, x2: b[0] * 1000, y2: b[1] * 1000 }), svg("line", { class: `m-thread${moved ? " draw" : ""}`, x1: a[0] * 1000, y1: a[1] * 1000, x2: b[0] * 1000, y2: b[1] * 1000, "stroke-dasharray": L, style: `--len:${L}`, "data-colour": l.colour ?? "" }), svg("circle", { class: "m-start", cx: a[0] * 1000, cy: a[1] * 1000, r: 12 }), svg("circle", { class: "m-target", cx: b[0] * 1000, cy: b[1] * 1000, r: 22 })], n = m.n, q = [1, 2, 3].map(i => Math.round(n * i / 4));
    m.shell.show({ name: "wind", go: [go], nail: card ? a : b, spool: this.spool(spool), over: [...round(m.nails, n, q), ...over], focus: go, body: [big, keys, h("div.m-foot", {}, spool, pace || h("p", {}, h("b", {}, `${num(Math.ceil(rest))} m`), ` still to wind, ${m.left(s.finish - s.done)}${m.own ? " at your pace" : ""}`))] });
    m.shell.panel.dataset.digits = `${`${count}`.length}`; if (held) go.focus({ preventScroll: true });
  }
  private every(by: number) { const v = this.m.s.voice; v.every = Math.max(4, Math.min(30, v.every + by)); void this.m.save(); this.show(); this.again(); }
}
/** Which way to hook round the nail, seen from above. */
const turn = (way: string) => svg("svg", { viewBox: "0 0 24 24", class: "m-turn", "aria-hidden": "true", ...way === "clockwise" ? {} : { style: "transform: scaleX(-1)" } }, svg("circle", { cx: 12, cy: 13, r: 2.4, class: "dot" }), svg("path", { d: "M4.5 15.5a8 8 0 1 1 14 2.2" }), svg("path", { d: "M21.6 13.4l-3.2 4.8-4.6-3" }));
const icon = (what: "back" | "speak" | "pause") => svg("svg", { viewBox: "0 0 24 24", class: "m-icon", "aria-hidden": "true" }, svg("path", { d: { back: "M15 5l-7 7 7 7", speak: "M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11", pause: "M8.5 5v14M15.5 5v14" }[what] }));
