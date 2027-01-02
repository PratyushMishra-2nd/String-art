import { describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(60_000); // whole sculptures are wound here
import { bytes, face } from "../bench/faces.ts";
import { askFor, balance, heart } from "../src/air/ask.ts";
import first from "../src/air/first.json";
import { around, frameFor, hoopTurn, nails, seen, spotTurn, stepFrame } from "../src/air/frame.ts";
import { typescriptKernel, wasmKernel } from "../src/air/kernel.ts";
import { lay, MOST_VIEWS, pair, pairs, S } from "../src/air/lines.ts";
import { planner } from "../src/air/plan.ts";

const blood = planner(wasmKernel(bytes("../src/air/air.wasm")), "blood"), typescript = planner(typescriptKernel(), "typescript");
const GROUPS = [["mona"], ["mona", "lincoln"], ["jemison", "mona", "lincoln"], ["mona", "lincoln", "jemison", "ride"]];
const whole = (path: number[], M: number) => { const used = new Set<number>(); for (let i = 1; i < path.length; i++) { const a = path[i - 1]!, b = path[i]!; expect(a).not.toBe(b); expect(Math.max(a, b)).toBeLessThan(M); used.add(pair(Math.min(a, b), Math.max(a, b), M)); } expect(used.size).toBe(path.length - 1); };

describe("the sculpture's planner", () => {
  for (const g of GROUPS) test(`Blood and TypeScript wind the same thread: ${g.join(", ")}`, () => {
    const people = g.map(face), b = blood({ people }), t = typescript({ people });
    expect(b.path).toEqual(t.path); expect(b.path.length).toBeGreaterThan(1500); whole(b.path, b.frame.hoops * b.frame.each);
  });
  test("two people one step apart: the same thread, a short step, and no hoop across the middle of a face", () => {
    const people = [face("jemison"), face("lincoln")], f = stepFrame(), b = blood({ people, frame: f }); expect(b.path).toEqual(typescript({ people, frame: f }).path); whole(b.path, f.hoops * f.each);
    const [p, q] = [0, 1].map(i => around(spotTurn(f, i), f.away)); expect(Math.hypot(p![0] - q![0], p![2] - q![2])).toBeLessThan(900); for (const s of [0, 1]) for (const h of [0, 1]) expect(Math.abs(Math.sin(spotTurn(f, s) - hoopTurn(f, h)))).toBeGreaterThan(.55);
  });
  test("a second plan owes nothing to the one before it", () => { const people = [face("mona"), face("ride")], a = blood({ people }).path; blood({ people: [face("lincoln"), face("mona"), face("ride")] }); expect(blood({ people }).path).toEqual(a); });
  test("polishing brings the picture closer for every eye", () => {
    const people = [face("lincoln"), face("jemison")], f = frameFor(2), asks = balance(people.map(p => askFor(p, f)));
    const k = typescriptKernel(), plan = planner(k, "typescript"), miss = (polish: number) => { plan({ people, polish }); return asks.map((a, v) => { let s = 0; for (let i = 0; i < S * S; i++) { const d = k.tables.look[Math.min(8191, k.tables.dark[v * S * S + i]!)]! / 16 - a.target[i]!; s += d * d * a.care[i]!; } return s; }); };
    const rough = miss(0), fine = miss(6); fine.forEach((e, v) => expect(e).toBeLessThan(rough[v]!));
  });
  test("refuses more people than hoops", () => { expect(() => blood({ people: [face("mona"), face("ride"), face("lincoln")], frame: frameFor(2) })).toThrow(); });
  test("the sculpture on the first screen is one thread with no line used twice", () => { const f = frameFor(first.people); whole(first.path, f.hoops * f.each); });
});

describe("the frame", () => {
  test("no hoop stands in front of a face: each spot is as far from the hoops as it can be", () => { for (const n of [1, 2, 3, 4]) { const f = frameFor(n); for (let i = 0; i < f.hoops; i++) for (let h = 0; h < f.hoops; h++) expect(Math.abs(Math.sin(spotTurn(f, i) - hoopTurn(f, h)))).toBeGreaterThan(Math.sin(Math.PI / f.hoops / 2) - 1e-9); } });
  test("every nail is on the ball and no two are in one place", () => { for (const n of [2, 3, 4]) { const f = frameFor(n), N = nails(f); for (const p of N) expect(Math.hypot(...p)).toBeCloseTo(f.radius, 6); for (let i = 0; i < N.length; i++) for (let j = 0; j < i; j++) expect(Math.hypot(N[i]![0] - N[j]![0], N[i]![1] - N[j]![1], N[i]![2] - N[j]![2])).toBeGreaterThan(.1); } });
  test("nearer looks bigger", () => { const see = seen(around(0, 2000)); expect(see([0, 0, 0])).toEqual([0, 0, 1]); expect(see([100, 0, 1000])[0]).toBeCloseTo(200); expect(see([100, 50, -2000])[1]).toBeCloseTo(25); });
});

test("lines stay inside the picture, even for an eye close up", () => {
  const f = frameFor(3), at = nails(f).filter((_, i) => i % 6 === 0), M = at.length, V = 3, lines = new Int32Array(pairs(M) * MOST_VIEWS * 3), free = new Uint8Array(M * M); lay(at, [0, 1, 2].map(i => around(spotTurn(f, i), 700, i * 200)), 200, lines, free, 0);
  let some = 0; for (let c = 0; c < pairs(M) * V; c++) { const head = lines[c * 3]!, steps = head >>> 17; if (!steps) continue; some++; const start = (head & 131071) % (S * S), a = start / S, slope = lines[c * 3 + 2]! >> 11, p = lines[c * 3 + 1]!, end = p + slope * (steps - 1); expect(a + steps <= S && p >= 0 && end >= 0 && p >> 16 < S - 1 && end >> 16 < S - 1).toBe(true); }
  expect(some).toBeGreaterThan(1000);
});
test("everyone is asked for about the same thread at each height", () => {
  const f = frameFor(2), thread = (v: number) => -Math.log(Math.max(.004, ((v / 255) ** 2.2 - .02) / .98)), gap = (a: ReturnType<typeof heart>[]) => { let g = 0; for (let y = 40; y < 216; y++) { const s = a.map(p => { let n = 0; for (let i = y * S; i < y * S + S; i++) if (p.care[i]) n += thread(p.target[i]!); return n; }); g += Math.abs(s[0]! - s[1]!); } return g; };
  const make = () => [askFor(face("jemison"), f), askFor(face("mona"), f)]; expect(gap(balance(make()))).toBeLessThan(gap(make()) * .6);
});
