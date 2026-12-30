// Opens the maker's screens on their own. ?dark, ?two and ?new choose the design; otherwise it carries on with the last build.
import { startEngine } from "../../engine/index.ts";
import { bringBack, fromPaper, openMake, savedBuilds } from "../index.ts";
import { plan, wish } from "./sample.ts";
const root = document.getElementById("root")!, q = new URLSearchParams(location.search), engine = startEngine(), again = () => { root.textContent = "Closed"; };
(globalThis as Record<string, unknown>).made = (async () => {
  if (fromPaper() || q.has("back")) return bringBack(root, engine, again); const old = await savedBuilds(); if (old[0] && !q.has("new")) return openMake(root, { saved: old[0] }, engine, again);
  const w = wish(q.has("dark") ? "dark" : "light"); if (!q.has("two") && !q.has("dark")) return openMake(root, { plan, wish: w, name: q.get("name") ?? "Asha" }, engine, again);
  if (q.has("two")) { const g = w.portrait; w.lines = 4000; w.hidden = { grey: Uint8Array.from({ length: 65536 }, (_, i) => g.grey[(i >> 8) * 256 + 255 - (i & 255)]!), care: g.care }; } const p = await engine.solve(w); return openMake(root, { plan: p!, wish: w, name: q.get("name") ?? "Asha" }, engine, again);
})();
