// The engine's front door. The page asks; a worker solves; only the newest wish is worth solving.
import type { Plan, StartEngine, Wish } from "./contract.ts";
import type { Answer, Ask } from "./worker.ts";
type Job = { id: number; wish: Wish; done: (p: Plan | null) => void; fail: (why: Error) => void };
export const startEngine: StartEngine = ({ only } = {}) => {
  // In the built page this file sits at the top of dist/ and the worker in dist/engine/. Under Bun and in tests they are neighbours.
  const worker = new Worker(new URL(import.meta.url.endsWith(".ts") ? "./worker.ts" : "./engine/worker.js", import.meta.url), { type: "module" });
  let count = 0, busy: Job | null = null, next: Job | null = null, dead: Error | null = null;
  const go = () => { busy = next; next = null; if (busy) worker.postMessage({ id: busy.id, wish: busy.wish, only } satisfies Ask); };
  const stop = (why: Error | null) => { for (const j of [busy, next]) why ? j?.fail(why) : j?.done(null); busy = next = null; worker.terminate(); };
  worker.onmessage = ({ data }: MessageEvent<Answer>) => { if (data.id !== busy?.id) return; const j = busy; data.plan ? j.done(data.plan) : j.fail(new Error(data.why)); go(); };
  worker.onerror = e => { if (!dead) stop(dead = new Error(e.message || "the engine's worker did not start")); };
  return {
    // The copy is taken here, so a wish that cannot be sent to the worker fails on its own, and one that waits does not change under us.
    solve: async asked => { const wish = structuredClone(asked); return new Promise((done, fail) => { if (dead) return fail(dead); next?.done(null); next = { id: ++count, wish, done, fail }; if (!busy) go(); }); },
    close() { if (!dead) { dead = new Error("the engine is closed"); stop(null); } },
  };
};
