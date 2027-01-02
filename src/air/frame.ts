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
  /** The outline of every hoop when it is not a circle: how far it is from the middle, as a share of `radius`, at even steps from the top down one side to the bottom. */ shape?: number[];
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
/** How many numbers make an outline, and the smallest one, so that a face still fits. */
export const STEPS = 24, TIGHT = .5;
const heart = (a: number) => { const t = a / Math.PI; return .74 + .26 * Math.exp(-(((t - .25) / .17) ** 2)) - .17 * Math.exp(-((t / .1) ** 2)) + .2 * Math.exp(-(((t - 1) / .16) ** 2)); }, drop = (a: number) => { const t = a / Math.PI; return .74 + .26 * Math.exp(-((t / .13) ** 2)) + .07 * Math.exp(-(((t - .72) / .25) ** 2)); };
const made = (f: (a: number) => number) => Array.from({ length: STEPS + 1 }, (_, i) => Math.round(Math.min(1, f(i / STEPS * Math.PI)) * 1000) / 1000);
/** Outlines to choose from. */
export const SHAPES = { heart: made(heart), drop: made(drop) };
/** The outline at an angle from the top, as a share of the radius: a smooth curve through the steps, the same on both sides. */
export function edge(shape: number[] | undefined, a: number) { if (!shape) return 1; const n = shape.length - 1, x = Math.acos(Math.max(-1, Math.min(1, Math.cos(a)))) / Math.PI * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, v = (k: number) => shape[k < 0 ? -k : k > n ? 2 * n - k : k]!, p = v(i - 1), q = v(i), r = v(i + 1), s = v(i + 2); return q + .5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p))); }
/** An outline from a line drawn by hand, from the top down the right side. Points are across and up. Null when it is too short to be one. */
export function drawn(p: [number, number][]): number[] | null {
  if (p.length < 8) return null; const ys = p.map(q => q[1]), mid = (Math.max(...ys) + Math.min(...ys)) / 2, high = Math.max(...ys) - Math.min(...ys); if (high < 40) return null; const r: number[] = [], fine: [number, number][] = []; for (let i = 1; i < p.length; i++) for (let k = 0; k < 8; k++) fine.push([p[i - 1]![0] + (p[i]![0] - p[i - 1]![0]) * k / 8, p[i - 1]![1] + (p[i]![1] - p[i - 1]![1]) * k / 8 - mid]);
  for (let i = 0; i <= STEPS; i++) { const a = i / STEPS * Math.PI; let best = 0; for (const [x, y] of fine) if (Math.abs(Math.atan2(Math.max(0, x), y) - a) < Math.PI / STEPS * .75) best = Math.max(best, Math.hypot(x, y)); r.push(best); }
  if (r.filter(v => v).length < STEPS * .7) return null; for (let i = 0; i <= STEPS; i++) if (!r[i]) { let a = i, b = i; while (a >= 0 && !r[a]) a--; while (b <= STEPS && !r[b]) b++; r[i] = a < 0 ? r[b]! : b > STEPS ? r[a]! : r[a]! + (r[b]! - r[a]!) * (i - a) / (b - a); }
  const soft = r.map((v, i) => (r[Math.max(0, i - 1)]! + 2 * v + r[Math.min(STEPS, i + 1)]!) / 4), most = Math.max(...soft); return soft.map(v => Math.round(Math.max(TIGHT + .05, v / most) * 1000) / 1000);
}
type Half = { out: Float64Array; up: Float64Array; far: Float64Array }; const halves = new Map<string, Half>(), FINE = 1440;
/** One side of a hoop from the top to the bottom in small steps, and how far along it each step is. */
function half(shape: number[]): Half { const key = shape.join(); let h = halves.get(key); if (h) return h; h = { out: new Float64Array(FINE + 1), up: new Float64Array(FINE + 1), far: new Float64Array(FINE + 1) }; for (let i = 0; i <= FINE; i++) { const a = i / FINE * Math.PI, r = edge(shape, a); h.out[i] = r * Math.sin(a); h.up[i] = r * Math.cos(a); if (i) h.far[i] = h.far[i - 1]! + Math.hypot(h.out[i]! - h.out[i - 1]!, h.up[i]! - h.up[i - 1]!); } halves.set(key, h); return h; }
/** A point on a hoop: `t` is the share of the way round, from the top. `beyond` is how far outside the line of nails it lies, in millimetres. */
export function rim(f: Frame, t: number, beyond = 0): [out: number, up: number] {
  t -= Math.floor(t); if (!f.shape) { const a = 2 * Math.PI * t, r = f.radius + beyond; return [r * Math.sin(a), r * Math.cos(a)]; }
  const h = half(f.shape), side = t > .5 ? -1 : 1, want = (t > .5 ? 1 - t : t) * 2 * h.far[FINE]!; let a = 0, b = FINE; while (b - a > 1) { const m = (a + b) >> 1; if (h.far[m]! <= want) a = m; else b = m; } const k = (want - h.far[a]!) / (h.far[b]! - h.far[a]! || 1), x = h.out[a]! + (h.out[b]! - h.out[a]!) * k, y = h.up[a]! + (h.up[b]! - h.up[a]!) * k;
  const i = Math.max(0, a - 6), j = Math.min(FINE, b + 6), dx = h.out[j]! - h.out[i]!, dy = h.up[j]! - h.up[i]!, l = Math.hypot(dx, dy), flat = a < 7 || b > FINE - 7; return [side * (x * f.radius + (flat ? 0 : -dy / l * beyond)), y * f.radius + (flat ? Math.sign(y) : dx / l) * beyond];
}
/** Whether a straight thread stays inside an outline that has a dent. */
export function within(f: Frame, a: V3, b: V3) { if (!f.shape) return true; for (let i = 1; i < 12; i++) { const k = i / 12, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k, r = Math.hypot(x, y, z); if (r > 1 && r > f.radius * edge(f.shape, Math.acos(y / r)) * 1.004 + 1) return false; } return true; }
/** Every nail, hoop after hoop, clockwise from the top. Each hoop starts a little later than the last, so nails do not meet where hoops cross. */
export function nails(f: Frame): V3[] {
  const o: V3[] = []; for (let h = 0; h < f.hoops; h++) { const t = hoopTurn(f, h); for (let i = 0; i < f.each; i++) { const [r, up] = rim(f, (i + h / f.hoops) / f.each); o.push([r * Math.sin(t), up, r * Math.cos(t)]); } } return o;
}
/** How an eye at `eye`, looking at the middle of the ball, sees a point: where it crosses the upright plane through the middle, and how much bigger it looks than it would there. */
export function seen(eye: V3) {
  const D = Math.hypot(...eye), f = eye.map(v => -v / D) as V3, l = Math.hypot(f[0], f[2]), r: V3 = [-f[2] / l, 0, f[0] / l], u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return (p: V3): V3 => { const x = p[0] - eye[0], y = p[1] - eye[1], z = p[2] - eye[2], s = D / (x * f[0] + y * f[1] + z * f[2]); return [(x * r[0] + y * r[1] + z * r[2]) * s, (x * u[0] + y * u[1] + z * u[2]) * s, s]; };
}
