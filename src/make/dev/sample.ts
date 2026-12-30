// A design to build with while the rest of the app is unfinished: the opening portrait, with a photo worked back from it.
import type { Plan, Wish } from "../../engine/contract.ts";
import opening from "../../opening.json";
import { boardMm, layNails } from "../board.ts";
import { portraitOf } from "../harm.ts";
import { linesOf } from "../lines.ts";
export const plan: Plan = { path: opening.path, stopped: "asked", ms: 0, engine: "typescript" };
const board = { ringMm: 500, count: 240, gaps: [] }, nails = layNails(board), mm = boardMm(board);
export const wish = (ground: "light" | "dark" = "light"): Wish => ({ portrait: portraitOf(nails, linesOf(plan), .2 / mm, "light"), nails, ground, threadMm: .2, boardMm: mm, lines: 2500, contrast: 1 });
