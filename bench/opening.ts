// Winds the portrait on the opening screen with the shipping engine. Usage: bun bench/opening.ts
import { writeFileSync } from "node:fs";
import { wasmKernel } from "../src/engine/kernel.ts";
import { solver } from "../src/engine/solve.ts";
import { bytes, face, wish } from "./faces.ts";
const { path, stopped } = solver(wasmKernel(bytes("../src/engine/thread.wasm")), "blood")(wish({ portrait: face("mona"), lines: 4000 }));
writeFileSync(new URL("../src/opening.json", import.meta.url), JSON.stringify({ nails: 240, path }));
console.log(`${path.length - 1} lines (${stopped})`);
