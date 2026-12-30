// The real shape of the board on the wall.
import { expect, test } from "bun:test";
import { circle } from "../src/thread.ts";
import { FOOT, NAIL, strands, TOP } from "../src/wall/strands.ts";
const w = { nails: circle(240), threadMm: .2, boardMm: 510 }, path = Array.from({ length: 4001 }, (_, i) => i * 97 % 240);

test("thread runs from nail to nail, and later lines lie higher", () => {
  const { threads } = strands({ path }, w), at = (n: number) => w.nails[n]!.map((v, k) => k ? (.5 - v) * 510 : (v - .5) * 510) as [number, number]; expect(threads.length).toBe(4000 * 8);
  for (let i = 0; i < 4000; i++) { const [x, y] = at(path[i]!), t = threads.subarray(i * 8, i * 8 + 8); expect(Math.hypot(t[0]! - x, t[1]! - y)).toBeCloseTo(NAIL.r + .1, 3); expect(t[5]!).toBeGreaterThan(FOOT); if (i) expect(t[2]!).toBeCloseTo(threads[i * 8 - 3]!, 5); }
  expect(threads[3999 * 8 + 5]!).toBeGreaterThan(threads[5]!);
});
test("a crowded nail never piles up past its head", () => { const { threads } = strands({ path: Array.from({ length: 2001 }, (_, i) => i % 2 ? 0 : 1 + i % 239) }, w); for (let i = 5; i < threads.length; i += 8) expect(threads[i]!).toBeLessThanOrEqual(TOP + 1e-3); expect(TOP).toBeLessThan(NAIL.tall); });
test("two people keep their colours and the winding order", () => {
  const { threads } = strands({ path: [0, 50, 100, 150], second: { path: [10, 60, 110], runs: [{ colour: "blue", lines: 2 }, { colour: "yellow", lines: 2 }, { colour: "blue", lines: 1 }] } }, w);
  expect(Array.from({ length: 5 }, (_, i) => threads[i * 8 + 7]!)).toEqual([1, 1, 2, 2, 1]); expect(threads[4 * 8 + 6]).toBe(1);
});
