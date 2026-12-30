// Never lose the place. The whole build lives in IndexedDB; the line number is also written to localStorage the moment it changes,
// because that write is finished before the next tap, even if the phone dies.
import { SIZE, type Plan, type Portrait, type Wish } from "../engine/contract.ts";
import { boardMm, layNails, problem, RADIUS, type Board } from "./board.ts";
import { linesOf } from "./lines.ts";

export type Stage = "setup" | "template" | "check" | "safe" | "wind" | "end";
export type Saved = {
  /** Which design it came from, so that opening the same design again carries on with this build. */
  origin?: string;
  version: 1; id: string; name: string; begun: number; touched: number; stage: Stage;
  wish: Wish; plan: Plan; board: Board;
  /** Lines on the board, and the line to stop at. */
  done: number; finish: number;
  /** Goes up when the lines still to wind change; `printed` is the one on paper. */
  rev: number; printed: number;
  /** The picture the maker said yes to, small and blurred, to judge mistakes against. */
  aim?: Uint8Array;
  /** The photo is gone, and the drawing stands in for it. */
  noPhoto?: boolean;
  /** Real seconds for the last lines, all winding time, and the days worked on. */
  pace: number[]; seconds: number; days: string[];
  /** Metres on the spool in use and the line it was tied on at. */
  spool?: { metres: number; from: number };
  measured?: boolean; lookedAt300?: boolean; bought: string[]; paper: "A4" | "Letter";
  voice: { every: number; where: boolean };
};

const even = (w: Wish) => { const b: Board = { ringMm: 500, count: w.nails.length, gaps: [] }; return layNails(b).every((n, i) => Math.hypot(n[0] - w.nails[i]![0], n[1] - w.nails[i]![1]) < .004); };
/** A short name for a design: the same lines always give the same one. */
export const originOf = (p: Plan) => { let a = 2166136261; for (const v of [...p.path, -1, ...p.second?.path ?? []]) a = Math.imul(a ^ v + 7, 16777619); return `${p.path.length}.${(a >>> 0).toString(36)}`; };
/** A new build from a finished design. Rings are rounded to a size a person would cut. */
export function begin(start: { plan: Plan; wish: Wish; name: string }): Saved {
  const { plan, wish, name } = start, raw = wish.boardMm * 2 * RADIUS, half = Math.round(raw / 50) * 50, ringMm = Math.abs(half - raw) < raw * .04 ? half : Math.round(raw / 10) * 10;
  const board: Board = { ringMm, count: wish.nails.length, gaps: [] }, now = Date.now(); if (!even(wish)) throw new Error("make: the design's nails must sit evenly on a ring, nail 0 at the top, going clockwise");
  const { wound: _, woundSecond: __, ...clean } = wish;
  return { origin: originOf(plan), version: 1, id: `${now.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`, name: name.trim(), begun: now, touched: now, stage: "setup", wish: { ...clean, nails: layNails(board), boardMm: boardMm(board), ground: wish.hidden ? "light" : wish.ground },
    plan, board, done: 0, finish: linesOf(plan).length, rev: 1, printed: 0, pace: [], seconds: 0, days: [], bought: [], paper: "A4", voice: { every: 9, where: false } };
}

// ---- on the device
const NAME = "string-art-make", at = (id: string) => `make.at.${id}`;
let opened: Promise<IDBDatabase> | null = null;
const db = () => opened ??= new Promise<IDBDatabase>((yes, no) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => { r.result.createObjectStore("builds", { keyPath: "id" }); }; r.onsuccess = () => { r.result.onclose = r.result.onversionchange = () => { opened = null; }; yes(r.result); }; r.onerror = () => { opened = null; no(r.error); }; });
const act = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const t = (await db()).transaction("builds", mode), r = f(t.objectStore("builds")); return new Promise<T>((yes, no) => { t.oncomplete = () => yes(r.result); t.onerror = t.onabort = () => no(t.error); }); };

/** Writes the line number at once. False when this browser will not keep it. */
export function keepPlace(s: Saved): boolean { try { localStorage.setItem(at(s.id), JSON.stringify([s.done, s.touched])); return true; } catch { return false; } }
/** Puts the whole build away. False when this browser will not keep it: then only a file or the printed codes can bring it back. */
export async function keep(s: Saved): Promise<boolean> { keepPlace(s); try { await act("readwrite", b => b.put(s)); return true; } catch { return false; } }
export async function forget(id: string) { try { localStorage.removeItem(at(id)); } catch { /* nothing kept */ } await act("readwrite", b => b.delete(id)); }
/** The newer of the two records of the place wins. */
export function settle(s: Saved, quick: string | null): Saved {
  try { const [done, touched] = JSON.parse(quick!) as [number, number]; if (touched > s.touched && Number.isInteger(done) && done >= 0) return { ...s, done: Math.min(done, s.finish), touched }; } catch { /* no quick record */ }
  return s;
}
/** Every build on this device: the ones with thread on them first, then the newest. */
export async function savedBuilds(): Promise<Saved[]> {
  try { const all = await act<Saved[]>("readonly", b => b.getAll()); return all.map(s => settle(s, localStorage.getItem(at(s.id)))).filter(s => !broken(s)).sort((a, b) => +!!b.done - +!!a.done || b.touched - a.touched); } catch { return []; }
}

// ---- as a file
const b64 = (a: Uint8Array) => { let s = ""; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
export function toFile(s: Saved): string { return JSON.stringify({ what: "string-art build", ...s }, (_, v) => v instanceof Uint8Array ? { b64: b64(v) } : v); }
/** Opens a saved file, or throws with a sentence to show the person. */
export function fromFile(text: string): Saved {
  let s: Saved & { what?: string }; try { s = JSON.parse(text, (_, v) => v && typeof v === "object" && typeof v.b64 === "string" ? Uint8Array.from(atob(v.b64), c => c.charCodeAt(0)) : v); } catch { throw new Error("That file isn't a saved build, or part of it is missing. Look for a file ending in .thread"); }
  if (s?.what !== "string-art build") throw new Error("That file isn't a saved build. Look for a file ending in .thread");
  if (s.version !== 1) throw new Error("That file was saved by a newer version of this app. Reload the page and try again.");
  delete s.what; const why = broken(s); if (why) throw new Error(`That file is damaged (${why}). Try another copy, or the codes on your printed sheet.`); return s;
}
/** What is wrong with a stored build, or null. Nothing half-right is ever wound from. */
export function broken(s: Saved): string | null {
  try {
    const n = s.board.count, fine = (p: number[]) => Array.isArray(p) && p.length > 0 && p.every(v => Number.isInteger(v) && v >= 0 && v < n), pic = (p: Portrait) => p.grey instanceof Uint8Array && p.care instanceof Uint8Array && p.grey.length === SIZE * SIZE && p.care.length === SIZE * SIZE;
    if (!s.id || typeof s.name !== "string") return "no name"; if (problem(s.board, s.wish.threadMm, 300)) return "the board";
    if (s.wish.nails.length !== n) return "the nails"; if (!fine(s.plan.path) || s.plan.second && !fine(s.plan.second.path)) return "the lines"; if (!pic(s.wish.portrait) || s.wish.hidden && !pic(s.wish.hidden)) return "the picture";
    const all = linesOf(s.plan).length; if (!(s.finish >= 0 && s.finish <= all)) return "the last line"; if (!(Number.isInteger(s.done) && s.done >= 0 && s.done <= s.finish)) return "the place"; return null;
  } catch { return "parts are missing"; }
}
