// The line between the engine and the screens. Frozen: changing it needs the lead's yes.

/** A nail's place, 0 to 1 across the board's picture, x to the right and y down. Nails may be anywhere, unevenly spaced. */
export type Nail = [x: number, y: number];
export type Ground = "light" | "dark";

/** A person cut out of a photo and framed, before any tone work. Both pictures are SIZE by SIZE. */
export type Portrait = {
  /** Grey photo, 0 to 255, with the background already made flat. */
  grey: Uint8Array;
  /** How much each pixel matters: background low, face higher, eyes and mouth highest. */
  care: Uint8Array;
};
export const SIZE = 256;

export type Wish = {
  portrait: Portrait;
  /** Up to 512 nails. */
  nails: Nail[];
  /** Ignored for Two Faces, which is always on a light board. */
  ground: Ground;
  /** Real sizes in millimetres. `boardMm` is the width of the square picture the nails sit in. */
  threadMm: number;
  boardMm: number;
  /** The most lines in the finished plan, `wound` included. For Two Faces it counts both threads; about 4,000 suits. The engine stops sooner when no line helps. */
  lines: number;
  /** 1 is the recipe; 0 is flatter, 2 is harsher. */
  contrast: number;
  /** Nails already wound, in order. They stay, and the plan goes on from the last one. */
  wound?: number[];
  /** Two Faces only: the yellow thread already wound, and the order both colours went on. `wound` is then the blue thread. */
  woundSecond?: Plan["second"];
  /** The hidden person, for Two Faces. The first portrait is wound in blue, this one in yellow. */
  hidden?: Portrait;
};

export type Plan = {
  /** Nails in winding order, starting with `wound` when there is one. For Two Faces this is the blue thread. */
  path: number[];
  /** Two Faces only: the yellow thread's nails, and the order to wind in, as runs of lines of one colour. */
  second?: { path: number[]; runs: { colour: "blue" | "yellow"; lines: number }[] };
  /** Why it stopped. */
  stopped: "asked" | "nothing-helps";
  /** Milliseconds spent solving, and which engine did it. */
  ms: number;
  engine: "blood" | "typescript";
};

/** One engine lives in one worker. `solve` answers only the newest wish; older ones that have not started resolve to null. */
export type Engine = { solve(wish: Wish): Promise<Plan | null>; close(): void };
export type StartEngine = (options?: { only?: "blood" | "typescript" }) => Engine;
