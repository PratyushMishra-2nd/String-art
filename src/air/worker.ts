// One sculpture solver in one worker: portraits in, thread out, first a whole one and then better ones.
import { typescriptKernel, wasmKernel } from "./kernel.ts";
import { frameFor, spotsOf } from "./frame.ts";
import { planner, type Plan, type Stage, type Wish } from "./plan.ts";
import file from "./air.wasm" with { type: "file" };
export type Ask = { id: number; wish: Wish; only?: Plan["engine"] };
export type Answer = { id: number; plan?: Plan; stage?: Stage; why?: string };
type Go = ReturnType<typeof planner>; const say = (a: Answer) => postMessage(a);
/** The tables for five and six people take eight times the memory, so they are only made for them. */
type Size = [nails: number, views: number]; const sizeFor = (w: Wish): Size => { const f = w.frame ?? frameFor(w.people.length), n = f.hoops * f.each, v = spotsOf(f); return n <= 720 && v <= 4 ? [720, 4] : [n, v]; };
async function blood(size: Size): Promise<Go> { const r = await fetch(new URL(file, import.meta.url)); if (!r.ok) throw new Error(`air.wasm: ${r.status}`); return planner(wasmKernel(await r.arrayBuffer(), ...size), "blood"); }
let go: Promise<Go> | null = null, made = ""; const plain = (size: Size) => planner(typescriptKernel(...size), "typescript");
onmessage = async ({ data: { id, wish, only } }: MessageEvent<Ask>) => {
  const size = sizeFor(wish); if (made !== size.join()) { go = null; made = size.join(); } const run = async () => (await go!)(wish, (plan, stage) => say({ id, plan, stage }));
  try { go ??= only === "typescript" ? Promise.resolve(plain(size)) : blood(size).catch(e => { if (only) throw e; return plain(size); }); await run(); }
  catch (why) { // Blood stopped part-way: its twin gives the same thread
    try { if (only) throw why; go = Promise.resolve(plain(size)); await run(); } catch (e) { say({ id, why: e instanceof Error ? e.message : String(e) }); } }
};
