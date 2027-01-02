// One sculpture solver in one worker: portraits in, thread out, first a whole one and then better ones.
import { typescriptKernel, wasmKernel } from "./kernel.ts";
import { planner, type Plan, type Wish } from "./plan.ts";
import file from "./air.wasm" with { type: "file" };
export type Ask = { id: number; wish: Wish; only?: Plan["engine"] };
export type Answer = { id: number; plan?: Plan; done?: boolean; why?: string };
type Go = ReturnType<typeof planner>; const say = (a: Answer) => postMessage(a);
async function blood(): Promise<Go> { const r = await fetch(new URL(file, import.meta.url)); if (!r.ok) throw new Error(`air.wasm: ${r.status}`); return planner(wasmKernel(await r.arrayBuffer()), "blood"); }
let go: Promise<Go> | null = null; const plain = () => planner(typescriptKernel(), "typescript");
onmessage = async ({ data: { id, wish, only } }: MessageEvent<Ask>) => {
  const run = async () => (await go!)(wish, (plan, done) => say({ id, plan, done }));
  try { go ??= only === "typescript" ? Promise.resolve(plain()) : blood().catch(e => { if (only) throw e; return plain(); }); await run(); }
  catch (why) { // Blood stopped part-way: its twin gives the same thread
    try { if (only) throw why; go = Promise.resolve(plain()); await run(); } catch (e) { say({ id, why: e instanceof Error ? e.message : String(e) }); } }
};
