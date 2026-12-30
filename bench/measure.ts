// The timings themselves, the same code for Node, Bun and a browser's worker.
import type { Nail, Plan, Portrait, Wish } from "../src/engine/contract.ts";
import { typescriptKernel, wasmKernel } from "../src/engine/kernel.ts";
import { solver, type Solve } from "../src/engine/solve.ts";
const mid = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1]!;
export function measure(faces: Portrait[], ring: (n: number) => Nail[], blood: BufferSource, c: BufferSource, rounds = 24) {
  const base = { nails: ring(240), ground: "light", threadMm: .2, boardMm: 510.2, lines: 3000, contrast: 1 } as const, at = (i: number) => faces[i % faces.length]!;
  const jobs: [string, (i: number) => Wish][] = [
    ["One person, 4,000 lines", i => ({ ...base, portrait: at(i), lines: 4000 })],
    ["One person, 2,000 lines", i => ({ ...base, portrait: at(i), lines: 2000 })],
    ["Light on dark, stops itself", i => ({ ...base, portrait: at(i), ground: "dark", lines: 5000 })],
    ["Fine thread: 300 nails, 0.12 mm, 6,000 lines", i => ({ ...base, portrait: at(i), nails: fine, threadMm: .12, lines: 6000 })],
    ["Two people, 300 nails, 0.12 mm, 8,000 lines", i => ({ ...base, portrait: at(i), hidden: at(i + 1), nails: fine, threadMm: .12, lines: 8000 })],
  ], fine = ring(300);
  const engines: [string, Solve][] = [["Blood", solver(wasmKernel(blood), "blood")], ["TypeScript", solver(typescriptKernel(), "typescript")], ["C with SIMD", solver(wasmKernel(c), "blood")]];
  const out = [`| Whole solve, ms | ${engines.map(e => e[0]).join(" | ")} |`, `|---|${"---|".repeat(engines.length)}`];
  for (const [name, wish] of jobs) {
    const ms: number[][] = engines.map(() => []);
    for (let r = 0; r < rounds + 6; r++) { let first = ""; for (let k = 0; k < engines.length; k++) { const e = (k + r) % engines.length, start = performance.now(), p: Plan = engines[e]![1](wish(r)), took = performance.now() - start, lines = JSON.stringify([p.path, p.second]); if (first && lines !== first) throw new Error(`${engines[e]![0]} gave other lines: ${name}`); first = lines; if (r >= 6) ms[e]!.push(took); } }
    out.push(`| ${name} | ${ms.map(m => mid(m).toFixed(1)).join(" | ")} |`);
  }
  return out;
}
