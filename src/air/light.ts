// How light settles in the round room. The room looks the same from every side, so one line of numbers from the middle of the floor,
// up the wall and back to the middle of the ceiling is enough. Light bounces until it stops changing, so the red floor warms the wall.
export const ROOM = { /** Inside of the wall. */ wall: 3400, floor: -1500, ceiling: 1900, /** The round opening in the roof. */ sky: 760 };
export type RGB = [number, number, number];
export const PLASTER: RGB = [.8, .765, .7], OXIDE: RGB = [.27, .062, .04];
const RINGS = 32, ROUND = 48;
type Ring = { r: number; y: number; n: readonly [number, number]; area: number; paint: RGB };
function rings(): Ring[] {
  const o: Ring[] = [], { wall: R, floor: F, ceiling: C, sky } = ROOM, at = (i: number, a: number, b: number) => a + (b - a) * (i + .5) / RINGS, disc = (a: number, b: number, i: number) => { const w = (b - a) / RINGS, r = at(i, a, b); return 2 * Math.PI * r * w; };
  for (let i = 0; i < RINGS; i++) o.push({ r: at(i, 0, R), y: F, n: [0, 1], area: disc(0, R, i), paint: OXIDE });
  for (let i = 0; i < RINGS; i++) o.push({ r: R, y: at(i, F, C), n: [-1, 0], area: 2 * Math.PI * R * (C - F) / RINGS, paint: PLASTER });
  for (let i = 0; i < RINGS; i++) o.push({ r: at(i, sky, R), y: C, n: [0, -1], area: disc(sky, R, i), paint: PLASTER });
  return o;
}
/** The share of the light leaving ring `from` that a spot on `to` gets, for light that leaves evenly. */
function share(to: Ring, from: { r: number; y: number; n: readonly [number, number]; area: number }) {
  let s = 0; for (let k = 0; k < ROUND; k++) { const a = 2 * Math.PI * (k + .5) / ROUND, c = Math.cos(a), x = from.r * c - to.r, z = from.r * Math.sin(a), y = from.y - to.y, d2 = Math.max(x * x + y * y + z * z, 3e4), d = Math.sqrt(d2), p = (x * to.n[0] + y * to.n[1]) / d, q = -((x * c + z * Math.sin(a)) * from.n[0] + y * from.n[1]) / d; if (p > 0 && q > 0) s += p * q / (Math.PI * d2); } return s * from.area / ROUND;
}
let table: { all: Ring[]; F: Float64Array } | null = null;
function shares() { if (table) return table; const all = rings(), n = all.length, F = new Float64Array(n * n); all.forEach((to, i) => { let sum = 0; for (let j = 0; j < n; j++) sum += F[i * n + j] = share(to, all[j]!); const sky = skyShare(to), fix = (1 - sky) / sum; for (let j = 0; j < n; j++) F[i * n + j]! *= fix; }); return table = { all, F }; }
function skyShare(to: Ring) { let s = 0; for (let i = 0; i < 8; i++) { const w = ROOM.sky / 8, r = (i + .5) * w; s += share(to, { r, y: ROOM.ceiling, n: [0, -1], area: 2 * Math.PI * r * w }); } return Math.min(.95, s); }
/** Light arriving at each ring after all the bounces, without the first arrival `direct`. */
function bounce(direct: RGB[]) {
  const { all, F } = shares(), n = all.length; let now = direct.map(d => [...d] as RGB); const first = direct;
  for (let k = 0; k < 14; k++) { const next = all.map((_, i) => { const o: RGB = [0, 0, 0]; for (let j = 0; j < n; j++) { const f = F[i * n + j]!, p = all[j]!.paint, l = now[j]!; for (let c = 0; c < 3; c++) o[c]! += f * p[c]! * l[c]!; } for (let c = 0; c < 3; c++) o[c]! += first[i]![c]!; return o; }); now = next; }
  return now.map((v, i) => v.map((x, c) => x - first[i]![c]!) as RGB);
}
/** Two rows of 96: daylight that arrives straight from the sky, and light that has bounced. Four numbers each, ready for the graphics card. */
export function daylight(sky: RGB): Float32Array { const { all } = shares(), direct = all.map(r => { const s = skyShare(r); return sky.map(v => v * s) as RGB; }), rest = bounce(direct), o = new Float32Array(all.length * 8); direct.forEach((d, i) => o.set([...d, 1], i * 4)); rest.forEach((d, i) => o.set([...d, 1], (all.length + i) * 4)); return o; }
/** The same for a torch `away` from the ball that lights a round patch of the wall behind it: only the bounced part. `cone` is the slope of its edge.
 *  A bare bulb would light the whole white room and wash the shadow out; a beam this narrow leaves it dark. */
export function torchlight(away: number, tint: RGB, cone: number): Float32Array {
  const { all } = shares(), d = away + ROOM.wall, r = d * cone, direct = all.map(to => { const x = r * r - to.y * to.y, hit = to.n[0] && x > 0 ? 2 * Math.sqrt(x) / (2 * Math.PI * ROOM.wall) / (d * d) : 0; return tint.map(v => v * hit * .8) as RGB; }), rest = bounce(direct), o = new Float32Array(all.length * 4); rest.forEach((v, i) => o.set([...v, 1], i * 4)); return o;
}
export const ROW = RINGS * 3;
