// The sculpture solver's front door. Only the newest wish is answered.
import type { Plan, Wish } from "./plan.ts";
import type { Answer, Ask } from "./worker.ts";
let worker: Worker | null = null, count = 0, now: { id: number; tell: (p: Plan, done: boolean) => void; fail: (e: Error) => void } | null = null;
/** `tell` is called with the whole thread as soon as there is one, and again each time it gets better. */
export function wind(wish: Wish, tell: (p: Plan, done: boolean) => void, fail: (e: Error) => void, only?: Plan["engine"]) {
  if (!worker) { worker = new Worker(new URL("air/worker.js", document.baseURI), { type: "module" }); worker.onmessage = ({ data: a }: MessageEvent<Answer>) => { if (a.id !== now?.id) return; a.plan ? now.tell(a.plan, !!a.done) : now.fail(new Error(a.why)); }; worker.onerror = e => { worker?.terminate(); worker = null; now?.fail(new Error(e.message || "The solver did not start")); }; }
  now = { id: ++count, tell, fail }; worker.postMessage({ id: count, wish, only } satisfies Ask);
}
