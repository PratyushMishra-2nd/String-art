// The sculpture solver's front door. Only the newest wish is answered, and the worker with its big tables is let go as soon as the thread is done.
import type { Plan, Stage, Wish } from "./plan.ts";
import type { Answer, Ask } from "./worker.ts";
let worker: Worker | null = null;
/** Stops winding and frees the memory. */
export function stop() { worker?.terminate(); worker = null; }
/** `tell` is called with the thread while it is being wound, when all of it is on, and again each time it gets better. */
export function wind(wish: Wish, tell: (p: Plan, stage: Stage) => void, fail: (e: Error) => void, only?: Plan["engine"]) {
  stop(); const w = worker = new Worker(new URL("air/worker.js", document.baseURI), { type: "module" }), end = (e: Error) => { if (worker === w) { stop(); fail(e); } };
  w.onmessage = ({ data: a }: MessageEvent<Answer>) => { if (worker !== w) return; if (!a.plan) return end(new Error(a.why)); if (a.stage === "done") stop(); tell(a.plan, a.stage!); }; w.onerror = e => end(new Error(e.message || "The solver did not start")); w.postMessage({ id: 1, wish, only } satisfies Ask);
}
