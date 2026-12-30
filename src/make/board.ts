// The board on the table: where its nails really are, how much thread it takes, and which settings cannot work.
import type { Nail, Plan } from "../engine/contract.ts";

/** The ring's radius as a share of the board's picture. The same number the opening screen draws with. */
export const RADIUS = .478;
export const DEFAULT = { ringMm: 500, count: 240, threadMm: .2, lines: 4000, both: 4800 };
export const MOST_NAILS = 512;

export type Marks = { right: number; bottom: number; left: number };
export type Board = {
  ringMm: number;
  count: number;
  /** The nail number nearest 3, 6 and 9 o'clock, when they are not where they should be. The last nail is always at the top. */
  marks?: Marks;
  /** Gaps that differ from the rest: the gap after this nail number, measured straight across in mm. */
  gaps: { after: number; mm: number }[];
};

export const boardMm = (b: Pick<Board, "ringMm">) => b.ringMm / (2 * RADIUS);
/** The engine counts nails from 0. People read a clock: the top nail carries the highest number and nail 1 is next to it. */
export const label = (i: number, count: number) => i || count;
/** Back from the number on the board to the engine's nail, or -1 when no such nail exists. */
export const nailOf = (n: number, count: number) => Number.isInteger(n) && n >= 1 && n <= count ? n % count : -1;
export const spacing = (b: Pick<Board, "ringMm" | "count">) => b.ringMm * Math.sin(Math.PI / b.count);

const TAU = Math.PI * 2, arc = (mm: number, ring: number) => 2 * Math.asin(Math.min(1, mm / ring));

/** Which way the numbers run, read from the marks. */
export const runsClockwise = (b: Pick<Board, "marks" | "count">) => !b.marks || Math.abs(b.marks.right - b.count / 4) <= Math.abs(b.marks.left - b.count / 4);
/** Marks within a nail and a half of even spacing say nothing: the nearest nail to a mark is itself a rounding. */
export function usefulMarks(m: Marks, count: number): Marks | undefined {
  return ([[m.right, .25], [m.bottom, .5], [m.left, .75]] as const).every(([n, at]) => Math.abs(n - count * at) <= 1.5) ? undefined : m;
}

/** Angles from the top, in the direction the numbers run, for nails 0 to count. */
function angles(b: Board): number[] | string {
  const { count, marks } = b, cw = runsClockwise(b), wide = new Map(b.gaps.map(g => [g.after % count, arc(g.mm, b.ringMm)]));
  const stops: [nail: number, angle: number][] = [[0, 0]];
  if (marks) (cw ? [marks.right, marks.bottom, marks.left] : [marks.left, marks.bottom, marks.right]).forEach((n, i) => stops.push([n, (i + 1) * TAU / 4]));
  stops.push([count, TAU]);
  const out = [0];
  for (let s = 1; s < stops.length; s++) {
    const [n0, a0] = stops[s - 1]!, [n1, a1] = stops[s]!;
    if (n1 <= n0) return "Those nail numbers don't go round the ring in order. Check the numbers at 3, 6 and 9 o'clock again.";
    let set = 0, sum = 0; for (let i = n0; i < n1; i++) if (wide.has(i)) { set++; sum += wide.get(i)!; }
    const rest = n1 - n0 - set, each = rest ? (a1 - a0 - sum) / rest : 0, scale = rest ? 1 : (a1 - a0) / sum;
    if (rest && each * b.ringMm / 2 < 1.5) return "Those gaps leave no room for the other nails. Check the measurements, in millimetres.";
    for (let i = n0; i < n1; i++) out.push(out[i]! + (wide.has(i) ? wide.get(i)! * scale : each));
  }
  return out;
}
export function layNails(b: Board): Nail[] {
  const a = angles(b); if (typeof a === "string") throw new Error(a);
  const way = runsClockwise(b) ? 1 : -1;
  return a.slice(0, b.count).map(t => [.5 + RADIUS * Math.sin(way * t), .5 - RADIUS * Math.cos(t)]);
}

/** Why these settings cannot make a portrait, in words a person can act on. Null when they can. */
export function problem(b: Board, threadMm: number, lines: number): string | null {
  const n = b.count, cm = (mm: number) => `${+(mm / 10).toFixed(1)} cm`;
  if (!Number.isFinite(b.ringMm) || b.ringMm < 200) return "A ring under 20 cm is too small: the threads fill it before a face appears. Use 20 cm or more.";
  if (b.ringMm > 1200) return "A ring over 120 cm is more than this can plan. Use 120 cm or less.";
  if (!Number.isInteger(n) || n < 60) return "A face needs at least 60 nails, and it looks much better with 200 or more.";
  const gap = spacing(b), most = Math.min(MOST_NAILS, Math.floor(Math.PI / Math.asin(4 / b.ringMm)));
  if (gap < 4) return `${n} nails on a ${cm(b.ringMm)} ring sit ${gap.toFixed(1)} mm apart, too close to hammer or to get thread between. Use ${most} nails or fewer, or a bigger ring.`;
  if (n > MOST_NAILS) return `${n} nails is more than this can plan. Use ${MOST_NAILS} or fewer; 240 is plenty for a face.`;
  if (gap > 16) return `${n} nails on a ${cm(b.ringMm)} ring sit ${gap.toFixed(0)} mm apart, too far to draw a face. Use ${Math.ceil(Math.PI / Math.asin(16 / b.ringMm))} nails or more.`;
  if (!(threadMm >= .08)) return "Thread thinner than 0.08 mm snaps too easily and needs far too many lines. Check the measurement.";
  if (threadMm > .6) return "Thread thicker than 0.6 mm is closer to yarn, and it hides the face. Use sewing thread, about 0.2 mm.";
  if (threadMm / b.ringMm > .3 / 250) return `Thread ${+threadMm.toFixed(2)} mm thick is too heavy for a ${cm(b.ringMm)} ring: the face would fill in. Use thinner thread or a bigger ring.`;
  if (!Number.isInteger(lines) || lines < 300) return "Fewer than 300 lines won't show a face.";
  if (lines > 8000) return "More than 8,000 lines would take several weeks. Use thicker thread, a smaller ring or fewer lines.";
  for (const g of b.gaps) {
    if (nailOf(g.after, n) < 0) return `There is no nail ${g.after || ""} on a board with ${n} nails.`.replace("  ", " ");
    if (!(g.mm >= 1.5) || g.mm > b.ringMm / 3) return `A gap of ${g.mm || 0} mm after nail ${g.after} can't be right. Measure it in millimetres.`;
  }
  if (new Set(b.gaps.map(g => g.after)).size < b.gaps.length) return "The same gap is listed twice.";
  if (b.marks && Object.values(b.marks).some(m => nailOf(m, n) < 0)) return `The nail numbers at 3, 6 and 9 o'clock must be between 1 and ${n}.`;
  const a = angles(b); return typeof a === "string" ? a : null;
}

