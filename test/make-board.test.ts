import { describe, expect, test } from "bun:test";
import { boardMm, DEFAULT, label, layNails, metres, nailOf, problem, runsClockwise, shopping, spacing, usefulMarks, type Board } from "../src/make/board.ts";
import { linesOf } from "../src/make/lines.ts";
import opening from "../src/opening.json";

const usual: Board = { ringMm: 500, count: 240, gaps: [] }, mm = (b: Board) => { const k = boardMm(b); return layNails(b).map(([x, y]) => [x * k, y * k] as const); }, gap = (b: Board, i: number) => { const p = mm(b), a = p[i % b.count]!, c = p[(i + 1) % b.count]!; return Math.hypot(a[0] - c[0], a[1] - c[1]); };

describe("the board", () => {
  test("nail 240 is the top one, and 60, 120 and 180 are at 3, 6 and 9 o'clock", () => {
    const n = layNails(usual); expect(n[0]![0]).toBeCloseTo(.5); expect(n[0]![1]).toBeCloseTo(.022); expect(n[60]![0]).toBeCloseTo(.978); expect(n[120]![1]).toBeCloseTo(.978); expect(n[180]![0]).toBeCloseTo(.022);
    expect(label(0, 240)).toBe(240); for (let i = 0; i < 240; i++) expect(nailOf(label(i, 240), 240)).toBe(i); expect([0, 241, 1.5, NaN].map(v => nailOf(v, 240))).toEqual([-1, -1, -1, -1]);
  });
  test("every ring is the size it says", () => { for (const ringMm of [300, 500, 725]) { const p = mm({ ...usual, ringMm }); expect(Math.hypot(p[0]![0] - p[120]![0], p[0]![1] - p[120]![1])).toBeCloseTo(ringMm, 6); expect(gap({ ...usual, ringMm }, 7)).toBeCloseTo(spacing({ ...usual, ringMm }), 6); } });
  test("one wide gap keeps its measured width and the rest share what is left", () => {
    const b: Board = { ...usual, count: 237, gaps: [{ after: 237, mm: 21 }, { after: 100, mm: 4 }] }; expect(gap(b, 0)).toBeCloseTo(21, 6); expect(gap(b, 100)).toBeCloseTo(4, 6); expect(gap(b, 5)).toBeCloseTo(gap(b, 200), 6);
    let turn = 0; for (let i = 0; i < 237; i++) turn += 2 * Math.asin(gap(b, i) / 500); expect(turn).toBeCloseTo(2 * Math.PI, 6);
  });
  test("numbers that drift are put where they really are", () => { const b: Board = { ...usual, marks: { right: 64, bottom: 126, left: 183 } }, n = layNails(b); expect(n[64]![0]).toBeCloseTo(.978); expect(n[126]![1]).toBeCloseTo(.978); expect(n[183]![0]).toBeCloseTo(.022); expect(problem(b, .2, 2500)).toBeNull(); });
  test("numbers that run the other way are read from the marks", () => { const b: Board = { ...usual, marks: { right: 180, bottom: 120, left: 60 } }; expect(runsClockwise(b)).toBe(false); expect(layNails(b)[60]![0]).toBeCloseTo(.022); expect(problem(b, .2, 2500)).toBeNull(); });
  test("rounding to the nearest nail is not drift", () => { expect(usefulMarks({ right: 59, bottom: 119, left: 178 }, 237)).toBeUndefined(); expect(usefulMarks({ right: 65, bottom: 125, left: 185 }, 240)).toBeDefined(); });
  test("settings that cannot work are refused in words, and good ones pass", () => {
    expect(problem(usual, .2, 2500)).toBeNull(); expect(problem({ ...usual, count: 512, ringMm: 900 }, .2, 4000)).toBeNull();
    for (const [b, t, l, say] of [[{ ...usual, ringMm: 100 }, .2, 2500, "too small"], [{ ...usual, ringMm: 300, count: 300 }, .2, 2500, "too close"], [{ ...usual, count: 70 }, .2, 2500, "too far"], [usual, .9, 2500, "yarn"], [usual, .02, 2500, "snaps"], [usual, .2, 100, "300 lines"], [usual, NaN, 2500, "Check"], [{ ...usual, count: 600, ringMm: 1200 }, .2, 2500, "512"], [{ ...usual, ringMm: 200, count: 100 }, .3, 1000, "too heavy"],
      [{ ...usual, gaps: [{ after: 300, mm: 9 }] }, .2, 2500, "no nail 300"], [{ ...usual, marks: { right: 120, bottom: 60, left: 180 } }, .2, 2500, "in order"], [{ ...usual, gaps: [{ after: 3, mm: 9 }, { after: 3, mm: 8 }] }, .2, 2500, "twice"]] as const) expect(problem(b as Board, t, l)).toContain(say);
    const say = problem({ ...usual, ringMm: 300, count: 300 }, .2, 2500)!, most = +/Use (\d+)/.exec(say)![1]!; expect(problem({ ...usual, ringMm: 300, count: most }, .2, 1500)).toBeNull(); expect(problem({ ...usual, ringMm: 300, count: most + 1 }, .2, 1500)).not.toBeNull();
  });
  test("the opening portrait needs roughly the maker's length of thread", () => { const m = metres(layNails(usual), opening.path, boardMm(usual)); expect(linesOf(opening as never).length).toBe(opening.path.length - 1); expect(m / (opening.path.length - 1)).toBeGreaterThan(.25); expect(m).toBeLessThan(DEFAULT.lines * .5); });
});

test("the shopping list names thread as fine as the plan", () => {
  const need = { blue: 1700, yellow: 1800 }, what = (mm: number) => shopping(usual, false, need, mm).map(i => i.what).join(" ");
  expect(what(.12)).toContain("Blue 100 wt"); expect(what(.12)).not.toContain("ticket 120"); expect(what(.2)).toContain("Yellow polyester sewing thread, ticket 120");
  expect(shopping(usual, false, need, .12).find(i => i.id === "yellow")!.why).not.toContain("spools");
});
