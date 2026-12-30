// One engine in one worker: a wish in, a plan out.
import type { Plan, Wish } from "./contract.ts";
import { pick } from "./pick.ts";
import file from "./thread.wasm" with { type: "file" };
export type Ask = { id: number; wish: Wish; only?: Plan["engine"] };
export type Answer = { id: number; plan?: Plan; why?: string };
const load = async () => { const here = import.meta.url, r = await fetch(here.startsWith("file:") ? new URL("thread.wasm", here) : new URL(file, here)); if (!r.ok) throw new Error(`thread.wasm: ${r.status}`); return r.arrayBuffer(); };
let engine: ReturnType<typeof pick> | undefined;
onmessage = async ({ data: { id, wish, only } }: MessageEvent<Ask>) => {
  let answer: Answer; try { answer = { id, plan: (await (engine ??= pick(load, only)))(wish) }; } catch (why) { answer = { id, why: why instanceof Error ? why.message : String(why) }; }
  postMessage(answer);
};
