import { describe, expect, setDefaultTimeout, spyOn, test } from "bun:test";
setDefaultTimeout(30_000); // whole portraits are solved here, and a busy computer takes longer than five seconds
import { bytes, face, FACES, ring, uneven, wish } from "../bench/faces.ts";
import { draw } from "../bench/draw.ts";
import type { Nail, Plan, Portrait, Wish } from "../src/engine/contract.ts";
import { startEngine } from "../src/engine/index.ts";
import { typescriptKernel, wasmKernel } from "../src/engine/kernel.ts";
import { pick } from "../src/engine/pick.ts";
import { solver } from "../src/engine/solve.ts";
import { ask } from "../src/engine/tone.ts";

const wasm = bytes("../src/engine/thread.wasm"), blood = solver(wasmKernel(wasm), "blood"), typescript = solver(typescriptKernel(), "typescript");
const threads = ({ path, second, stopped }: Plan) => ({ path, second, stopped });
const some = Array.from({ length: 400 }, (_, i) => i * 97 % 237); // a wound start that is nothing like what the solver would choose
const square: Nail[] = Array.from({ length: 200 }, (_, i) => { const s = i / 50, k = s % 1; return [[k, 0], [1, k], [1 - k, 1], [0, 1 - k]][Math.floor(s)] as Nail; });
const half = blood(wish({ portrait: face("ride"), hidden: face("jemison"), lines: 1100 }));

describe("Blood and TypeScript give the same lines", () => {
  const cases: [string, Wish][] = [
    ...FACES.flatMap(f => (["light", "dark"] as const).map((ground): [string, Wish] => [`${f}, ${ground} board`, wish({ portrait: face(f), ground })])),
    ["uneven nails", wish({ portrait: face("ride"), nails: uneven() })],
    ["a square frame with nails on the very edge", wish({ portrait: face("mona"), nails: square })],
    ["lines already wound on uneven nails", wish({ portrait: face("jemison"), nails: uneven(), wound: some })],
    ["lines already wound on a dark board", wish({ portrait: face("lincoln"), nails: uneven(), wound: some, ground: "dark" })],
    ["very thick thread", wish({ portrait: face("mona"), threadMm: 3 })],
    ["fine thread, 300 nails, harsher", wish({ portrait: face("mona"), threadMm: .12, nails: ring(300), lines: 6000, contrast: 1.6 })],
    ["the most nails allowed", wish({ portrait: face("ride"), nails: ring(512) })],
    ["Two Faces", wish({ portrait: face("jemison"), hidden: face("lincoln"), lines: 4000 })],
    ["Two Faces, planned again part-way", wish({ portrait: face("ride"), hidden: face("jemison"), lines: 4000, nails: uneven(240), wound: half.path, woundSecond: half.second })],
  ];
  test.each(cases)("%s", (_, w) => { const a = blood(w), b = typescript(w); expect(a.path.length).toBeGreaterThan(150); expect(threads(a)).toEqual(threads(b)); expect([a.engine, b.engine]).toEqual(["blood", "typescript"]); });
});

