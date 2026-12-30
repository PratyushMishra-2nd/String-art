// The codes on the printed sheet. They carry every line, the board and the place, so a wiped phone or a new one can carry on.
// Each code is a link: the phone's own camera opens it, and the app collects the parts until it has them all.
import type { Plan } from "../engine/contract.ts";
import { boardMm, layNails, type Board } from "./board.ts";
import { portraitOf } from "./harm.ts";
import { linesOf } from "./lines.ts";
import { broken, type Saved } from "./store.ts";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567", PART = 820;
export const HASH = "#KEEP=";

function crc(b: Uint8Array) { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; }
class Bits {
  bytes: number[] = []; private n = 0; private at = 0;
  put(v: number, bits: number) { for (let i = bits - 1; i >= 0; i--) { if (this.n % 8 === 0) this.bytes.push(0); if (Math.floor(v / 2 ** i) % 2) this.bytes[this.n >> 3]! |= 128 >> this.n % 8; this.n++; } return this; }
  get(bits: number) { let v = 0; for (let i = 0; i < bits; i++, this.at++) { if (this.at >= this.bytes.length * 8) throw new Error("short"); v = v * 2 + (this.bytes[this.at >> 3]! >> 7 - this.at % 8 & 1); } return v; }
}
const to32 = (b: Uint8Array) => { const r = new Bits(); r.bytes = [...b]; let s = ""; for (let i = 0; i < Math.ceil(b.length * 8 / 5); i++) { let v = 0; for (let k = 0; k < 5; k++) { const p = i * 5 + k; v = v * 2 + (p < b.length * 8 ? b[p >> 3]! >> 7 - p % 8 & 1 : 0); } s += ALPHABET[v]; } return s; };
const from32 = (s: string) => { const w = new Bits(); for (const c of s) { const v = ALPHABET.indexOf(c); if (v < 0) throw new Error("letters"); w.put(v, 5); } return Uint8Array.from(w.bytes.slice(0, Math.floor(s.length * 5 / 8))); };

