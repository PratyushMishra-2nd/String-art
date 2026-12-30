// Makes the portrait on the opening screen: a list of nails, solved from a prepared picture and weight map.
// Usage: bun tools/opening.ts <solver.ts> <picture.u> <weights.wf> [nails] [lines]
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [solver, picture, weights, nails = "240", lines = "2500"] = process.argv.slice(2), N = +nails, S = 192;
const { chords, ring, thickness, tone, typescript } = await import(pathToFileURL(resolve(solver!)).href);
const bytes = async (path: string) => new Uint8Array(await Bun.file(path).arrayBuffer());
const { id, geom, count, ends } = chords(ring(N), S), d = typescript.data(S, N, count, thickness(0.2, 510, S));
d.id.set(id); d.geom.set(geom); tone(d.lut); d.t.set(await bytes(picture!)); d.w.set(await bytes(weights!));
typescript.field(d); typescript.rows(d);
const done = typescript.lazy(d, +lines, 0), path = [0];
for (let i = 0; i < done; i++) { const [a, b] = ends[d.out[i]!]!; path.push(path.at(-1) === a ? b : a); }
await Bun.write("src/opening.json", JSON.stringify({ nails: N, path }));
console.log(`${done} lines, ${path.length} nails in the path`);