describe("a plan can be wound", () => {
  const long = (nails: Nail[], path: number[]) => path.slice(1).every((n, i) => Math.hypot(nails[n]![0] - nails[path[i]!]![0], nails[n]![1] - nails[path[i]!]![1]) > .12);
  const once = (path: number[]) => new Set(path.slice(1).map((n, i) => [n, path[i]!].sort((a, b) => a - b).join())).size === path.length - 1;
  test("one unbroken thread, no line twice, no line too short", () => { for (const nails of [ring(), uneven()]) { const { path } = blood(wish({ portrait: face("jemison"), nails })); expect(path.every(n => Number.isInteger(n) && n >= 0 && n < nails.length)).toBe(true); expect(once(path)).toBe(true); expect(long(nails, path)).toBe(true); } });
  test("a shorter plan is the start of a longer one", () => { const all = blood(wish({ portrait: face("mona") })).path; for (const lines of [0, 1, 777, 2000]) expect(blood(wish({ portrait: face("mona"), lines })).path).toEqual(all.slice(0, lines + 1)); });
  test("wound lines stay, count towards the total, and the thread goes on from the last nail", () => {
    const w = wish({ portrait: face("ride"), nails: uneven(), wound: some }), { path, stopped } = blood(w); expect(path.slice(0, some.length)).toEqual(some); expect(path.length - 1).toBe(3000); expect(stopped).toBe("asked"); expect(once(path.slice(some.length - 1))).toBe(true);
    expect(blood({ ...w, lines: 100 }).path).toEqual(some); });
  test("it stops by itself when nothing helps", () => { const p = blood(wish({ portrait: face("ride"), ground: "dark", lines: 9000 })); expect(p.stopped).toBe("nothing-helps"); expect(p.path.length).toBeLessThan(4000); });
  test("Two Faces: the runs account for both threads, and a shorter plan is the start of a longer one", () => {
    const w = wish({ portrait: face("jemison"), hidden: face("ride"), lines: 4000 }), p = blood(w), sum = (c: string) => p.second!.runs.filter(r => r.colour === c).reduce((s, r) => s + r.lines, 0); expect([sum("blue"), sum("yellow")]).toEqual([p.path.length - 1, p.second!.path.length - 1]); expect(sum("blue") + sum("yellow")).toBe(4000); expect(once(p.path) && once(p.second!.path)).toBe(true);
    const s = blood({ ...w, lines: 1600 }); expect(s.path).toEqual(p.path.slice(0, s.path.length)); expect(s.second!.path).toEqual(p.second!.path.slice(0, s.second!.path.length)); });
  test("Two Faces: a replan keeps both threads and finishes the run in hand", () => { const p = blood(wish({ portrait: face("ride"), hidden: face("jemison"), lines: 2000, wound: half.path, woundSecond: half.second })); expect(half.second!.runs.at(-1)!.lines).toBe(100); expect(p.path.slice(0, half.path.length)).toEqual(half.path); expect(p.second!.path.slice(0, half.second!.path.length)).toEqual(half.second!.path); expect(p.second!.runs.slice(0, 5).map(r => r.lines)).toEqual([250, 250, 250, 250, 250]); });
  test("the drawing looks like the photo, on both boards", () => {
    for (const ground of ["light", "dark"] as const) { const p = face("mona"), w = wish({ portrait: p, ground }), out = draw(w.nails, [{ path: blood(w).path, ink: ground === "dark" ? [.85, .85, .85] : [.02, .02, .02] }], .2, 510.2, ground === "dark" ? [.02, .02, .02] : [1, 1, 1]);
      const cells = Array.from({ length: 1600 }, (_, i) => [i % 40, i / 40 | 0] as const).filter(([x, y]) => Math.hypot(x - 19.5, y - 19.5) < 17), a = cells.map(([x, y]) => { let s = 0; for (let j = 0; j < 15; j++) for (let i = 0; i < 15; i++) s += out[((y * 15 + j) * 600 + x * 15 + i) * 3]!; return Math.sqrt(s); }), b = cells.map(([x, y]) => { let s = 0; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) s += p.grey[(Math.floor(y * 6.4) + j) * 256 + Math.floor(x * 6.4) + i]!; return s; });
      const mean = (v: number[]) => v.reduce((s, q) => s + q, 0) / v.length, ma = mean(a), mb = mean(b); let t = 0, u = 0, v = 0; a.forEach((q, i) => { t += (q - ma) * (b[i]! - mb); u += (q - ma) ** 2; v += (b[i]! - mb) ** 2; }); expect(t / Math.sqrt(u * v)).toBeGreaterThan(.75); } });
});

test("lips in a dark beard are never asked to be lighter than the skin, and teeth still are", () => {
  const grey = new Uint8Array(65536).fill(115), care = new Uint8Array(65536).fill(10), out = new Uint8Array(65536), block = (x: number, y: number, w: number, h: number, g: number, c: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { grey[j * 256 + i] = g; care[j * 256 + i] = c; } }, at = (x: number, y: number) => out[y * 256 + x]!;
  block(70, 40, 116, 180, 170, 30); block(80, 140, 96, 70, 30, 30); block(110, 160, 36, 9, 150, 60);
  for (const ground of ["light", "two"] as const) { ask({ grey, care }, ground, 1, out); expect(at(128, 164)).toBeGreaterThan(at(90, 180)); expect(at(128, 164)).toBeLessThanOrEqual(at(128, 80)); }
  block(110, 160, 36, 9, 250, 60); for (const ground of ["light", "dark"] as const) { ask({ grey, care }, ground, 1, out); expect(at(128, 164)).toBeGreaterThan(at(128, 80) + 25); }
});