export function pack(s: Saved): Uint8Array {
  const w = new Bits(), b = s.board, wide = Math.ceil(Math.log2(b.count)), name = new TextEncoder().encode(s.name.slice(0, 40)), m = b.marks;
  w.put(1, 4).put(+(s.wish.ground === "dark"), 1).put(+!!s.plan.second, 1).put(+!!m, 1).put(+!!s.measured, 1).put(b.count, 10).put(Math.round(b.ringMm * 10), 16).put(Math.round(s.wish.threadMm * 1000), 10).put(s.done, 14).put(s.finish, 14).put(Math.floor(s.begun / 86400000), 16).put(s.rev, 10);
  if (m) w.put(m.right, 10).put(m.bottom, 10).put(m.left, 10);
  w.put(b.gaps.length, 6); for (const g of b.gaps) w.put(g.after, 10).put(Math.round(g.mm * 10), 13);
  w.put(name.length, 8); for (const c of name) w.put(c, 8);
  const path = (p: number[]) => { w.put(p.length, 14); for (const n of p) w.put(n, wide); }; path(s.plan.path);
  if (s.plan.second) { path(s.plan.second.path); w.put(s.plan.second.runs.length, 14); for (const r of s.plan.second.runs) w.put(+(r.colour === "yellow"), 1).put(r.lines, 13); }
  const body = Uint8Array.from(w.bytes), c = crc(body); return Uint8Array.from([...body, c >>> 24, c >>> 16 & 255, c >>> 8 & 255, c & 255]);
}
/** The build a set of codes describes, or an error with a sentence to show. */
export function unpack(bytes: Uint8Array): Saved {
  const body = bytes.slice(0, -4), c = bytes.slice(-4), bad = () => new Error("Those codes don't fit together. Scan all of them again, from one printed sheet.");
  if (bytes.length < 20 || crc(body) !== (c[0]! << 24 | c[1]! << 16 | c[2]! << 8 | c[3]!) >>> 0) throw bad();
  const r = new Bits(); r.bytes = [...body]; if (r.get(4) !== 1) throw new Error("Those codes come from a newer version of this app. Reload the page and try again.");
  const dark = !!r.get(1), two = !!r.get(1), marked = !!r.get(1), measured = !!r.get(1), count = r.get(10), ringMm = r.get(16) / 10, threadMm = r.get(10) / 1000, done = r.get(14), finish = r.get(14), begun = r.get(16) * 86400000, rev = r.get(10), wide = Math.ceil(Math.log2(count));
  const marks = marked ? { right: r.get(10), bottom: r.get(10), left: r.get(10) } : undefined, gaps = Array.from({ length: r.get(6) }, () => ({ after: r.get(10), mm: r.get(13) / 10 }));
  const name = new TextDecoder().decode(Uint8Array.from({ length: r.get(8) }, () => r.get(8))), path = () => Array.from({ length: r.get(14) }, () => r.get(wide));
  const plan: Plan = { path: path(), stopped: "asked", ms: 0, engine: "typescript" }; if (two) { const yellow = path(); plan.second = { path: yellow, runs: Array.from({ length: r.get(14) }, () => ({ colour: r.get(1) ? "yellow" as const : "blue" as const, lines: r.get(13) })) }; }
  const board: Board = { ringMm, count, gaps, ...marks && { marks } }, nails = layNails(board), lines = linesOf(plan), thin = threadMm / boardMm(board), seen = (colour?: string) => portraitOf(nails, lines.slice(0, finish).filter(l => l.colour === colour), thin, two ? "two" : dark ? "dark" : "light");
  const s: Saved = { version: 1, id: `r${(crc(body) >>> 0).toString(36)}`, name, begun, touched: Date.now(), stage: done >= finish ? "end" : "wind", board, plan, done, finish, rev, printed: rev, pace: [], seconds: 0, days: [], bought: [], paper: "A4", voice: { every: 9, where: false }, measured, noPhoto: true,
    wish: { portrait: seen(two ? "blue" : undefined), ...two && { hidden: seen("yellow") }, nails, ground: dark ? "dark" : "light", threadMm, boardMm: boardMm(board), lines: finish, contrast: 1 } };
  if (broken(s)) throw bad(); return s;
}

/** What goes in each square code, ready to print. `home` is the app's own address. */
export function codes(s: Saved, home: string): { link: string; tail: string }[] {
  const all = pack(s), text = to32(all), n = Math.ceil(text.length / PART), size = Math.ceil(text.length / n), id = to32(all.slice(-4)).slice(0, 5);
  return Array.from({ length: n }, (_, i) => ({ link: home + HASH, tail: `${id}.${i + 1}.${n}.${text.slice(i * size, (i + 1) * size)}` }));
}
export type Part = { id: string; at: number; of: number; text: string };
export function readPart(hash: string): Part | null { const m = /^#KEEP=([A-Z2-7]{5})\.(\d{1,2})\.(\d{1,2})\.([A-Z2-7]+)$/i.exec(hash); if (!m) return null; const p = { id: m[1]!.toUpperCase(), at: +m[2]!, of: +m[3]!, text: m[4]!.toUpperCase() }; return p.at >= 1 && p.at <= p.of ? p : null; }
/** The build once every part is in; otherwise which parts are still missing. */
export function join(parts: Part[]): { saved: Saved } | { missing: number[] } {
  const last = parts.at(-1)!, mine = new Map(parts.filter(p => p.id === last.id && p.of === last.of).map(p => [p.at, p.text])), missing = Array.from({ length: last.of }, (_, i) => i + 1).filter(i => !mine.has(i));
  return missing.length ? { missing } : { saved: unpack(from32(Array.from({ length: last.of }, (_, i) => mine.get(i + 1)!).join(""))) };
}
