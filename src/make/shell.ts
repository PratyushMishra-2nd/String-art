// The frame every screen shares: the floor, the board, the words, and one line to what comes next.
import type { Nail } from "../engine/contract.ts";
import { h, s, still } from "./dom.ts";
import { Line, type Route } from "./line.ts";

export type View = {
  name: string; title?: string; body: (Node | null | false | undefined)[];
  /** What the line goes round, in order. The first is the thing to press next. */
  go: HTMLElement[]; nail?: Nail; spool?: Route["spool"];
  /** Drawn over the board, in thousandths of its width. */
  over?: Element[]; focus?: HTMLElement;
};
export class Shell {
  readonly el: HTMLElement; readonly canvas = h<HTMLCanvasElement>("canvas.m-picture", { role: "img" }); readonly over = s("svg", { class: "m-over", viewBox: "0 0 1000 1000", "aria-hidden": "true" }); readonly board = h("div.m-board", {}, this.canvas); readonly panel = h("section.m-panel"); readonly top = h("header.m-top"); readonly live = h("p.m-live", { "aria-live": "polite" });
  readonly line: Line; private see = new ResizeObserver(() => this.settle()); private said = new MutationObserver(() => this.settle()); private tick = 0; private route: Route = { stops: [] };
  constructor(readonly root: HTMLElement) {
    this.board.append(this.over); const floor = h<HTMLCanvasElement>("canvas.m-floor", { "aria-hidden": "true" }); this.el = h("div.make", {}, floor, this.top, this.board, this.panel, this.live); root.append(this.el);
    this.line = new Line(floor, this.el, this.board, () => this.el.querySelectorAll(".m-top > *, .m-panel h1, .m-panel h2, .m-panel p, .m-panel li, .m-panel dt, .m-panel dd, .m-panel button, .m-panel label, .m-panel input, .m-panel fieldset, .m-panel .m-spool, .m-panel summary, .m-panel canvas"), still());
    this.see.observe(this.el); this.see.observe(this.panel); this.said.observe(this.panel, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden", "open"] }); addEventListener("scroll", this.settle, { passive: true }); void document.fonts?.ready.then(this.settle);
  }
  close() { cancelAnimationFrame(this.tick); this.see.disconnect(); this.said.disconnect(); removeEventListener("scroll", this.settle); this.line.close(); this.el.remove(); }
  /** Measures again after anything moved. */
  settle = () => { this.tick ||= requestAnimationFrame(() => { this.tick = 0; this.label(); this.line.set(this.route); }); };
  private label() { this.over.style.setProperty("--px", `${1000 / (this.board.clientWidth || 1000)}`); }
  show(v: View) {
    // What is still the same stays in the page, so a button under the pointer does not flash.
    const fresh = this.el.dataset.view !== v.name; this.el.dataset.view = v.name; const next = [v.title && h("h1", { tabindex: -1 }, v.title), ...v.body].filter((k): k is Node => !!k), now = [...this.panel.childNodes]; if (fresh || now.length !== next.length) this.panel.replaceChildren(...next); else next.forEach((k, i) => { if (now[i] !== k) now[i]!.replaceWith(k); }); this.over.replaceChildren(...v.over ?? []); this.board.classList.toggle("numbered", !!v.over?.some(e => e.querySelector?.("text") && !e.classList.contains("m-tile"))); this.route = { stops: v.go, nail: v.nail, spool: v.spool }; this.label();
    if (fresh) { scrollTo({ top: 0 }); this.line.set(this.route, true); (v.focus ?? this.panel.querySelector<HTMLElement>("h1"))?.focus({ preventScroll: true }); } else this.line.set(this.route);
  }
  /** Changes only what the line does, when the screen itself stays. */
  aim(nail: Nail | undefined, spool: Route["spool"]) { this.route = { ...this.route, nail, spool }; this.line.set(this.route); }
}
// ---- small pieces used by several screens
export const loop = (words: string, act: () => void, more: Record<string, unknown> = {}) => h<HTMLButtonElement>("button.m-loop", { type: "button", onclick: act, ...more }, words);
export const link = (words: string, act: () => void) => h<HTMLButtonElement>("button.m-link", { type: "button", onclick: act }, words);
export const p = (words: string, kind = "") => h(`p${kind && `.${kind}`}`, {}, words);
/** A number to type: big, with the number pad, and its unit beside it. */
export function field(words: string, { unit = "", value = "", hint = "", decimal = false, change = (_: number) => {} }: { unit?: string; value?: string | number; hint?: string; decimal?: boolean; change?: (n: number) => void } = {}) {
  const input = h<HTMLInputElement>("input", { type: "text", inputmode: decimal ? "decimal" : "numeric", autocomplete: "off", size: 5, value, oninput: () => change(read()) }), read = () => input.value.trim() ? Number(input.value.trim().replace(",", ".")) : NaN;
  return { el: h("label.m-field", {}, h("span.m-ask", {}, words), h("span.m-type", {}, input, unit && h("span", {}, unit)), hint && h("small", {}, hint)), input, read };
}
export function choice<T extends string>(words: string, options: [T, string][], now: T | null, change: (v: T) => void) {
  const id = `m${Math.random().toString(36).slice(2)}`; return h("fieldset.m-choice", {}, h("legend", {}, words), ...options.map(([v, say]) => h("label", {}, h("input", { type: "radio", name: id, value: v, checked: v === now, onchange: () => change(v) }), h("span", {}, say))));
}
/** Numbers round the outside of the board, so a nail can be found by eye. */
export function round(nails: Nail[], every: number, big: number[] = []) {
  const n = nails.length, out: Element[] = []; nails.forEach(([x, y], i) => { const l = i || n; if (l % every && i && !big.includes(l)) return; const d = Math.hypot(x - .5, y - .5), g = s("g", { transform: `translate(${x * 1000} ${y * 1000})` }), t = s("text", { x: 0, y: 0, class: big.includes(l) ? "big" : "", "text-anchor": "middle", "dominant-baseline": "central", style: `transform: translate(calc(${((x - .5) / d * 24).toFixed(1)}px + var(--px) * ${((x - .5) / d * 18).toFixed(1)}px), calc(${((y - .5) / d * 24).toFixed(1)}px + var(--px) * ${((y - .5) / d * 14).toFixed(1)}px))` }, `${l}`); g.append(t); out.push(g); }); return out;
}
