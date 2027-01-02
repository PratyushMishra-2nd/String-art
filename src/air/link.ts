// A whole sculpture inside a link, in the part after "#", which browsers never send to a server.
// Which nails are joined is sent, not in what order: the faces need no order, and one unbroken thread through all of them can be found again at the other end.
import { nails, STEPS, TIGHT, type Frame } from "./frame.ts";
export type Gift = { frame: Frame; people: number; path: number[]; note: string; /** Which thread it is wound from: a place in DYES. */ dye?: number; /** Places that hold a word, not a face: 1 for the first, 2 for the second, 4 and so on. */ words?: number };
const ALL = 4096, STEP = 5, NOTE = 140, MOST = 24000, abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const to = (b: ArrayLike<number>) => { let o = ""; for (let i = 0; i < b.length; i += 3) { const v = b[i]! << 16 | (b[i + 1] ?? 0) << 8 | (b[i + 2] ?? 0); o += abc[v >> 18]! + abc[v >> 12 & 63]! + (i + 1 < b.length ? abc[v >> 6 & 63] : "") + (i + 2 < b.length ? abc[v & 63] : ""); } return o; };
const from = (s: string) => { const o: number[] = []; for (let i = 0; i < s.length; i += 4) { const k = [0, 1, 2, 3].map(j => i + j < s.length ? abc.indexOf(s[i + j]!) : 0); if (k.some(v => v < 0)) throw new Error("not a link"); const v = k[0]! << 18 | k[1]! << 12 | k[2]! << 6 | k[3]!; o.push(v >> 16); if (i + 2 < s.length) o.push(v >> 8 & 255); if (i + 3 < s.length) o.push(v & 255); } return Uint8Array.from(o); };
/** Asks about every pair of nails in the same order on both sides. Nearby threads are a good guess for the next one, which is what makes the link short. */
function every(f: Frame, bit: (chance: Uint16Array, at: number, i: number, j: number) => number) {
  const M = f.hoops * f.each, at = nails(f), on = new Uint8Array(M * M), chance = new Uint16Array(f.hoops * f.hoops * 64).fill(ALL >> 4), is = (i: number, j: number) => i >= 0 && j >= 0 ? on[i * M + j]! : 0;
  for (let i = 0; i < M; i++) for (let j = i + 1; j < M; j++) {
    const a = at[i]!, b = at[j]!, far = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (far < f.radius * .5 - 1e-6) continue; const near = Math.min(7, is(i - 1, j) * 2 + is(i, j - 1) * 2 + is(i - 1, j + 1) * 2 + is(i - 1, j - 1) + is(i - 2, j) + is(i, j - 2) + is(i - 2, j + 2));
    const k = ((i / f.each | 0) * f.hoops + (j / f.each | 0)) * 64 + Math.min(7, Math.floor(far / f.radius * 4 + .137)) * 8 + near; if (bit(chance, k, i, j)) on[i * M + j] = on[j * M + i] = 1;
  }
}
const learn = (c: Uint16Array, k: number, yes: boolean) => { c[k]! += yes ? (ALL - c[k]!) >> STEP : -(c[k]! >> STEP); if (c[k]! < 32) c[k] = 32; };
function squeeze(f: Frame, path: number[]) {
  const M = f.hoops * f.each, want = new Uint8Array(M * M); for (let i = 1; i < path.length; i++) want[path[i - 1]! * M + path[i]!] = want[path[i]! * M + path[i - 1]!] = 1;
  const out: number[] = []; let low = 0, range = 0xffffffff; const carry = () => { let i = out.length - 1; while (i >= 0 && out[i] === 255) out[i--] = 0; if (i >= 0) out[i]!++; };
  every(f, (c, k, i, j) => { const yes = want[i * M + j]!, part = Math.floor(range / ALL) * c[k]!; if (yes) range = part; else { low += part; range -= part; } if (low >= 2 ** 32) { low -= 2 ** 32; carry(); } while (range < 2 ** 24) { out.push(Math.floor(low / 2 ** 24)); low = low % 2 ** 24 * 256; range *= 256; } learn(c, k, !!yes); return yes; });
  for (let i = 0; i < 4; i++) { out.push(Math.floor(low / 2 ** 24)); low = low % 2 ** 24 * 256; } return Uint8Array.from(out);
}
function spread(f: Frame, b: Uint8Array) {
  const M = f.hoops * f.each, to: number[][] = Array.from({ length: M }, () => []); let at = 0, lines = 0, code = 0, range = 0xffffffff; const next = () => b[at++] ?? 0; for (let i = 0; i < 4; i++) code = code * 256 + next();
  every(f, (c, k, i, j) => { const part = Math.floor(range / ALL) * c[k]!, yes = code < part; if (yes) range = part; else { code -= part; range -= part; } while (range < 2 ** 24) { code = code * 256 + next(); range *= 256; } learn(c, k, yes); if (yes) { to[i]!.push(j); to[j]!.push(i); if (++lines > MOST) throw new Error("too long"); } return +yes; }); return { to, lines };
}
/** The same shuffle everywhere, so the thread jumps all over the ball and every face comes up evenly, whenever you stop. */
let seed = 0; const mixed = (a: number[]) => { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0; const j = ((seed ^ seed >>> 13) >>> 0) % (i + 1); [o[i], o[j]] = [o[j]!, o[i]!]; } return o; };
/** One unbroken thread over every line once. It can be done because the lines came from one. */
export function thread(to: number[][], lines: number): number[] | null {
  const odd = to.flatMap((t, i) => t.length & 1 ? [i] : []); if (odd.length > 2 || !lines) return null; seed = 1; const M = to.length, gone = new Set<number>(), left = to.map(t => mixed(t)), stack = [odd[0] ?? left.findIndex(t => t.length)], o: number[] = [];
  while (stack.length) { const a = stack.at(-1)!, L = left[a]!; let b = -1; while (L.length) { const q = L.pop()!, key = Math.min(a, q) * M + Math.max(a, q); if (!gone.has(key)) { gone.add(key); b = q; break; } } if (b < 0) o.push(stack.pop()!); else stack.push(b); } return o.length === lines + 1 ? o : null;
}
const deg = (a?: number[]) => (a ?? []).map(v => Math.round(v * 1800 / Math.PI)).join("_"), rad = (s: string) => s ? s.split("_").map(v => +v * Math.PI / 1800) : undefined;
export function wrap(g: Gift) { const f = g.frame; return `#ball=1.${f.hoops}.${f.each}.${g.people}.${f.eyes ? 1 : 0}${g.dye || f.shape || g.words ? `~${g.dye ?? 0}~${(f.shape ?? []).map(v => Math.round(v * 1000)).join("_")}~${g.words ?? 0}` : ""}.${deg(f.spots)}.${deg(f.turns)}.${to(new TextEncoder().encode(g.note.slice(0, NOTE)))}.${to(squeeze(f, g.path))}.${g.path.length - 1}`; }
/** Null when the link is not a sculpture or was cut short on its way. */
export function unwrap(hash: string): Gift | null {
  if (!hash.startsWith("#ball=1.")) return null; const p = hash.slice(8).split("."); if (p.length !== 9) return null;
  try {
    const [eyes, dye_ = "0", shape_ = "", words_ = "0"] = p[3]!.split("~"), dye = +dye_, words = +words_, shape = shape_ ? shape_.split("_").map(v => +v / 1000) : undefined, hoops = +p[0]!, each = +p[1]!, people = +p[2]!, spots = rad(p[4]!), turns = rad(p[5]!), places = spots?.length ?? hoops, whole = (v: number, a: number, b: number) => Number.isInteger(v) && v >= a && v <= b; if (!whole(hoops, 2, 6) || !whole(each, 20, 320) || hoops * each > 1440 || !whole(people, 1, places) || !whole(dye, 0, 9) || !whole(words, 0, 63) || (shape && (shape.length !== STEPS + 1 || shape.some(v => !(v >= TIGHT && v <= 1)))) || places > 6 || (turns && turns.length !== hoops) || [...spots ?? [], ...turns ?? []].some(v => !(Math.abs(v) < 7))) return null;
    const frame: Frame = { hoops, each, radius: 360, threadMm: .12, away: 2000, ...(spots ? { spots } : {}), ...(turns ? { turns } : {}), ...(eyes === "1" ? { eyes: true } : {}), ...(shape ? { shape } : {}) }, s = spread(frame, from(p[7]!)), path = s.lines === +p[8]! ? thread(s.to, s.lines) : null; return path && { frame, people, path, ...(dye ? { dye } : {}), ...(words ? { words } : {}), note: new TextDecoder().decode(from(p[6]!)).slice(0, NOTE) };
  } catch { return null; }
}
