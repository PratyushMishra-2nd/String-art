import { describe, expect, test } from "bun:test";
import type { Plan, Wish } from "../src/engine/contract.ts";
import { pick } from "../src/engine/pick.ts";
import { layNails, boardMm, type Board } from "../src/make/board.ts";
import { plan, wish } from "../src/make/dev/sample.ts";
import { apart, glance } from "../src/make/harm.ts";
import { blocks, clock, correct, findPlace, keepsWound, linesOf, roundWay, woundSoFar } from "../src/make/lines.ts";
import { codes, join, pack, readPart, unpack, type Part } from "../src/make/recover.ts";
import { begin, broken, fromFile, settle, toFile } from "../src/make/store.ts";

const solve = await pick(async () => { throw new Error("not here"); }), lines = linesOf(plan);
const two = (n = 1500): [Wish, Plan] => { const a = wish(), b = a.portrait, turned = { grey: Uint8Array.from({ length: 65536 }, (_, i) => b.grey[(i >> 8) * 256 + 255 - (i & 255)]!), care: b.care }, w: Wish = { ...a, hidden: turned, lines: n }; return [w, solve(w)]; };
const [twoWish, twoPlan] = two();

describe("finding the place from the last two nails", () => {
  test("every line of a real plan is found, and it is the only answer", () => { lines.forEach((l, i) => expect(findPlace(lines, l.from, l.to, 240, 0)).toEqual([{ done: i + 1, sure: "exact" }])); });
  test("the two nails the wrong way round still find it", () => { const p = findPlace(lines, lines[700]!.to, lines[700]!.from, 240); expect(p[0]).toEqual({ done: 701, sure: "swapped" }); });
  test("one misread nail offers near places, closest to the saved line first", () => { const l = lines[900]!, p = findPlace(lines, l.from, (l.to + 1) % 240, 240, 900); if (p[0]!.sure === "close") expect(p.some(x => x.done === 901)).toBe(true); for (let i = 1; i < p.length; i++) expect(Math.abs(p[i]!.done - 900)).toBeGreaterThanOrEqual(Math.abs(p[i - 1]!.done - 900)); });
  test("nails that were never joined find nothing", () => { expect(findPlace(lines, 5, 5, 240)).toEqual([]); });
  test("Two Faces is found by colour", () => { const l = linesOf(twoPlan); for (const i of [0, 249, 250, 700, 1400]) expect(findPlace(l, l[i]!.from, l[i]!.to, 240, 0, l[i]!.colour)[0]!.done).toBe(i + 1); });
});
describe("directions", () => {
  test("clock words", () => { const n = layNails({ ringMm: 500, count: 240, gaps: [] }); expect(clock(n[0]!)).toEqual({ hour: 12, words: "top" }); expect(clock(n[60]!)).toEqual({ hour: 3, words: "right" }); expect(clock(n[160]!).hour).toBe(8); });
  test("the thread hooks round the outside", () => { // top nail, arriving from the lower right and leaving to the lower left: over the top, right to left
    expect(roundWay([.9, .8], [.5, 0], [.1, .8])).toBe("anticlockwise"); expect(roundWay([.1, .8], [.5, 0], [.9, .8])).toBe("clockwise"); });
});
describe("Two Faces lines", () => {
  test("each colour carries on from its own last nail, and every line is there once", () => { const l = linesOf(twoPlan), at: Record<string, number> = { blue: twoPlan.path[0]!, yellow: twoPlan.second!.path[0]! }; for (const x of l) { expect(x.from).toBe(at[x.colour!]!); at[x.colour!] = x.to; } expect(l.length).toBe(twoPlan.path.length + twoPlan.second!.path.length - 2); expect(blocks(l).every(b => b.nails.length <= 50)).toBe(true); });
});
describe("planning again keeps every line already wound", () => {
  const board: Board = { ringMm: 500, count: 240, gaps: [{ after: 239, mm: 14 }] }, real = { ...wish(), nails: layNails(board), threadMm: .27 };
  for (const done of [1, 299, 1200]) test(`one thread, ${done} lines wound`, () => { const next = solve({ ...real, lines: 2000, ...woundSoFar(plan, done) }); expect(next.path.slice(0, done + 1)).toEqual(plan.path.slice(0, done + 1)); expect(keepsWound(plan, next, done)).toBe(true); expect(linesOf(next).length).toBeLessThanOrEqual(2000); });
  for (const done of [100, 250, 251, 777]) test(`Two Faces, ${done} lines wound`, () => { const next = solve({ ...twoWish, threadMm: .25, ...woundSoFar(twoPlan, done) }); expect(linesOf(next).slice(0, done)).toEqual(linesOf(twoPlan).slice(0, done)); expect(keepsWound(twoPlan, next, done)).toBe(true); });
  test("a plan that drops or changes a wound line is refused", () => { const bad = { ...plan, path: plan.path.map((v, i) => i === 40 ? (v + 1) % 240 : v) }; expect(keepsWound(plan, bad, 100)).toBe(false); expect(keepsWound(plan, bad, 39)).toBe(true); expect(keepsWound(plan, { ...plan, path: plan.path.slice(0, 50) }, 100)).toBe(false); });
  test("a wrong nail is written down where it happened, in either colour", () => {
    const c = linesOf(correct(plan, 500, 77)); expect(c[500]!.to).toBe(77); expect(c[501]!.from).toBe(77); expect(c[501]!.to).toBe(lines[501]!.to); expect(c.filter((l, i) => l.from !== lines[i]!.from || l.to !== lines[i]!.to).length).toBe(2);
    const l = linesOf(twoPlan), y = l.findIndex(x => x.colour === "yellow") + 3, d = linesOf(correct(twoPlan, y, 9)); expect(d[y]!.to).toBe(9); expect(d.filter((x, i) => x.from !== l[i]!.from || x.to !== l[i]!.to).length).toBe(2); });
});
describe("does it show", () => {
  const n = wish().nails, thin = .2 / wish().boardMm, good = glance(n, lines, thin), seen = (l: typeof lines) => apart(good, glance(n, l, thin));
  test("one wrong nail is far below a board full of shifted numbers", () => {
    const one = Math.max(...[3, 300, 1100, 2000].map(i => seen(linesOf(correct(plan, i, (lines[i]!.to + 90) % 240))).worst)), run = seen(lines.map((l, i) => i > 300 && i < 1100 ? { from: (l.from + 7) % 240, to: (l.to + 7) % 240 } : l)), thick = apart(good, glance(n, lines, thin * 1.5));
    console.log("one", one, "run of 800, 7 off", run, "thread 0.3", thick, "40 lines", seen(lines.map((l, i) => i > 300 && i < 341 ? { from: (l.from + 7) % 240, to: (l.to + 7) % 240 } : l)), "150 lines", seen(lines.map((l, i) => i > 300 && i < 451 ? { from: (l.from + 7) % 240, to: (l.to + 7) % 240 } : l)));
    expect(run.all).toBeGreaterThan(one / 4); expect(thick.all).toBeGreaterThan(10); });
});
describe("saving", () => {
  const s = { ...begin({ plan, wish: wish(), name: "माँ" }), done: 1234, stage: "wind" as const };
  test("a file opens as the same build", () => { expect(fromFile(toFile(s))).toEqual(s); const t = { ...begin({ plan: twoPlan, wish: twoWish, name: "Two" }), done: 400 }; expect(fromFile(toFile(t))).toEqual(t); });
  test("damaged and foreign files are refused in words", () => { expect(() => fromFile("{")).toThrow("isn't a saved build"); expect(() => fromFile("{}")).toThrow("isn't a saved build"); expect(() => fromFile(toFile(s).slice(0, 5000))).toThrow("missing"); expect(() => fromFile(toFile({ ...s, plan: { ...plan, path: [0, 999] } }))).toThrow("damaged"); expect(() => fromFile(toFile({ ...s, done: 9999 }))).toThrow("the place"); });
  test("the quick record wins only when it is newer", () => { expect(settle(s, JSON.stringify([1240, s.touched + 5])).done).toBe(1240); expect(settle(s, JSON.stringify([7, s.touched - 5])).done).toBe(1234); expect(settle(s, "rubbish").done).toBe(1234); expect(settle(s, null).done).toBe(1234); expect(settle(s, JSON.stringify([999999, s.touched + 5])).done).toBe(s.finish); });
});
describe("the recovery codes", () => {
  const odd: Board = { ringMm: 612.5, count: 237, gaps: [{ after: 236, mm: 21.4 }], marks: { right: 63, bottom: 122, left: 180 } };
  const one = { ...begin({ plan, wish: wish(), name: "माँ" }), done: 1234, finish: 2300, rev: 4 }, uneven = { ...one, board: odd, wish: { ...one.wish, nails: layNails(odd), boardMm: boardMm(odd), ground: "dark" as const }, plan: { ...plan, path: plan.path.map(v => v % 237) } }, both = { ...begin({ plan: twoPlan, wish: twoWish, name: "Two" }), done: 333 };
  for (const [what, s] of [["one thread", one], ["an uneven board", uneven], ["Two Faces", both]] as const) test(`${what} comes back whole, in any order, with every line, the board and the place`, () => {
    const c = codes(s, "https://example.org/app/"), parts = c.map(x => readPart(new URL(x.link + x.tail).hash)!).reverse(), r = join([...parts, parts[0]!]); if (!("saved" in r)) throw new Error("parts missing"); const b = r.saved;
    expect(linesOf(b.plan)).toEqual(linesOf(s.plan)); expect([b.done, b.finish, b.name, b.rev, b.board.ringMm, b.board.count, b.wish.ground, b.wish.threadMm]).toEqual([s.done, s.finish, s.name, s.rev, s.board.ringMm, s.board.count, s.wish.ground, s.wish.threadMm]); expect(b.board.gaps).toEqual(s.board.gaps); expect(b.board.marks).toEqual(s.board.marks); expect(b.wish.nails).toEqual(s.wish.nails); expect(broken(b)).toBeNull();
    const again = solve({ ...b.wish, lines: b.done + 200, ...woundSoFar(b.plan, b.done) }); expect(keepsWound(b.plan, again, b.done)).toBe(true); });
  test("without the photo, planning again still aims for the same picture", () => { const c = codes(one, "https://x.y/").map(x => readPart("#KEEP=" + x.tail)!), r = join(c); if (!("saved" in r)) throw new Error("parts missing"); const b = r.saved, thin = b.wish.threadMm / b.wish.boardMm, was = glance(b.wish.nails, linesOf(b.plan).slice(0, b.finish), thin), next = solve({ ...b.wish, ...woundSoFar(b.plan, 300) }), d = apart(was, glance(b.wish.nails, linesOf(next), thin)), none = apart(was, glance(b.wish.nails, linesOf(b.plan).slice(0, 300), thin)); console.log("from codes", d, "300 lines only", none); expect(d.all).toBeLessThan(none.all / 5); });
  test("missing parts are named, and a wrong letter is caught", () => { const p = codes(one, "https://x.y/").map(x => readPart("#KEEP=" + x.tail)!); expect(join([p[0]!, p[2]!])).toEqual({ missing: Array.from({ length: p.length }, (_, i) => i + 1).filter(i => i !== 1 && i !== 3) }); const t = p[1]!.text, bad: Part[] = p.map((x, i) => i === 1 ? { ...x, text: (t[0] === "A" ? "B" : "A") + t.slice(1) } : x); expect(() => join(bad)).toThrow("Scan all"); expect(readPart("#KEEP=nonsense")).toBeNull(); const b = pack(one); b[30]! ^= 1; expect(() => unpack(b)).toThrow(); });
  test("400 random boards survive the round trip", () => { let seed = 7; const r = (n: number) => { seed = seed * 48271 % 2147483647; return seed % n; }; for (let k = 0; k < 400; k++) { const count = 200 + r(150), board: Board = { ringMm: 500 + r(300), count, gaps: [] }, path = Array.from({ length: 301 + r(300) }, () => r(count)); const s = { ...one, board, plan: { ...plan, path }, finish: path.length - 1, done: r(path.length) }; const b = unpack(pack(s)); expect(b.plan.path).toEqual(path); expect(b.done).toBe(s.done); } }, 60000);
});
