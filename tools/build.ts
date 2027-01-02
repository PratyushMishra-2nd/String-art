// Builds the page and its workers into dist/. Bun does not bundle workers by itself, so every src/<part>/worker.ts is an entry of its own.
import { rm } from "node:fs/promises";
import { Glob } from "bun";
import { POLICY } from "./policy.ts";
await rm("dist", { recursive: true, force: true });
const workers = [...new Glob("src/*/worker.ts").scanSync(".")].map(p => p.replaceAll("\\", "/"));
// "See it on the wall" is a file of its own, fetched when asked for. Workers stay whole, so they start with one request.
for (const [entrypoints, splitting] of [[["src/index.html", "src/air.html", "src/build.html"], true], [workers, false]] as const) {
  const made = await Bun.build({ entrypoints: [...entrypoints], root: "src", outdir: "dist", minify: true, splitting }); if (!made.success) { for (const l of made.logs) console.error(l); process.exit(1); }
  for (const f of made.outputs) console.log(`${(f.size / 1024).toFixed(1).padStart(8)} KB  ${f.path.replaceAll("\\", "/").split("/dist/").pop()}`);
}
// Each page carries the policy itself. Workers only obey a header, so a host has to send it: Cloudflare Pages and Netlify read this file.
for (const name of ["dist/index.html", "dist/air.html", "dist/build.html"]) { const page = await Bun.file(name).text(); await Bun.write(name, page.replace("<head>", `<head><meta http-equiv="Content-Security-Policy" content="${POLICY}">`)); }
await Bun.write("dist/_headers", `/*\n  Content-Security-Policy: ${POLICY}\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n`);
