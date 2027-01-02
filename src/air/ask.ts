// What each eye should see: the portrait in the oval the hoops make, with the same amount of thread at every height for everyone.
import type { Portrait } from "../engine/contract.ts";
import type { Head } from "../photo/shape.ts";
import { ask, blur } from "../engine/tone.ts";
import { aligned, edge, spotsOf, type Frame } from "./frame.ts";
import { S } from "./lines.ts";
const N = S * S, clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v;
/** A portrait, and where its hair, glasses and eyes are. `head` is missing for a pet, or when only the small cut-out model was there. */
export type Person = Portrait & { head?: Head | null; /** A word instead of a person: 255 where its letters are, on the square around the ball. */ word?: Uint8Array };
/** The picture each eye gets is a square this big around the ball, in millimetres from the middle to the edge. */
export const windowOf = (f: Frame) => f.radius * 1.045;
/** Half the width of the portrait square, and how far it is lowered, when there is no head to measure. */
const SIZE = .885, LOWER = .02;
/** How light the backdrop is at the hoops, and behind light hair, which only shows against something darker. */
const PALE = 200, SHADE = 90;
/** How much darker than the photo everything is asked to be. Darker means more lines to draw with. */
const DEEPER = .783;
/** Thread washes small details out, so they are asked for stronger than they are. Hair is mostly small details. */
const FINE = .4, BROAD = .1, HAIR = 4;
/** In a dark photo the skin, the beard and the glasses run into one patch of thread. The face is taken part of the way to a tone that leaves room for them, and light and dark are drawn further apart. With more than three people a dark face has less thread of its own to show in, so it is taken further. */
const CLEAR = 150, LIFT = .5, CONTRAST = 1.25, CROWD = .8;
/** Where a portrait sits in the window: half its width, its middle, in millimetres, and how far it is turned. */
export type Place = { half: number; cx: number; cy: number; turn: number };
export type Ask = { target: Uint8Array; care: Uint8Array; /** 1 where nobody is, so the tone there may change. */ back: Float32Array; at: Place };
const thread = (tone: number) => -Math.log(Math.max(.004, ((tone / 255) ** 2.2 - .02) / .98)), tone = (thread: number) => 255 * (.02 + .98 * Math.exp(-thread)) ** (1 / 2.2);
/** The oval around a face, in millimetres: as wide as the hoops leave open. */
export const oval = (f: Frame) => [f.radius * Math.min(.9, .707 + (f.hoops - 2) * .05), f.radius * .98] as const;
/** How far out a point is: 1 at the edge of the oval, or of the outline inside it. */
const out = (f: Frame, X: number, Y: number, [ow, oh]: readonly [number, number]) => Math.hypot(X / ow, Y / oh) / edge(f.shape, Math.atan2(Math.abs(X), -Y));
/** How much smaller a face must be to fit another outline: the tightest place beside it. */
const snug = (f: Frame) => { let t = 1; if (f.shape) for (let a = .9; a < 2.3; a += .1) t = Math.min(t, edge(f.shape, a)); return Math.max(.72, t); };

