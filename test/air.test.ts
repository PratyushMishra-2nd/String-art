import { describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(60_000); // whole sculptures are wound here
import { bytes, face } from "../bench/faces.ts";
import { catcher, named, read } from "../src/air/along.ts";
import { askFor, asksFor, balance, eyeToEye, heart, placeOf, type Person } from "../src/air/ask.ts";
import first from "../src/air/first.json";
import { around, drawn, edge, frameFor, growFrame, hoopTurn, hub, nails, seen, SHAPES, spotTurn, stepFrame, within } from "../src/air/frame.ts";
import { typescriptKernel, wasmKernel } from "../src/air/kernel.ts";
import { apart, build, corners, cutting, metres, placed, plate, SIZES } from "../src/air/build.ts";
import { unwrap, wrap } from "../src/air/link.ts";
import { lay, MOST_VIEWS, pair, pairs, S } from "../src/air/lines.ts";
import { planner } from "../src/air/plan.ts";
import pair_ from "../src/air/step.json";

const blood = planner(wasmKernel(bytes("../src/air/air.wasm"), 720, 4), "blood"), typescript = planner(typescriptKernel(720, 4), "typescript");
const GROUPS = [["mona"], ["mona", "lincoln"], ["jemison", "mona", "lincoln"], ["mona", "lincoln", "jemison", "ride"]];
/** One unbroken thread: real nails, never the same nail twice running, never the same line twice. */
const whole = (path: number[], M: number) => { const used = new Set<number>(); let bad = 0; for (let i = 1; i < path.length; i++) { const a = path[i - 1]!, b = path[i]!; if (a === b || !(Math.min(a, b) >= 0 && Math.max(a, b) < M)) bad++; used.add(pair(Math.min(a, b), Math.max(a, b), M)); } expect(bad).toBe(0); expect(used.size).toBe(path.length - 1); };
const QUICK = { lines: 1600, polish: 1 }; // the same code as a whole sculpture, in a tenth of the time; one test below winds a whole one

describe("the sculpture's planner", () => {
  for (const g of GROUPS) test(`Blood and TypeScript wind the same thread: ${g.join(", ")}`, () => {
    const people = g.map(face), b = blood({ people, ...QUICK }), t = typescript({ people, ...QUICK });
    expect(b.path).toEqual(t.path); expect(b.path.length).toBeGreaterThan(1500); whole(b.path, b.frame.hoops * b.frame.each);
  });
  test("two people one step apart: the same thread, a short step, and no hoop across the middle of a face", () => {
    const people = [face("jemison"), face("lincoln")], f = stepFrame(), b = blood({ people, frame: f, ...QUICK }); expect(b.path).toEqual(typescript({ people, frame: f, ...QUICK }).path); whole(b.path, f.hoops * f.each);
    const [p, q] = [0, 1].map(i => around(spotTurn(f, i), f.away)); expect(Math.hypot(p![0] - q![0], p![2] - q![2])).toBeLessThan(900); for (const s of [0, 1]) for (const h of [0, 1]) expect(Math.abs(Math.sin(spotTurn(f, s) - hoopTurn(f, h)))).toBeGreaterThan(.55);
  });
  test("a second plan owes nothing to the one before it", () => { const people = [face("mona"), face("ride")], a = blood({ people, ...QUICK }).path; blood({ people: [face("lincoln"), face("mona"), face("ride")], ...QUICK }); expect(blood({ people, ...QUICK }).path).toEqual(a); });
  test("polishing brings the pictures closer", () => {
    const people = [face("lincoln"), face("jemison")], f = { ...frameFor(2), threadMm: .3 }, asks = asksFor(people, f, 2);
    const k = typescriptKernel(720, 4), plan = planner(k, "typescript"), miss = (polish: number) => { plan({ people, polish, frame: f }); return asks.map((a, v) => { let s = 0; for (let i = 0; i < S * S; i++) { const d = k.tables.look[Math.min(8191, k.tables.dark[v * S * S + i]!)]! / 16 - a.target[i]!; s += d * d * a.care[i]!; } return s; }); };
    const rough = miss(0), fine = miss(2); const all = (a: number[]) => a.reduce((p, q) => p + q); expect(all(fine)).toBeLessThan(all(rough) * .99);
  });
  test("a whole sculpture stops by itself, and is the same in both", () => { const people = [face("mona")], b = blood({ people }); expect(b.path).toEqual(typescript({ people }).path); expect(b.path.length).toBeGreaterThan(6000); expect(b.path.length).toBeLessThan(20_000); whole(b.path, 640); });
  test("refuses more people than hoops", () => { expect(() => blood({ people: [face("mona"), face("ride"), face("lincoln")], frame: frameFor(2) })).toThrow(); });
  test("the sculpture on the first screen is one thread with no line used twice", () => { const f = frameFor(first.people); whole(first.path, f.hoops * f.each); });
});

describe("the frame", () => {
  test("no hoop stands in front of a face: each spot is as far from the hoops as it can be", () => { for (const n of [1, 2, 3, 4]) { const f = frameFor(n); for (let i = 0; i < f.hoops; i++) for (let h = 0; h < f.hoops; h++) expect(Math.abs(Math.sin(spotTurn(f, i) - hoopTurn(f, h)))).toBeGreaterThan(Math.sin(Math.PI / f.hoops / 2) - 1e-9); } });
  test("every nail is on the ball and no two are in one place", () => { for (const n of [2, 3, 4]) { const f = frameFor(n), N = nails(f); expect(Math.max(...N.map(p => Math.abs(Math.hypot(...p) - f.radius)))).toBeLessThan(1e-6); let near = 1e9; for (let i = 0; i < N.length; i++) for (let j = 0; j < i; j++) near = Math.min(near, Math.hypot(N[i]![0] - N[j]![0], N[i]![1] - N[j]![1], N[i]![2] - N[j]![2])); expect(near).toBeGreaterThan(.1); } });
  test("nearer looks bigger", () => { const see = seen(around(0, 2000)); expect(see([0, 0, 0])).toEqual([0, 0, 1]); expect(see([100, 0, 1000])[0]).toBeCloseTo(200); expect(see([100, 50, -2000])[1]).toBeCloseTo(25); });
});

test("lines stay inside the picture, even for an eye close up", () => {
  const f = frameFor(3), at = nails(f).filter((_, i) => i % 6 === 0), M = at.length, V = 3, lines = new Int32Array(pairs(M) * MOST_VIEWS * 3), free = new Uint8Array(M * M); lay(at, [0, 1, 2].map(i => around(spotTurn(f, i), 700, i * 200)), 200, lines, free, 0);
  let some = 0, out = 0; for (let c = 0; c < pairs(M) * V; c++) { const head = lines[c * 3]!, steps = head >>> 17; if (!steps) continue; some++; const start = (head & 131071) % (S * S), a = start / S, slope = lines[c * 3 + 2]! >> 11, p = lines[c * 3 + 1]!, end = p + slope * (steps - 1); if (!(a + steps <= S && p >= 0 && end >= 0 && p >> 16 < S - 1 && end >> 16 < S - 1)) out++; }
  expect(out).toBe(0); expect(some).toBeGreaterThan(1000);
});
test("everyone is asked for about the same thread at each height", () => {
  const f = frameFor(2), thread = (v: number) => -Math.log(Math.max(.004, ((v / 255) ** 2.2 - .02) / .98)), gap = (a: ReturnType<typeof heart>[]) => { let g = 0; for (let y = 40; y < 216; y++) { const s = a.map(p => { let n = 0; for (let i = y * S; i < y * S + S; i++) if (p.care[i]) n += thread(p.target[i]!); return n; }); g += Math.abs(s[0]! - s[1]!); } return g; };
  const make = () => [askFor(face("jemison"), f), askFor(face("mona"), f)]; expect(gap(balance(make()))).toBeLessThan(gap(make()) * .6);
});
describe("a head the photo step has measured", () => {
  const disc = (x: number, y: number, rx: number, ry: number) => Uint8Array.from({ length: S * S }, (_, i) => Math.hypot((i % S - x) / rx, ((i / S | 0) - y) / ry) < 1 ? 255 : 0);
  const headed = (x: number, wide: number, tilt = 0): Person => ({ ...face("mona"), head: { hair: disc(x, 90, wide, 70), extra: new Uint8Array(S * S), person: disc(x, 130, wide, 110), eyes: [{ x: x - 25, y: 120 - tilt }, { x: x + 25, y: 120 + tilt }], mouth: { x, y: 165 }, chin: { x, y: 205 }, top: { x, y: 75 } } });
  const f = stepFrame(), seat = (p: Person, at: ReturnType<typeof placeOf>) => p.head!.eyes.map(e => { const k = at.half / (S / 2), x = (e.x - S / 2) * k, y = (e.y - S / 2) * k; return [at.cx + x * Math.cos(at.turn) - y * Math.sin(at.turn), at.cy + x * Math.sin(at.turn) + y * Math.cos(at.turn)]; });
  test("a wide head is drawn smaller, so the hair stays in the picture", () => { expect(placeOf(headed(128, 150), f).half).toBeLessThan(placeOf(headed(128, 70), f).half); });
  test("one step apart, everyone's eyes are on the same two points, however the head was held", () => { const people = [headed(110, 70, 6), headed(140, 100, -9)], [a, b] = eyeToEye(people, f), p = seat(people[0]!, a!).flat(), q = seat(people[1]!, b!).flat(); p.forEach((v, i) => expect(v).toBeCloseTo(q[i]!, 6)); });
});
test("a link carries the whole sculpture, in one unbroken thread, and a broken link is refused", () => {
  const pairs = (p: number[]) => p.slice(1).map((v, i) => Math.min(v, p[i]!) * 2000 + Math.max(v, p[i]!)).sort((a, b) => a - b).join();
  for (const [frame, path] of [[frameFor(3), first.path], [stepFrame(), pair_.path]] as const) {
    const link = wrap({ frame, people: 2, path, note: "अम्मा के लिए" }), g = unwrap(link)!; expect(link.length).toBeLessThan(10000); expect(g.note).toBe("अम्मा के लिए"); expect(pairs(g.path)).toBe(pairs(path)); expect(hoopTurn(g.frame, 1)).toBeCloseTo(hoopTurn(frame, 1), 6);
    expect(unwrap(link.slice(0, -400))).toBeNull(); expect(unwrap(link.replace(/.{400}(?=\.\d+$)/, ""))).toBeNull();
  }
  for (const bad of ["", "#ball=1.", "#ball=1.9.9.9.0....AAAA.5", "#ball=1.2.9999.1.0....AAAA.5", "#for=1"]) expect(unwrap(bad)).toBeNull();
});
test("the parts to cut put every nail where the plan wants it, and no slot touches another", () => {
  for (const f of [frameFor(2), frameFor(3), frameFor(4), frameFor(6), stepFrame(), growFrame(3)]) for (const cm of SIZES) {
    const b = build(f, cm), at = nails(f), seen_ = new Set<string>(); expect(b.pieces.length).toBe(f.hoops * 2);
    for (const p of b.pieces) for (const q of p.nails) { const r = placed(p, q); for (const k of [0, 1, 2] as const) expect(Math.abs(r[k] - at[q.i]![k] * b.size)).toBeLessThan(1e-6); seen_.add(b.label(q.i)); }
    expect(seen_.size).toBe(at.filter(p => Math.hypot(p[0], p[2]) >= hub(f)).length);
    // a slot's corners seen from the next slot: all on one side of it
    for (const below of [false, true]) { const s = plate(b, below).slots; for (const a of s) for (const c of s) if (a !== c) { const apart = [[a, c], [c, a]].some(([m, n]) => [0, 1, 2, 3].some(i => { const p = m!.corners[i]!, q = m!.corners[(i + 1) % 4]!, o = m!.corners[(i + 2) % 4]!, side = (w: readonly [number, number]) => (q[0] - p[0]) * (w[1] - p[1]) - (q[1] - p[1]) * (w[0] - p[0]), mine = Math.sign(side(o)); return n!.corners.every(w => side(w) * mine < 0); })); expect(apart).toBe(true); } }
    expect(cutting(b).svg).toContain("mm\" viewBox");
  }
  const b = build(frameFor(first.people), 72); expect(first.path.every(i => b.label(i) !== "?")).toBe(true); expect(metres(b, first.path)).toBeGreaterThan(5000);
});
test("winding by hand: your place is kept, nonsense is not, and two people take turns", () => {
  expect(read(JSON.stringify({ done: 412, names: ["Me", "Amma"] }), 1000)).toEqual({ done: 412, names: ["Me", "Amma"] });
  expect(read(JSON.stringify({ done: 5000, names: 3 }), 1000)).toEqual({ done: 1000, names: [] }); expect(read("nonsense", 1000).done).toBe(0); expect(read(null, 1000).done).toBe(0);
  expect([0, 1, 2].map(i => catcher(["Me", "Amma"], i))).toEqual(["Me", "Amma", "Me"]); expect(catcher([], 4)).toBe(""); expect(named([1, 2, 3])).not.toBe(named([1, 3, 2]));
});
test("a wound ball fills evenly, and a link always gives the same order", () => {
  const f = frameFor(3), hash = wrap({ frame: f, people: 3, path: first.path, note: "" }), a = unwrap(hash)!.path, b = unwrap(hash)!.path; expect(a).toEqual(b);
  const half = [0, 1, 2].map(h => a.slice(0, a.length >> 1).filter(n => Math.floor(n / f.each) === h).length / a.filter(n => Math.floor(n / f.each) === h).length); for (const v of half) expect(Math.abs(v - .5)).toBeLessThan(.05);
});
test("other outlines: nails on the line, no thread outside it, parts that do not overlap, and the link keeps shape, thread and words", () => {
  for (const shape of Object.values(SHAPES)) {
    const f = { ...frameFor(3), shape }, at = nails(f); for (const p of at) expect(Math.abs(Math.hypot(...p) / f.radius - edge(shape, Math.acos(p[1] / Math.hypot(...p))))).toBeLessThan(.01);
    const steps = at.slice(1, f.each).map((p, i) => Math.hypot(p[0] - at[i]![0], p[1] - at[i]![1], p[2] - at[i]![2])); expect(Math.max(...steps) / Math.min(...steps)).toBeLessThan(1.12);
    const b = build(f, 72); for (const p of b.pieces) for (const q of p.nails) placed(p, q).forEach((v, i) => expect(v).toBeCloseTo(at[q.i]![i]!, 3)); expect(apart(corners(b))).toBeGreaterThan(30);
    const path = [90, 300, 500, 90, 320]; const g = unwrap(wrap({ frame: f, people: 3, path, note: "", dye: 2, words: 5 }))!; expect(g.frame.shape).toEqual(shape); expect([g.dye, g.words]).toEqual([2, 5]);
  }
  const f = { ...frameFor(2), shape: SHAPES.heart }, at = nails(f); expect(within(f, at[30]!, at[f.each - 30]!)).toBe(false); // over the dent
  expect(drawn([[0, 1]])).toBeNull(); const round = drawn(Array.from({ length: 40 }, (_, i) => [80 * Math.sin(i / 39 * Math.PI), 80 * Math.cos(i / 39 * Math.PI)]))!; for (const v of round) expect(v).toBeGreaterThan(.97);
});
