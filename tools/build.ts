// Builds the page into dist/.
import { rm } from "node:fs/promises";
await rm("dist", { recursive: true, force: true });
const made = await Bun.build({ entrypoints: ["src/index.html"], outdir: "dist", minify: true });
if (!made.success) { console.error(made.logs); process.exit(1); }
for (const f of made.outputs) console.log(`${(f.size / 1024).toFixed(1).padStart(8)} KB  ${f.path.split(/[\\/]/).pop()}`);
