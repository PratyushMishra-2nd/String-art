// Which kernel to solve on: Blood when it loads and keeps working, its TypeScript twin when it does not. Both give the same lines.
import type { Plan, Wish } from "./contract.ts";
import { typescriptKernel, wasmKernel } from "./kernel.ts";
import { solver, type Solve } from "./solve.ts";
/** `load` fetches the .wasm. A wish that is wrong in itself fails the same way on both, so it still reaches the caller as an error. */
export async function pick(load: () => Promise<BufferSource>, only?: Plan["engine"]): Promise<Solve> {
  const plain = () => solver(typescriptKernel(), "typescript"); if (only === "typescript") return plain();
  let now: Solve;
  try { now = solver(wasmKernel(await load()), "blood"); } catch (why) { if (only) throw why; return plain(); }
  if (only) return now;
  let safe = false;
  return (w: Wish) => { if (safe) return now(w); try { return now(w); } catch (why) { const twin = plain(), plan = twin(w); now = twin; safe = true; console.warn("Blood stopped, so TypeScript took over.", why); return plan; } };
}