test("Two Faces: daylight shows the front person and blue light the hidden one, each across the whole face", () => {
  const kernel = wasmKernel(wasm), look = kernel.tables.look, like = (light: Uint16Array, p: Portrait) => { // how well light and photo agree, in blocks of 6 pixels where the face is
    const got: number[] = [], want: number[] = []; for (let y = 0; y < 252; y += 6) for (let x = 0; x < 252; x += 6) { let g = 0, w = 0, c = 0; for (let k = 0; k < 36; k++) { const i = (y + (k / 6 | 0)) * 256 + x + k % 6; g += look[light[i]! >> 3]!; w += p.grey[i]!; c += p.care[i]!; } if (c > 36 * 24) { got.push(g); want.push(w); } }
    const mean = (v: number[]) => v.reduce((s, q) => s + q, 0) / v.length, a = mean(got), b = mean(want); let t = 0, u = 0, v = 0; got.forEach((g, i) => { t += (g - a) * (want[i]! - b); u += (g - a) ** 2; v += (want[i]! - b) ** 2; }); return t / Math.sqrt(u * v); };
  for (const [front, back] of [["ride", "jemison"], ["jemison", "ride"], ["ride", "lincoln"]] as const) { solver(kernel, "blood")(wish({ portrait: face(front), hidden: face(back), nails: ring(300), threadMm: .12, lines: 8000 })); expect(like(kernel.tables.eye, face(front))).toBeGreaterThan(.82); expect(like(kernel.tables.blue, face(back))).toBeGreaterThan(.75); }
});

describe("skin", () => {
  const asked = (p: Portrait) => { const out = new Uint8Array(65536); ask(p, "light", 1, out); return out; };
  test("dark skin is asked for much darker than light skin, and teeth in it stay light", () => {
    const person = (tone: number) => { const grey = new Uint8Array(65536).fill(115), care = new Uint8Array(65536).fill(10); for (let y = 40; y < 220; y++) for (let x = 70; x < 186; x++) { const i = y * 256 + x, teeth = y > 150 && y < 162 && x > 105 && x < 150; grey[i] = teeth ? 235 : tone + (x * 7 + y * 13) % 9; care[i] = teeth ? 60 : 28; } return asked({ grey, care }); }, at = 90 * 256 + 128, mouth = 156 * 256 + 128;
    const dark = person(95), light = person(180); expect(light[at]! - dark[at]!).toBeGreaterThan(70); expect(dark[mouth]! - dark[at]!).toBeGreaterThan(60); });
  test("rubbing an eye, a smile or the whole face hardly changes the tones asked for", () => { for (const n of FACES) { const p = face(n), plain = asked(p); for (const [x0, x1, y0, y1] of [[80, 176, 95, 115], [95, 160, 150, 185], [60, 196, 50, 210]] as const) { const care = p.care.map((c, i) => { const x = i % 256, y = i >> 8; return x > x0 && x < x1 && y > y0 && y < y1 ? c + 22 : c; }); const now = asked({ grey: p.grey, care }); expect(Math.max(...now.map((v, i) => Math.abs(v - plain[i]!)))).toBeLessThan(8); } } });
});

test("a light-thread portrait does not burn out: most of the face keeps room above it, and hair is much darker than skin", () => {
  const kernel = wasmKernel(wasm), p = face("jemison"); solver(kernel, "blood")(wish({ portrait: p, ground: "dark", nails: ring(300), threadMm: .12, lines: 6000 }));
  const seen = (keep: (i: number) => boolean) => { let s = 0, n = 0; for (let i = 0; i < 65536; i++) if (p.care[i]! > 0 && keep(i)) { s += kernel.tables.look[Math.min(8191, kernel.tables.dark[i]!)]! / 4080; n++; } return s / n; }, skin = seen(i => p.care[i]! >= 25 && p.grey[i]! > 150), hair = seen(i => p.care[i]! < 15 && p.grey[i]! < 40);
  expect(skin).toBeLessThan(.8); expect(skin - hair).toBeGreaterThan(.12);
});

