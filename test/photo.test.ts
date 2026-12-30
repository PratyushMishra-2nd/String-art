// The photo step's own rules, on made-up faces, so no photo of a real person is needed here.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { SIZE } from "../src/engine/contract.ts";
import { judge, limits, say, suits } from "../src/photo/notes.ts";
import { blur, ring, shape, type Cut, type Measure, type Pt } from "../src/photo/shape.ts";
const n = SIZE, N = n * n, at = (x: number, y: number) => Math.round(y) * n + Math.round(x);
// a face 100 wide and 140 high in the middle, with the real numbers of the points the code uses
const OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109], EYES = [[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]];
const BROWS = [[70,63,105,66,107,55,65,52,53,46],[300,293,334,296,336,285,295,282,283,276]], LIPS = [61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146], INNER = [78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95], NOSE = [129,98,97,2,326,327,358,4];
function points(open = 0): Pt[] {
  const p = Array.from({ length: 478 }, () => ({ x: 128, y: 128 })), round = (ids: number[], x: number, y: number, w: number, h: number, from = Math.PI) => ids.forEach((id, i) => { const a = from + i / ids.length * 2 * Math.PI; p[id] = { x: x + w * Math.cos(a), y: y + h * Math.sin(a) }; });
  round(OVAL, 128, 128, 50, 70, -Math.PI / 2); round(EYES[0]!, 106, 113, 10, 5); round(EYES[1]!, 150, 113, 10, 5); round(BROWS[0]!, 106, 98, 13, 3); round(BROWS[1]!, 150, 98, 13, 3); round(NOSE, 128, 135, 9, 5); round(LIPS, 128, 163, 20, 8 + open / 2); round(INNER, 128, 163, 16, open / 2); p[168] = { x: 128, y: 113 }; return p;
}
type Rgb = [number, number, number];
/** Skin on the face, dark eyes and brows, and whatever `paint` adds. */
function face(skin: Rgb, back: Rgb, paint: (x: number, y: number) => Rgb | null = () => null, more: Partial<Cut> = {}, open = 0): Cut {
  const rgba = new Uint8ClampedArray(N * 4), person = new Float32Array(N), dark = skin.map(v => v * .3) as Rgb;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, inside = ((x - 128) / 50) ** 2 + ((y - 128) / 70) ** 2 < 1, eye = [106, 150].some(c => ((x - c) / 10) ** 2 + ((y - 113) / 5) ** 2 < 1 || Math.abs(x - c) < 12 && Math.abs(y - 98) < 3); person[i] = inside ? 1 : 0; rgba.set([...(inside ? paint(x, y) ?? (eye ? dark : skin) : back), 255], i * 4); }
  return { rgba, person, faces: [points(open)], ...more };
}
const pale: Rgb = [225, 185, 165], brown: Rgb = [165, 115, 85], deep: Rgb = [85, 55, 42], wall: Rgb = [250, 250, 250], cheek = at(105, 140), eye = at(106, 113), corner = at(60, 60);

