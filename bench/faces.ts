// The four public-domain test portraits and a few boards, shared by the tests and the benchmark.
import type { Nail, Portrait, Wish } from "../src/engine/contract.ts";
import { readFileSync } from "node:fs";
export const bytes = (path: string) => new Uint8Array(readFileSync(new URL(path, import.meta.url)));
export const FACES = ["mona", "jemison", "ride", "lincoln"] as const;
export const face = (name: typeof FACES[number]): Portrait => ({ grey: bytes(`faces/${name}.grey`), care: bytes(`faces/${name}.care`) });
export const ring = (n = 240): Nail[] => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n; return [.5 + .49 * Math.sin(a), .5 - .49 * Math.cos(a)]; });
/** Hammered by hand: every nail a little off, always the same way. */
export const uneven = (n = 237): Nail[] => ring(n).map(([x, y], i) => [x + .004 * Math.sin(i * 12.9898), y + .004 * Math.sin(i * 78.233)]);
export const wish = (more: Partial<Wish> & Pick<Wish, "portrait">): Wish => ({ nails: ring(), ground: "light", threadMm: .2, boardMm: 510.2, lines: 3000, contrast: 1, ...more });
