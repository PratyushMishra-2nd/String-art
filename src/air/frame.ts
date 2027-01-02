// The real object: hoops that cross at the top and bottom, like the outlines of a ball, with nails all the way round each.
// Millimetres. 0, 0, 0 is the middle of the ball, y is up, and the first person is seen from the +z side.
export type V3 = [x: number, y: number, z: number];
export type Frame = {
  /** How many hoops, which is also how many magic spots there can be. */ hoops: number;
  /** Nails on each hoop. */ each: number;
  /** From the middle of the ball to the thread on a nail. */ radius: number;
  threadMm: number;
  /** From the middle of the ball to the eye at a magic spot. */ away: number;
  /** Where the magic spots and the hoops are, in radians round the ball, when they are not evenly spread. */ spots?: number[]; turns?: number[];
  /** Everyone's eyes are put in the same place, so that one face turns into the next. */ eyes?: boolean;
};
const DEG = Math.PI / 180;
/** How far the rod of a hoop lies outside the thread, in millimetres. */
export const HOOPS_OUT = 15;
export const MOST_PEOPLE = 6;
/** Two hoops for one or two people, and one more for each person after that. Five and six need more nails to stay clear. */
export const frameFor = (people: number): Frame => { const hoops = Math.max(2, Math.min(MOST_PEOPLE, people)); return { hoops, each: [320, 240, 180, 240, 200][hoops - 2]!, radius: 360, threadMm: .12, away: 2000 }; };
/** Two people one step apart, about 90 cm on the floor. */
export const stepFrame = (): Frame => ({ ...frameFor(2), spots: [0, 25 * DEG], turns: [-37.5 * DEG, 62.5 * DEG] }); // the hoops stand wide on both sides of the walk
/** One person at two, three or four ages, each a step from the last. The hoops stand to the side, so the walk from the first age to the last is never crossed by one. */
export function growFrame(ages: number): Frame { if (ages < 3) return stepFrame(); if (ages > 4) return { ...frameFor(ages), eyes: true }; const three = ages === 3, at = (a: number[]) => a.map(v => v * DEG); return { ...frameFor(3), spots: at(three ? [0, 30, 60] : [0, 25, 50, 75]), turns: at(three ? [92, 120, 148] : [112, 127.5, 143]) }; }
/** How many magic spots there are, and whether they are close enough for one face to turn into the next. */
export const spotsOf = (f: Frame) => f.spots?.length ?? f.hoops, aligned = (f: Frame) => !!f.spots || !!f.eyes;
/** Which way each magic spot lies from the ball, in radians. Spots are halfway between hoops, so no hoop is ever in front of a face. */
export const spotTurn = (f: Frame, i: number) => f.spots?.[i] ?? i * Math.PI / f.hoops;
export const hoopTurn = (f: Frame, i: number) => f.turns?.[i] ?? (i + .5) * Math.PI / f.hoops;
export const around = (turn: number, away: number, y = 0): V3 => [Math.sin(turn) * away, y, Math.cos(turn) * away];
/** The wood of a real hoop: how thick, and how far the thread lies beside the middle of it, in millimetres. */
export const WOOD = 12, BESIDE = 9;
/** At the top and bottom all hoops meet. Nails closer than this to the middle line would sit inside the joint, so nothing is wound on them. */
export function hub(f: Frame) { const t = Array.from({ length: f.hoops }, (_, h) => ((hoopTurn(f, h) % Math.PI) + Math.PI) % Math.PI).sort((a, b) => a - b), gap = Math.min(...t.map((v, i) => (t[i + 1] ?? t[0]! + Math.PI) - v)); return (BESIDE + WOOD / 2) / Math.tan(gap / 2) + 4; }
/** Every nail, hoop after hoop, clockwise from the top. Each hoop starts a little later than the last, so nails do not meet where hoops cross. */
export function nails(f: Frame): V3[] {
  const o: V3[] = []; for (let h = 0; h < f.hoops; h++) { const t = hoopTurn(f, h); for (let i = 0; i < f.each; i++) { const a = 2 * Math.PI * (i + h / f.hoops) / f.each, r = f.radius * Math.sin(a); o.push([r * Math.sin(t), f.radius * Math.cos(a), r * Math.cos(t)]); } } return o;
}
/** How an eye at `eye`, looking at the middle of the ball, sees a point: where it crosses the upright plane through the middle, and how much bigger it looks than it would there. */
export function seen(eye: V3) {
  const D = Math.hypot(...eye), f = eye.map(v => -v / D) as V3, l = Math.hypot(f[0], f[2]), r: V3 = [-f[2] / l, 0, f[0] / l], u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return (p: V3): V3 => { const x = p[0] - eye[0], y = p[1] - eye[1], z = p[2] - eye[2], s = D / (x * f[0] + y * f[1] + z * f[2]); return [(x * r[0] + y * r[1] + z * r[2]) * s, (x * u[0] + y * u[1] + z * u[2]) * s, s]; };
}
