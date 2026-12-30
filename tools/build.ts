// Builds the page and its workers into dist/. Bun does not bundle workers by itself, so every src/<part>/worker.ts is an entry of its own.
import { rm } from "node:fs/promises";
import { Glob } from "bun";
await rm("dist", { recursive: true, force: true });
const workers = [...new Glob("src/*/worker.ts").scanSync(".")].map(p => p.replaceAll("\\", "/"));
const made = await Bun.build({ entrypoints: ["src/index.html", ...workers], root: "src", outdir: "dist", minify: true });
if (!made.success) { for (const l of made.logs) console.error(l); process.exit(1); }
for (const f of made.outputs) console.log(`${(f.size / 1024).toFixed(1).padStart(8)} KB  ${f.path.replaceAll("\\", "/").split("/dist/").pop()}`);
