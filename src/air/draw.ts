// Draws the sculpture in its room with WebGL2. It draws when it is told to and never by itself.
import { program, Sheet } from "../wall/draw.ts";
import { FULL_V, PLASTER_F } from "../wall/shaders.ts";
import { around, HOOPS_OUT, hoopTurn, hub, nails, rim, spotsOf, spotTurn, type Frame, type V3 } from "./frame.ts";
import { daylight, ROOM, ROW, torchlight, type RGB } from "./light.ts";
import { ALONE_F, ROOM_F, SHADOW_F, SHOW_F, STRAND_F, STRAND_V, THIN_F } from "./shaders.ts";
/** Everything that decides one picture. `lens` is half the height of the view at a distance of 1. */
export type Pose = { eye: V3; to: V3; lens: number; lamp: V3; /** 0 is day, 1 is only the lamp. */ night: number; /** How many lines are on, 0 to 1. */ wound: number; /** How wide the eye's pupil is, in millimetres. */ pupil: number; /** How far below the middle of the view the ball sits, as a share of the height. */ drop: number; /** The spot to light up a little, or -1. */ here: number; /** How far the ball has turned on its cord. */ spin?: number };
const HOOP = { out: HOOPS_OUT }, PIN = .7, SHADE = 2048, PLASTER = 1024, BULB = 1.6, SKY: RGB = [15.5, 16.2, 17.4], LAMP: RGB = [1, .8, .56], POWER = 2.5e7;
/** Thread that can be bought, dark enough to draw a face with. */
export const DYES: { name: string; rgb: RGB; show: string }[] = [{ name: "Black", rgb: [.013, .0115, .0105], show: "#1d1a18" }, { name: "Indigo", rgb: [.01, .0165, .062], show: "#1c2c5e" }, { name: "Oxblood", rgb: [.066, .0075, .008], show: "#5f1717" }, { name: "Bottle green", rgb: [.007, .034, .018], show: "#123f2e" }, { name: "Plum", rgb: [.042, .0095, .04], show: "#4a1a48" }, { name: "Rust", rgb: [.1, .022, .007], show: "#7d3a14" }];
const len = (a: V3) => Math.hypot(...a), sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Half the thickness of a hoop. Many hoops are made thinner, because some of them cross every face. */
export const rod = (f: Frame) => f.hoops > 3 ? 3 : 4.5;
/** The thread, as 8 numbers a line: both ends, half its thickness, and kind 0. */
export function threads(path: number[], f: Frame) { const at = nails(f), o = new Float32Array((path.length - 1) * 8); for (let i = 1; i < path.length; i++) o.set([...at[path[i - 1]!]!, ...at[path[i]!]!, f.threadMm / 2, 0], i * 8 - 8); return o; }
/** Hoops, pins, the cable it hangs from, and the weight that stops it turning. */
export function metal(f: Frame) {
  const o: number[] = [], N = 144; for (let h = 0; h < f.hoops; h++) { const t = hoopTurn(f, h), at = (i: number): V3 => { const [r, up] = rim(f, i / N, HOOP.out); return [r * Math.sin(t), up, r * Math.cos(t)]; }; for (let i = 0; i < N; i++) o.push(...at(i), ...at(i + 1), rod(f), 2); }
  const joint = hub(f); for (let h = 0; h < f.hoops; h++) { const t = hoopTurn(f, h), x = Math.sin(t), z = Math.cos(t); for (let i = 0; i < f.each; i++) { const at = (i + h / f.hoops) / f.each, [a, b] = rim(f, at, HOOP.out), [c, d] = rim(f, at, -3); if (Math.abs(rim(f, at)[0]) >= joint) o.push(a * x, b, a * z, c * x, d, c * z, PIN, 3); } }
  const T = rim(f, 0, HOOP.out)[1], B = rim(f, .5, HOOP.out)[1], rise = f.shape ? 60 : 24; // a dent at the top needs a longer clasp
  o.push(0, T - 6, 0, 0, T + rise, 0, 7, 2, 0, B + 6, 0, 0, B - 24, 0, 7, 2, /* the last three belong to the room, not to the ball */ 0, T + rise - 2, 0, 0, ROOM.ceiling + 400, 0, .9, 4, 0, B - 22, 0, 0, ROOM.floor + 62, 0, .6, 4, 0, ROOM.floor + 27, 0, 0, ROOM.floor + 29, 0, 27, 5); return new Float32Array(o);
}
type At = (name: string) => WebGLUniformLocation | null;
export class Drawing {
  readonly gl: WebGL2RenderingContext; private progs: Record<string, { p: WebGLProgram; at: At }> = {}; private quad; private thread; private metal_; private threadData; private metalData; private counts = [0, 0]; private torch; private torchData;
  private plaster: Sheet; private shade: Sheet; private scene!: Sheet; private glow!: Sheet; private mirror!: Sheet; private day; private lampRow; private w = 0; private h = 0; private frame!: Frame; private shaded = ""; private lit = "";
  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false, alpha: false, powerPreference: "high-performance" }); if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("No WebGL2"); gl.getExtension("OES_texture_float_linear"); this.gl = gl;
    for (const [n, v, f, d] of [["strand", STRAND_V, STRAND_F, ""], ["thin", STRAND_V, THIN_F, "#define THIN\n"], ["shadow", STRAND_V, SHADOW_F, ""], ["room", FULL_V, ROOM_F, ""], ["plaster", FULL_V, PLASTER_F, ""], ["show", FULL_V, SHOW_F, ""], ["alone", FULL_V, ALONE_F, ""]] as const) this.progs[n] = program(gl, v, f, d);
    this.quad = gl.createVertexArray(); [this.thread, this.threadData] = this.ribbons(); [this.metal_, this.metalData] = this.ribbons(); [this.torch, this.torchData] = this.ribbons(); gl.disable(gl.DEPTH_TEST);
    this.plaster = new Sheet(gl, PLASTER, PLASTER, gl.RGBA8, true, true); this.into(this.plaster); const at = this.use("plaster"); gl.uniform2f(at("size"), PLASTER, PLASTER); this.full(); this.plaster.shrink();
    this.shade = new Sheet(gl, SHADE, SHADE, gl.RGBA16F, true); this.day = this.row(2, daylight(SKY)); this.lampRow = this.row(1, new Float32Array(ROW * 4));
  }
  private row(h: number, data: Float32Array) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, ROW, h, 0, gl.RGBA, gl.FLOAT, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  private ribbons() { const gl = this.gl, v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); [3, 3, 2].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, i * 12); gl.vertexAttribDivisor(i, 1); }); return [v, b] as const; }
  /** The colour of the thread, as the share of red, green and blue light it gives back. */
  dye: RGB = DYES[0]!.rgb;
  /** Hangs up another sculpture. */
  hang(path: number[], f: Frame) { const gl = this.gl, t = threads(path, f), m = metal(f); gl.bindBuffer(gl.ARRAY_BUFFER, this.threadData); gl.bufferData(gl.ARRAY_BUFFER, t, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, this.metalData); gl.bufferData(gl.ARRAY_BUFFER, m, gl.DYNAMIC_DRAW); this.counts = [t.length / 8, m.length / 8]; this.frame = f; this.shaded = ""; }
  private use(n: string) { const p = this.progs[n]!; this.gl.useProgram(p.p); return p.at; }
  private into(s: Sheet | null) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, s?.frame ?? null); gl.viewport(0, 0, s?.w ?? this.w, s?.h ?? this.h); }
  private full() { this.gl.bindVertexArray(this.quad); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }
  private put(v: WebGLVertexArrayObject, n: number) { this.gl.bindVertexArray(v); this.gl.drawArraysInstanced(this.gl.TRIANGLE_STRIP, 0, 4, n); }
  private see(at: At, list: [string, WebGLTexture][]) { const gl = this.gl; list.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at(n), i); }); }
  /** One eye, which may be the lamp, for one program. `half` is half the height of its view at a distance of 1. */
  private look(name: string, o: Pose, eye: V3, to: V3, half: number, w: number, h: number, drop = 0) {
    const gl = this.gl, at = this.use(name), d = sub(to, eye), D = len(d), f = d.map(v => v / D) as V3, l = Math.hypot(f[0], f[2]) || 1, r: V3 = [-f[2] / l, 0, f[0] / l], u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], v = (n: string, a: readonly number[]) => gl.uniform3f(at(n), a[0]!, a[1]!, a[2]!), k = (n: string, a: number) => gl.uniform1f(at(n), a), lampFar = len(o.lamp);
    v("eye", eye); v("right", r); v("up", u); v("fwd", f); v("lens", [h / 2 / half, w / 2, h / 2 - drop * h]); gl.uniform2f(at("size"), w, h); v("lamp", o.lamp); v("lampTint", LAMP.map(c => c * POWER)); v("skyTint", SKY); v("dye", this.dye); k("spin", o.spin ?? 0); const s: V3 = [-.73, .86, .2], n = len(s); v("sunDir", s.map(c => c / n));
    k("night", o.night); k("aperture", o.pupil); k("focus", len(eye)); k("flip", 0); k("half_", 0); k("soften", 0); gl.uniform4f(at("lampView"), this.cone(lampFar), lampFar, 0, 0); return at;
  }
  /** The slope of the edge of everything that hangs, seen from `far` away. */
  private cone(far: number) { const wide = (this.frame.radius + HOOP.out + 12) * 1.01; return wide / Math.sqrt(far * far - wide * wide); }
  /** Canvas size in screen pixels; `scale` is canvas pixels for each of them. */
  size(cssW: number, cssH: number, scale: number) { const w = Math.round(cssW * scale), h = Math.round(cssH * scale), gl = this.gl; if (w === this.w && h === this.h) return; this.w = this.canvas.width = w; this.h = this.canvas.height = h; for (const s of [this.scene, this.glow, this.mirror]) s?.free(); this.scene = new Sheet(gl, w, h, gl.RGBA16F); this.glow = new Sheet(gl, w >> 2, h >> 2, gl.RGBA16F, true); this.mirror = new Sheet(gl, w >> 1, h >> 1, gl.RGBA16F, true); }
  draw(o: Pose) {
    const gl = this.gl, { w, h } = this, n = Math.round(this.counts[0]! * o.wound); if (gl.isContextLost()) return;
    if (o.night > 0) { // what the lamp sees: how much of it each place behind the ball still gets
      const key = [...o.lamp.map(v => v.toFixed(1)), n, (o.spin ?? 0).toFixed(4)].join(), ring = [Math.hypot(o.lamp[0], o.lamp[2]).toFixed(0), o.lamp[1].toFixed(0)].join();
      if (key !== this.shaded) { this.shaded = key; this.into(this.shade); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); const at = this.look("shadow", { ...o, pupil: 0 }, o.lamp, [0, 0, 0], this.cone(len(o.lamp)), SHADE, SHADE); gl.uniform1f(at("soften"), BULB); this.put(this.thread, n); this.put(this.metal_, this.counts[1]!); gl.disable(gl.BLEND); this.shade.shrink(); }
      if (ring !== this.lit) { this.lit = ring; gl.bindTexture(gl.TEXTURE_2D, this.lampRow); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW, 1, gl.RGBA, gl.FLOAT, torchlight(len(o.lamp), LAMP.map(c => c * POWER) as RGB, 1.24 * this.cone(len(o.lamp)))); }
    }
    if (o.night > .02) { const k = (d: number): V3 => o.lamp.map(v => v * (1 + d / len(o.lamp))) as V3, a = k(14), b = k(34), c = k(150), foot: V3 = [k(90)[0], ROOM.floor + 4, k(90)[2]]; gl.bindBuffer(gl.ARRAY_BUFFER, this.torchData); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...a, ...b, 23, 5, ...b, ...c, 15, 5, ...k(90), ...foot, 5, 5, ...[0, 1, 2].flatMap(i => [foot[0], foot[1] + 130, foot[2], foot[0] + 190 * Math.sin(i * 2.094 + .4), ROOM.floor + 6, foot[2] + 190 * Math.cos(i * 2.094 + .4), 6, 5])]), gl.DYNAMIC_DRAW); }
    const light: [string, WebGLTexture][] = [["day", this.day], ["lampSettled", this.lampRow]], strands = (half: number, flip: number, W: number, H: number) => {
      const set = (name: string) => { const at = this.look(name, o, o.eye, o.to, o.lens, W, H, o.drop); this.see(at, light); gl.uniform1f(at("flip"), flip); return at; }, hard = (s: number) => { gl.uniform1f(set("strand")("half_"), s); this.put(this.metal_, this.counts[1]!); }, near = H / 2 / o.lens / (len(o.eye) - this.frame.radius) * this.frame.threadMm / 2;
      if (half) hard(1); set(near > .45 ? "strand" : "thin"); this.put(this.thread, n); hard(half ? -1 : 0); if (o.night > .5) { gl.uniform1f(this.progs.strand!.at("half_"), 0); this.put(this.torch, 6); } };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.into(this.mirror); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); strands(0, 1, this.mirror.w, this.mirror.h); this.mirror.shrink(); gl.disable(gl.BLEND);
    this.into(this.scene); const at = this.look("room", o, o.eye, o.to, o.lens, w, h, o.drop); this.see(at, [...light, ["shade", this.shade.tex], ["plaster", this.plaster.tex], ["mirror", this.mirror.tex]]);
    gl.uniform1i(at("spotCount"), spotsOf(this.frame)); gl.uniform4fv(at("spots[0]"), new Float32Array(16).map((_, i) => { const k = i >> 2, p = around(spotTurn(this.frame, k), this.frame.away); return [p[0], p[2], 0, k === o.here ? 1 : 0][i & 3]!; })); this.full();
    gl.enable(gl.BLEND); strands(1, 0, w, h); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.scene.frame); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.glow.frame); gl.blitFramebuffer(0, 0, w, h, 0, 0, this.glow.w, this.glow.h, gl.COLOR_BUFFER_BIT, gl.LINEAR); this.glow.shrink();
    this.into(null); const s = this.use("show"); this.see(s, [["scene", this.scene.tex], ["glow", this.glow.tex]]); gl.uniform2f(s("size"), w, h); gl.uniform1f(s("night"), o.night); gl.uniform1f(s("gain"), 1.62 - .5 * o.night); gl.uniform1f(s("seed"), 0); gl.uniform3f(s("white"), .975, 1.085, 1.13); { const a = o.lamp, e = o.eye, v = sub(e, a); gl.uniform1f(s("facing"), Math.max(.06, -(v[0] * a[0] + v[1] * a[1] + v[2] * a[2]) / len(v) / len(a)) ** 2); }
    const d = sub(o.to, o.eye), D = len(d), f = d.map(v => v / D) as V3, l = Math.hypot(f[0], f[2]), q = sub(o.lamp, o.eye), z = q[0] * f[0] + q[1] * f[1] + q[2] * f[2], x = (-f[2] * q[0] + f[0] * q[2]) / l, y = (q[1] - z * f[1]) / l, zoom = h / 2 / o.lens; gl.uniform3f(s("bulb"), w / 2 + x / z * zoom, h / 2 - o.drop * h + y / z * zoom, z > 50 && o.night > 0 ? 9 / z * zoom : 0); this.full();
  }
  /** The ball with nothing behind it, `side` pixels square, seen from a spot. `tint` is the light of the place it will be laid over. The ball is `share` of the picture's width. */
  alone(turn: number, side: number, tint: RGB): { picture: ImageData; share: number } {
    const gl = this.gl, far = this.frame.away, wide = this.frame.radius + HOOP.out + 26, half = wide / Math.sqrt(far * far - wide * wide), scene = new Sheet(gl, side, side, gl.RGBA16F), out = new Sheet(gl, side, side, gl.RGBA8), o: Pose = { eye: around(turn, far), to: [0, 0, 0], lens: half, lamp: around(0, far), night: 0, wound: 1, pupil: 0, drop: 0, here: -1 };
    this.into(scene); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const light: [string, WebGLTexture][] = [["day", this.day], ["lampSettled", this.lampRow]], set = (name: string, h: number) => { const at = this.look(name, o, o.eye, o.to, half, side, side); this.see(at, light); gl.uniform1f(at("half_"), h); }, metal = this.counts[1]! - 3;
    set("strand", 1); this.put(this.metal_, metal); set(side / 2 / half / far * this.frame.threadMm / 2 > .45 ? "strand" : "thin", 0); this.put(this.thread, this.counts[0]!); set("strand", -1); this.put(this.metal_, metal); gl.disable(gl.BLEND);
    this.into(out); const s = this.use("alone"); this.see(s, [["scene", scene.tex]]); gl.uniform3f(s("tint"), ...tint); this.full(); const px = new Uint8ClampedArray(side * side * 4), row = side * 4; gl.readPixels(0, 0, side, side, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); scene.free(); out.free();
    const keep = new Uint8ClampedArray(row); for (let y = 0; y < side >> 1; y++) { const a = y * row, b = (side - 1 - y) * row; keep.set(px.subarray(a, a + row)); px.copyWithin(a, b, b + row); px.set(keep, b); } return { picture: new ImageData(px, side, side), share: (this.frame.radius + HOOP.out) / wide };
  }
  close() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); this.canvas.width = this.canvas.height = 0; }
}