/** The whole head, hair and all, inside the oval, unless that would make the face too small. */
export function placeOf(p: Person, f: Frame): Place {
  const R = f.radius, h = p.head, plain = { half: R * SIZE * snug(f), cx: 0, cy: LOWER * R * SIZE, turn: 0 }; if (!h) return plain;
  const across = new Float64Array(S), down = new Float64Array(S); let all = 0; for (let y = 0; y < Math.min(S, h.chin.y); y++) for (let x = 0; x < S; x++) { const i = y * S + x; if (h.person[i]! > 128 && (h.hair[i]! > 90 || p.care[i]! >= 20 || h.extra[i]! > 128)) { across[x]!++; down[y]!++; all++; } }
  if (all < 500) return plain; const first = (a: Float64Array, share: number) => { let i = 0, t = 0; while (i < S && (t += a[i]!) < all * share) i++; return i; }, l = first(across, .012), r = S - 1 - first(across.slice().reverse(), .012), t = first(down, .004), [ow, oh] = oval(f).map(v => v * snug(f)) as [number, number];
  const k = clamp(Math.min(1.05 * ow / ((r - l) / 2), .8 * oh / ((h.chin.y - t) / 2)), R * SIZE * .8 * snug(f) / (S / 2), R * SIZE * snug(f) / (S / 2)), eyes = (h.eyes[0].x + h.eyes[1].x) / 2;
  return { half: k * S / 2, cx: -((l + r) / 2 * .6 + eyes * .4 - S / 2) * k, cy: -((t + h.chin.y) / 2 - S / 2) * k + .03 * R, turn: 0 };
}
/** Everyone's eyes on the same two points, so that one face can turn into the next. */
export function eyeToEye(people: Person[], f: Frame): Place[] {
  const at = people.map(p => placeOf(p, f)), eyes = people.map((p, i) => { const h = p.head, a = at[i]!, k = a.half / (S / 2); if (!h) return null; const [q, r] = h.eyes, dx = r.x - q.x, dy = r.y - q.y; return { mx: (q.x + r.x) / 2 - S / 2, my: (q.y + r.y) / 2 - S / 2, far: Math.hypot(dx, dy), turn: Math.atan2(dy, dx), y: a.cy + ((q.y + r.y) / 2 - S / 2) * k, wide: Math.hypot(dx, dy) * k }; });
  const have = eyes.filter(e => e !== null); if (have.length < 2) return at; const wide = have.reduce((s, e) => s + e.wide, 0) / have.length, y = have.reduce((s, e) => s + e.y, 0) / have.length;
  return at.map((a, i) => { const e = eyes[i]; if (!e) return a; const k = wide / e.far, c = Math.cos(-e.turn), s = Math.sin(-e.turn); return { half: k * S / 2, cx: -(e.mx * c - e.my * s) * k, cy: y - (e.mx * s + e.my * c) * k, turn: -e.turn }; });
}
/** What to ask for, in the portrait's own pixels: details stronger, and light hair a touch darker than it is. `light` is 1 for hair as light as the skin. */
function drawn(p: Person, lift: number) {
  const made = new Uint8Array(N); ask(p, "light", 1, made); const t = Float32Array.from(made), h = p.head, near = blur(t, 2), far = blur(t, 7), hair = h ? blur(Float32Array.from(h.hair, (v, i) => h.extra[i]! > 128 ? 0 : v / 255), 1.2) : new Float32Array(N);
  let a = 0, an = 0, b = 0, bn = 0; for (let i = 0; i < N; i++) if (hair[i]! > .7) { a += t[i]!; an++; } else if (p.care[i]! >= 20 && hair[i]! < .1) { b += t[i]!; bn++; } const skin = b / Math.max(1, bn), light = an > 400 ? clamp((a / an - skin * .8) / (skin * .15)) : 0;
  const face = skin + clamp(CLEAR - skin, 0, CLEAR) * lift; for (let i = 0; i < N; i++) t[i] = Math.max(0, face + (t[i]! - skin) * CONTRAST);
  return { light, tones: t.map((v, i) => clamp(v - 10 * light * hair[i]! + (1 + HAIR * hair[i]!) * (FINE * (v - near[i]!) + BROAD * (near[i]! - far[i]!)), 10, 252)) };
}
export function askFor(p: Person, f: Frame, at = placeOf(p, f)): Ask {
  if (p.word) return written(p.word, f);
  const { light, tones } = drawn(p, spotsOf(f) > 3 ? CROWD : LIFT), h = p.head, win = windowOf(f), ring = oval(f), o: Ask = { target: new Uint8Array(N), care: new Uint8Array(N), back: new Float32Array(N), at }, ground = PALE + (SHADE - PALE) * light, c = Math.cos(at.turn), s = Math.sin(at.turn);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = ((x + .5) / S * 2 - 1) * win, Y = ((y + .5) / S * 2 - 1) * win, dx = (X - at.cx) / at.half, dy = (Y - at.cy) / at.half, u = clamp((dx * c + dy * s + 1) / 2 * S - .5, 0, S - 1.01), v = clamp((dy * c - dx * s + 1) / 2 * S - .5, 0, S - 1.01), q = (v | 0) * S + (u | 0), fx = u % 1, fy = v % 1, i = y * S + x;
    const read = (a: ArrayLike<number>) => (a[q]! * (1 - fx) + a[q + 1]! * fx) * (1 - fy) + (a[q + S]! * (1 - fx) + a[q + S + 1]! * fx) * fy, care = read(p.care), k = out(f, X, Y, ring), m = clamp((1 - k) / .16), body = h ? clamp((read(h.person) / 255 - .25) / .5) : clamp((care - 10.2) / 1.6);
    const pic = h ? read(tones) * body + ground * (1 - body) : read(tones); o.target[i] = (ground + (pic - ground) * m) * DEEPER; o.care[i] = k > 1.12 ? 0 : 6 + (care - 6) * m; o.back[i] = k > 1.05 ? 0 : 1 - m * body;
  }
  return o;
}
/** Everyone's pictures, in walking order, ready for the solver. An empty place gets the heart. */
export function asksFor(people: Person[], f: Frame, places: number) { const at = aligned(f) ? eyeToEye(people, f) : []; const o = people.map((p, i) => askFor(p, f, at[i])); while (o.length < places) o.push(heart(f)); return balance(o); }
/** Pale letters in a dark ground. Their edges matter most. */
function written(word: Uint8Array, f: Frame): Ask {
  const win = windowOf(f), ring = oval(f), o: Ask = { target: new Uint8Array(N), care: new Uint8Array(N), back: new Float32Array(N), at: { half: f.radius, cx: 0, cy: 0, turn: 0 } }, soft = blur(Float32Array.from(word, v => v / 255), 5);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = ((x + .5) / S * 2 - 1) * win, Y = ((y + .5) / S * 2 - 1) * win, k = out(f, X, Y, ring), m = clamp((1 - k) / .16), i = y * S + x, on = word[i]! / 255, edge = clamp(1 - Math.abs(soft[i]! - .5) * 2); o.target[i] = (PALE + (70 - PALE) * m) * (1 - on) + 215 * on; o.care[i] = k > 1.12 ? 0 : 6 + 12 * clamp(soft[i]! * 4) + 26 * edge; o.back[i] = k > 1.05 ? 0 : clamp(1 - soft[i]! * 6); }
  return o;
}
/** A heart made of light, for the side of a sculpture with one person. Thread draws a pale shape in a dark ground best, as it does a face in dark hair. */
export function heart(f: Frame): Ask {
  const win = windowOf(f), ring = oval(f), o: Ask = { target: new Uint8Array(N), care: new Uint8Array(N), back: new Float32Array(N), at: { half: f.radius, cx: 0, cy: 0, turn: 0 } }, size = f.radius * .46 * snug(f);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = ((x + .5) / S * 2 - 1) * win, Y = (1 - (y + .5) / S * 2) * win, a = X / size, b = Y / size / 1.08 + .1, h = (a * a + b * b - 1) ** 3 - a * a * b * b * b, near = Math.hypot(a, b), k = out(f, X, -Y, ring), m = clamp((1 - k) / .16), i = y * S + x, cut = clamp(((b - .26) * .66 - Math.abs(a)) * 9) * clamp((1.5 - b) * 4), in_ = (near > 1.6 ? 0 : clamp(.5 - h * 4)) * (1 - cut); // the notch is cut wider and deeper than in a printed heart, because straight thread rounds it off
    o.target[i] = (PALE + (78 - PALE) * m) * (1 - in_) + 212 * in_; o.care[i] = k > 1.12 ? 0 : 6 + 14 * clamp((1.5 - near) * 4) + 34 * cut; o.back[i] = k > 1.05 ? 0 : clamp((near - 1.3) * 3);
  }
  return o;
}
/** A thread crosses each height once, whichever side you look from, so every picture needs the same amount of thread on every row.
 *  Without this, the darker person's thread has to go somewhere in the lighter person's face. The backdrops make up the difference. */
export function balance(all: Ask[]) {
  const sums = all.map(p => Array.from({ length: S }, (_, y) => { let has = 0, room = 0; for (let i = y * S; i < y * S + S; i++) { if (p.care[i]) has += thread(p.target[i]!); room += p.back[i]!; } return { has, room }; })), ROWS = 7;
  const short = all.map((_, k) => Array.from({ length: S }, (_, y) => { let d = 0, n = 0; for (let q = Math.max(0, y - ROWS); q <= Math.min(S - 1, y + ROWS); q++, n++) d += sums.reduce((s, r) => s + r[q]!.has, 0) / all.length - sums[k]![q]!.has; return d / n; }));
  all.forEach((p, k) => { for (let y = 0; y < S; y++) { const add = short[k]![y]! / Math.max(12, sums[k]![y]!.room); for (let i = y * S; i < y * S + S; i++) if (p.back[i]) p.target[i] = tone(clamp(thread(p.target[i]!) + add * p.back[i]!, .12, 2.2)); } });
  return all;
}