/** The maker's line count, scaled so other rings and threads cover the same share of the board. */
export const linesFor = (ringMm: number, threadMm: number, both = false) => Math.round(Math.max(600, Math.min(9000, (both ? DEFAULT.both : DEFAULT.lines) * (ringMm / DEFAULT.ringMm) * (DEFAULT.threadMm / threadMm))) / 50) * 50;
export const threadFromTurns = (widthMm: number, turns = 20) => Math.round(widthMm / turns * 1000) / 1000;

export function metres(nails: Nail[], path: number[], board: number, from = 0, to = path.length - 1) {
  let sum = 0; for (let i = from; i < to; i++) { const a = nails[path[i]!]!, b = nails[path[i + 1]!]!; sum += Math.hypot(a[0] - b[0], a[1] - b[1]); }
  return sum * board / 1000;
}
export const SPARE = 1.1;
/** Seconds a line takes: 7 to 13 on an ordinary board, 21 to 32 reported on a 90 cm hoop. */
export function secondsPerLine(ringMm: number): [number, number] { const k = Math.max(0, Math.min(1, (ringMm - 600) / 300)); return [7 + 14 * k, 13 + 19 * k]; }

export type Need = { black?: number; blue?: number; yellow?: number };
export const needs = (nails: Nail[], plan: Plan, board: number): Need => plan.second
  ? { blue: metres(nails, plan.path, board) * SPARE, yellow: metres(nails, plan.second.path, board) * SPARE }
  : { black: metres(nails, plan.path, board) * SPARE };
export type Item = { id: string; what: string; why: string; low: number; high: number };
/** Rough Indian prices from the maker's report (online listings, December 2026), scaled by size. */
export function shopping(b: Board, dark: boolean, need: Need, threadMm = DEFAULT.threadMm): Item[] {
  const side = Math.ceil((b.ringMm + 80) / 304.8 * 2) / 2, area = side * side, cm = Math.round(side * 30.48), items: Item[] = [];
  items.push({ id: "board", what: `MDF board, ${side} ft by ${side} ft (${cm} cm), 12 mm thick`, why: "A solid board doesn't warp the way a hoop does, and it leaves room for the numbers.", low: Math.round(area * 35 / 10) * 10, high: Math.round(area * 55 / 10) * 10 });
  const packs = Math.ceil(b.count * 1.1 / 300);
  items.push({ id: "nails", what: `${b.count} panel pins, 1 inch, 18 gauge, and ${Math.ceil(b.count / 10)} spare`, why: "Leave about 12 mm of each one showing.", low: 35 * packs, high: 120 * packs });
  const fine = threadMm < .16, spool = fine ? 2500 : 800, spools = (m: number) => Math.ceil(m / spool), said = (m: number) => `${(Math.ceil(m / 10) * 10).toLocaleString("en-IN")} m`;
  // 100 wt is about 10 grams a kilometre, which works out near 0.12 mm. No Indian listing was found, so the price is a guess from shops abroad.
  const thread = (id: string, name: string, m: number, extra: string) => items.push({ id, what: fine ? `${name} 100 wt polyester quilting thread, about 0.12 mm, ${said(m)}` : `${name} polyester sewing thread, ticket 120 (40/2), ${said(m)}`, why: `${spools(m) > 1 ? `That is ${spools(m)} spools of ${spool.toLocaleString("en-IN")} m, so plan ${spools(m) === 2 ? "one join" : `${spools(m) - 1} joins`}. ` : ""}${fine ? "Finer than ordinary sewing thread, and it snaps more easily. You may have to order it from abroad, and the price is a guess. " : ""}${extra}`.trim(), low: fine ? spools(m) * 900 : Math.ceil(spools(m) / 10) * 340, high: fine ? spools(m) * 2000 : Math.ceil(spools(m) / 10) * 340 });
  if (need.black) thread("thread", dark ? "White" : "Black", need.black, fine ? "" : "Usually sold as a box of ten. One big cone from a local shop can cost less.");
  if (need.blue) thread("blue", "Blue", need.blue, `Pick the brightest blue you can find.${fine ? "" : " Its price is a guess from black thread."}`);
  if (need.yellow) thread("yellow", "Yellow", need.yellow, `Pick the brightest yellow you can find.${fine ? "" : " Its price is a guess from black thread."}`);
  items.push({ id: "paint", what: `${dark ? "Black" : "White"} matt paint, paper prints, tape and a glue stick`, why: "Paint the board first and let it dry overnight.", low: 100, high: 300 });
  return items;
}
