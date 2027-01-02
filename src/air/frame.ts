// The real object: hoops that cross at the top and bottom, like the outlines of a ball, with nails all the way round each.
// Millimetres. 0, 0, 0 is the middle of the ball, y is up, and the first person is seen from the +z side.
export type V3 = [x: number, y: number, z: number];
export type Frame = {
  /** How many hoops, which is also how many magic spots there can be. */ hoops: number;
  /** Nails on each hoop. */ each: number;
  /** From the middle of the ball to the thread on a nail. */ radius: number;
  threadMm: number;
  /** From the middle of the ball to the eye at a magic spot. */ away: number;
  /** Radians between two spots that are one step apart, so one face turns into the other as you pass. Two hoops only. */ step?: number;
};
export const MOST_PEOPLE = 4, NAILS = 720;
/** Two hoops for one or two people, and one more for each person after that. */
export const frameFor = (people: number): Frame => { const hoops = Math.max(2, Math.min(MOST_PEOPLE, people)); return { hoops, each: hoops === 2 ? 320 : NAILS / hoops, radius: 360, threadMm: .18, away: 2000 }; };
/** Two people one step apart, about 90 cm on the floor. */
export const stepFrame = (): Frame => ({ ...frameFor(2), step: 25 * Math.PI / 180 });
/** Which way each magic spot lies from the ball, in radians. Spots are halfway between hoops, so no hoop is ever in front of a face. */
export const spotTurn = (f: Frame, i: number) => i * (f.step ?? Math.PI / f.hoops);
export const hoopTurn = (f: Frame, i: number) => f.step ? f.step / 2 + (i - .5) * 100 * Math.PI / 180 : (i + .5) * Math.PI / f.hoops; // for one step apart, the hoops stand wide on both sides of the walk
export const around = (turn: number, away: number, y = 0): V3 => [Math.sin(turn) * away, y, Math.cos(turn) * away];
/** Every nail, hoop after hoop, clockwise from the top. Each hoop starts a little later than the last, so nails do not meet where hoops cross. */
export function nails(f: Frame): V3[] {
  const o: V3[] = []; for (let h = 0; h < f.hoops; h++) { const t = hoopTurn(f, h); for (let i = 0; i < f.each; i++) { const a = 2 * Math.PI * (i + h / f.hoops) / f.each, r = f.radius * Math.sin(a); o.push([r * Math.sin(t), f.radius * Math.cos(a), r * Math.cos(t)]); } } return o;
}
/** How an eye at `eye`, looking at the middle of the ball, sees a point: where it crosses the upright plane through the middle, and how much bigger it looks than it would there. */
export function seen(eye: V3) {
  const D = Math.hypot(...eye), f = eye.map(v => -v / D) as V3, l = Math.hypot(f[0], f[2]), r: V3 = [-f[2] / l, 0, f[0] / l], u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return (p: V3): V3 => { const x = p[0] - eye[0], y = p[1] - eye[1], z = p[2] - eye[2], s = D / (x * f[0] + y * f[1] + z * f[2]); return [(x * r[0] + y * r[1] + z * r[2]) * s, (x * u[0] + y * u[1] + z * u[2]) * s, s]; };
}