describe("a portrait for the engine", () => {
  const { portrait: { grey, care } } = shape(face(brown, [30, 160, 40]));
  test("the backdrop is flat whatever was there", () => { const g = new Set<number>(); for (let i = 0; i < N; i++) if (ring[i] && Math.hypot((i % n - 128) / 50, ((i / n | 0) - 128) / 70) > 1.2) g.add(grey[i]!); expect(g.size).toBe(1); });
  test("care is highest on eyes, then nose, skin, backdrop, and nothing outside the ring", () => { expect(care[eye]!).toBeGreaterThan(50); expect(care[at(128, 135)]!).toBeGreaterThan(care[cheek]!); expect(care[cheek]!).toBeGreaterThan(care[corner]!); expect(care[corner]!).toBeGreaterThan(0); expect(care[0]).toBe(0); });
  test("plain skin has the care the engine reads the skin tone from", () => { expect(care[cheek]!).toBeGreaterThanOrEqual(20); expect(care[cheek]!).toBeLessThanOrEqual(40); });
});
describe("skin tone", () => {
  const made = [deep, brown, pale].map(s => shape(face(s, wall)).portrait.grey);
  test("dark skin stays darker than medium, and medium darker than light", () => { const [a, b, c] = made.map(g => g[cheek]!) as [number, number, number]; expect(a + 10).toBeLessThan(b); expect(b + 10).toBeLessThan(c); });
  test("dark skin keeps its eyes: the step from skin to eye uses at least half of the room below the skin", () => { for (const g of made) expect(g[cheek]! - g[eye]!).toBeGreaterThan(g[cheek]! * .5); });
  test("a dim photo of light skin does not turn it into dark skin", () => { const dim = shape(face(pale.map(v => v * .4) as Rgb, wall.map(v => v * .4) as Rgb)).portrait.grey; expect(Math.abs(dim[cheek]! - made[2]![cheek]!)).toBeLessThan(25); });
});
describe("mouths", () => {
  const lip = (x: number, y: number) => ((x - 128) / 20) ** 2 + ((y - 163) / 8) ** 2 < 1, beard = (x: number, y: number) => y > 143;
  test("lips in a dark beard do not turn white", () => { const g = shape(face(brown, wall, (x, y) => lip(x, y) ? [190, 120, 100] : beard(x, y) ? [35, 28, 25] : null)).portrait.grey; expect(g[at(128, 167)]!).toBeLessThan(g[cheek]! - 40); });
  test("shine on closed lips is held down to the skin", () => { const g = shape(face(brown, wall, (x, y) => lip(x, y) ? [255, 190, 185] : null)).portrait.grey; expect(g[at(128, 167)]!).toBeLessThan(g[cheek]! + 15); });
  test("teeth in a smile stay bright", () => { const g = shape(face(brown, wall, (x, y) => ((x - 128) / 16) ** 2 + ((y - 163) / 6) ** 2 < 1 ? [245, 240, 230] : ((x - 128) / 20) ** 2 + ((y - 163) / 14) ** 2 < 1 ? [150, 60, 60] : null, {}, 12)).portrait.grey; expect(g[at(128, 163)]!).toBeGreaterThan(g[cheek]! + 30); });
});
test("a second person is taken out, and the first is left whole", () => {
  const other = points().map(p => ({ x: p.x + 95, y: p.y })), both = face(brown, wall), alone = shape(both).portrait.grey; for (let i = 0; i < N; i++) if (((i % n - 223) / 50) ** 2 + (((i / n | 0) - 128) / 70) ** 2 < 1) { both.person[i] = 1; both.rgba.set([brown[0], brown[1], brown[2]], i * 4); }
  const g = shape({ ...both, others: [other] }).portrait.grey; expect(g[at(225, 128)]).toBe(g[corner]!); expect(Math.abs(g[cheek]! - alone[cheek]!)).toBeLessThan(6);
});
test("past the photo's edge there is only backdrop", () => { const inside = new Float32Array(N).map((_, i) => i % n > 90 ? 1 : 0), g = shape(face(brown, wall, undefined, { inside })).portrait.grey; expect(g[at(84, 128)]).toBe(g[corner]!); });
test("without a face the whole scene stays, and behind a pet it goes quiet", () => {
  const c = face(brown, wall), thing = shape({ ...c, faces: [], person: new Float32Array(N) }), pet = shape({ ...c, faces: [] }); expect(thing.measure).toBeNull(); expect(thing.portrait.grey[corner]!).toBeGreaterThan(230); expect(thing.portrait.grey[cheek]!).toBeLessThan(150);
  const back = .45 * 255; expect(Math.abs(pet.portrait.grey[corner]! - back)).toBeLessThan(Math.abs(thing.portrait.grey[corner]! - back) / 3);
});
test("the blur keeps a flat picture flat and the total of a dot", () => { expect(blur(new Float32Array(N).fill(.5), 9).every(v => Math.abs(v - .5) < 1e-4)).toBe(true); const dot = new Float32Array(N); dot[at(128, 128)] = 1; expect(blur(dot, 4).reduce((a, b) => a + b)).toBeCloseTo(1, 3); });

describe("what we tell people", () => {
  const good: Measure = { skin: .5, white: .9, uneven: .3, eyes: .6, range: 1, behind: 1, burnt: 0, fine: .1, glasses: 0, gap: 0, beard: 1 };
  test("nothing for a good photo", () => expect(judge(good)).toEqual([]));
  test("dark skin in good light is never called a dark photo", () => expect(judge({ ...good, skin: .1 })).toEqual([]));
  test("one plain reason for each problem", () => { expect(judge({ ...good, eyes: limits.eyes - .1 })).toEqual([say.shadow]); expect(judge({ ...good, behind: limits.behind + 1 })).toEqual([say.behind]); expect(judge({ ...good, white: limits.dark - .1 })).toEqual([say.dark]); expect(judge({ ...good, uneven: 2 })).toEqual([say.side]); expect(judge({ ...good, fine: .01 })).toEqual([say.blurry]); });
  test("a smile, glasses or a beard keep to the light board", () => { expect(suits(good)).toBe("both"); expect(suits({ ...good, gap: .07 })).toBe("light"); expect(suits({ ...good, glasses: .04 })).toBe("light"); expect(suits({ ...good, beard: .7 })).toBe("light"); });
});
test("our photo code asks for nothing from another site, and the models are here", () => {
  for (const f of readdirSync("src/photo").filter(f => f.endsWith(".ts"))) expect(readFileSync("src/photo/" + f, "utf8")).not.toMatch(/https?:\/\//);
  expect(readFileSync("src/photo/models/vision.js", "utf8")).not.toMatch(/https?:\/\/|pa\.googleapis|sendBeacon/); // the library as published reports its use to Google
  const size = (f: string) => statSync("src/photo/models/" + f).size; expect(size("face.task") + size("person.tflite") + size("parts.tflite")).toBeLessThan(8e6);
});