describe("when something is wrong", () => {
  const w = wish({ portrait: face("mona"), lines: 500 }), right = typescript(w).path;
  test.each([["the .wasm is damaged", async () => wasm.slice(0, 9000)], ["the .wasm is not wasm", async () => new TextEncoder().encode("<!doctype html>")], ["the .wasm cannot be fetched", async () => { throw new Error("404"); }]] as [string, () => Promise<BufferSource>][])("TypeScript takes over when %s", async (_, load) => { const p = (await pick(load))(w); expect(p.engine).toBe("typescript"); expect(p.path).toEqual(right); await expect(pick(load, "blood")).rejects.toThrow(); });
  test("TypeScript takes over when Blood fails while solving, and stays", async () => {
    const quiet = spyOn(console, "warn").mockImplementation(() => {}), real = WebAssembly.Instance; let calls = 0;
    WebAssembly.Instance = function (m: WebAssembly.Module) { const x = new real(m, {}).exports; return { exports: { ...x, sa_wind: () => { calls++; throw new WebAssembly.RuntimeError("unreachable"); } } }; } as unknown as typeof real;
    try { const solve = await pick(async () => wasm), p = solve(w); expect(p.engine).toBe("typescript"); expect(p.path).toEqual(right); expect(solve(w).engine).toBe("typescript"); expect(calls).toBe(1); } finally { WebAssembly.Instance = real; quiet.mockRestore(); } });
  test("a wish that makes no sense is refused, and the next one still works", async () => { const solve = await pick(async () => wasm); for (const bad of [{ nails: ring(513) }, { wound: [0, 999] }, { threadMm: NaN }, { nails: [[0, 0], [NaN, 1]] as Nail[] }]) expect(() => solve({ ...w, ...bad })).toThrow(); expect(solve(w)).toMatchObject({ engine: "blood", path: right }); });
});

describe("the worker", () => {
  const w = wish({ portrait: face("mona") });
  test("answers the newest wish and drops the ones that never started", async () => { const e = startEngine(), [a, b, c] = await Promise.all([e.solve(w), e.solve({ ...w, lines: 100 }), e.solve({ ...w, lines: 200 })]); expect(a!.path.length).toBe(3001); expect(a!.engine).toBe("blood"); expect(b).toBeNull(); expect(c!.path).toEqual(a!.path.slice(0, 201)); e.close(); });
  test("can be told to use TypeScript", async () => { const e = startEngine({ only: "typescript" }), p = await e.solve({ ...w, lines: 100 }); expect(p!.engine).toBe("typescript"); e.close(); });
  test("a wish that cannot be sent to the worker fails alone, whether the engine is free or busy", async () => {
    const e = startEngine(), odd = { ...w, extra: () => 1 } as Wish, gone = new Uint8Array(65536); structuredClone(gone, { transfer: [gone.buffer] });
    const ends = (p: Promise<Plan | null>) => Promise.race([p.then(v => v && v.path.length - 1, () => "refused"), Bun.sleep(6000).then(() => "hangs")]);
    try { expect(await ends(e.solve(odd))).toBe("refused"); expect(await ends(e.solve({ ...w, portrait: { grey: gone, care: gone } }))).toBe("refused"); expect(await ends(e.solve({ ...w, lines: 100 }))).toBe(100);
      expect(await Promise.all([e.solve(w), e.solve({ ...w, lines: 200 }), e.solve(odd)].map(ends))).toEqual([3000, 200, "refused"]); expect(await ends(e.solve({ ...w, lines: 100 }))).toBe(100); } finally { e.close(); } }, 30000);
  test("a waiting wish does not change when the caller reuses its photo", async () => { const e = startEngine(), grey = w.portrait.grey.slice(), first = e.solve(w), waiting = e.solve({ ...w, portrait: { ...w.portrait, grey } }); grey.fill(0); expect((await waiting)!.path).toEqual((await first)!.path); e.close(); });
  test("reports a bad wish, and a closed engine never leaves a wish hanging", async () => { const e = startEngine(); await expect(e.solve({ ...w, nails: [] })).rejects.toThrow("nails"); const last = e.solve(w); e.close(); expect(await last).toBeNull(); await expect(e.solve(w)).rejects.toThrow("closed"); });
});
