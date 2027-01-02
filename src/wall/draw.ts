// Draws the board on the wall with WebGL2. It draws when it is told to and never by itself.
import { FULL_V, NAIL_F, PLASTER_F, ROOM_F, SHADOW_F, SHOW_F, STRAND_V, THREAD_F } from "./shaders.ts";
import type { Strands } from "./strands.ts";
type V3 = [number, number, number];
/** Everything that decides one picture. Millimetres, with 0, 0, 0 at the middle of the board; `shift` is in screen pixels, y down. */
export type Pose = {
  /** How far the eye is from the board, and the point it looks at. */ away: number; x: number; y: number; yaw: number; pitch: number; shift: [number, number]; lamp: V3;
  /** 0 is the flat picture, 1 the real object. */ real: number; /** How far nails and thread have risen. */ rise: number; /** How far the room has spread. */ veil: number; blue: number;
};
/** Half the height of the view at a distance of 1. A long lens, as for a portrait. */
export const VIEW = Math.tan(Math.PI / 12);
const SMALL = 1024, PLASTER = 1024, LAMP_R = 34, WHITE: V3 = [1.03, .985, .9], DUSK: V3 = [.27, .285, .32], HOME = 640;

export class Drawing {
  private gl: WebGL2RenderingContext; private progs: Record<string, { p: WebGLProgram; at: (name: string) => WebGLUniformLocation | null }> = {}; private quad: WebGLVertexArrayObject; private thread: WebGLVertexArrayObject; private nail: WebGLVertexArrayObject; private counts: [number, number];
  private shade!: Sheet; private scene!: Sheet; private pile: Sheet; private plaster: Sheet; private w = 0; private h = 0;
  constructor(readonly canvas: HTMLCanvasElement, s: Strands, private threadMm: number, private boardMm: number) {
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false, alpha: true, powerPreference: "high-performance" }); if (!gl || !(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float"))) throw new Error("No WebGL2"); this.gl = gl;
    const nail = "#define NAIL\n", shadow = "#define SHADOW\n"; for (const [name, v, f, d] of [["thread", STRAND_V, THREAD_F, ""], ["nail", STRAND_V, NAIL_F, nail], ["threadShadow", STRAND_V, SHADOW_F, shadow], ["nailShadow", STRAND_V, SHADOW_F, nail + shadow], ["room", FULL_V, ROOM_F, ""], ["plaster", FULL_V, PLASTER_F, ""], ["show", FULL_V, SHOW_F, ""]] as const) this.progs[name] = program(gl, v, f, d);
    this.quad = gl.createVertexArray(); this.thread = this.ribbons(s.threads); this.nail = this.ribbons(s.nails); this.counts = [s.threads.length / 8, s.nails.length / 8]; gl.disable(gl.DEPTH_TEST);
    this.plaster = new Sheet(gl, PLASTER, PLASTER, gl.RGBA8, true, true); this.into(this.plaster); this.use("plaster"); this.full(); this.plaster.shrink();
    // how much thread lies over each part of the board, seen from straight above
    this.pile = new Sheet(gl, SMALL, SMALL, gl.RGBA16F, true); this.w = this.h = SMALL; const far = 1e5, flat: Pose = { away: far, x: 0, y: 0, yaw: 0, pitch: 0, shift: [0, 0], lamp: [0, 0, far], real: 0, rise: 0, veil: 1, blue: 0 };
    this.shadows(flat, this.pile, SMALL * far / boardMm); this.pile.shrink(); this.w = this.h = 0;
  }
  private ribbons(data: Float32Array) { const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); [3, 3, 2].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, i * 12); gl.vertexAttribDivisor(i, 1); }); return v; }
  private use(name: string) { const p = this.progs[name]!; this.gl.useProgram(p.p); this.gl.uniform2f(p.at("size"), this.w || PLASTER, this.h || PLASTER); return p.at; }
  private into(s: Sheet | null) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, s?.frame ?? null); gl.viewport(0, 0, s?.w ?? this.w, s?.h ?? this.h); }
  private full() { this.gl.bindVertexArray(this.quad); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }
  private see(at: (n: string) => WebGLUniformLocation | null, entries: [string, Sheet][]) { const gl = this.gl; entries.forEach(([n, s], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.uniform1i(at(n), i); }); }
  /** The eye and the lamp, for one program. `zoom` is pixels for each millimetre at a distance of one. */
  private look(name: string, o: Pose, zoom: number) {
    const gl = this.gl, at = this.use(name), cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), fwd: V3 = [-sy * cp, -sp, -cy * cp], up: V3 = [-sy * sp, cp, -cy * sp], k = this.w / (this.css || this.w), v = (n: string, a: V3) => gl.uniform3f(at(n), ...a), f = (n: string, a: number) => gl.uniform1f(at(n), a);
    v("fwd", fwd); v("up", up); v("right", [cy, 0, -sy]); v("eye", [o.x - fwd[0] * o.away, o.y - fwd[1] * o.away, -fwd[2] * o.away]); v("lens", [zoom, this.w / 2 + o.shift[0] * k, this.h / 2 - o.shift[1] * k]);
    // the eye gets used to a brighter or darker lamp, but only partly
    const [lx, ly, lz] = o.lamp, middle = Math.hypot(lx - o.x, ly - o.y, lz) ** 3 / lz, power = (.78 - .13 * o.blue) * HOME * HOME * (middle / (HOME * HOME)) ** .72; const mix = (a: V3, m: number, b = o.blue): V3 => [a[0] + (m - a[0]) * b, a[1] + (m - a[1]) * b, a[2] + (m - a[2]) * b];
    // the blue light is a wide soft one: a small bright one would draw the first person again, in shadows and glints
    v("lamp", o.lamp); v("lampTint", mix(WHITE, 1)); v("sky", mix(DUSK, .46)); f("lampR", LAMP_R * (1 + 1.8 * o.blue)); f("sheen", .4 - .26 * o.blue); f("power", power); f("rise", o.rise); f("real", o.real); f("boardR", this.boardMm / 2); f("threadR", this.threadMm / 2); f("aperture", 1.15 * o.real); f("focus", o.away - 7 * o.rise); return at; }
  private strands(v: WebGLVertexArrayObject, n: number) { this.gl.bindVertexArray(v); this.gl.drawArraysInstanced(this.gl.TRIANGLE_STRIP, 0, 4, n); }
  private shadows(o: Pose, to: Sheet, zoom: number) { const gl = this.gl; this.into(to); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); this.look("threadShadow", o, zoom); this.strands(this.thread, this.counts[0]); if (o.rise) { this.look("nailShadow", o, zoom); this.strands(this.nail, this.counts[1]); } gl.disable(gl.BLEND); }
  private css = 0;
  /** `scale` is canvas pixels for each screen pixel. */
  size(cssW: number, cssH: number, scale: number) {
    const w = Math.round(cssW * scale), h = Math.round(cssH * scale), gl = this.gl; this.css = cssW; if (w === this.w && h === this.h) return; this.w = this.canvas.width = w; this.h = this.canvas.height = h;
    this.shade?.free(); this.scene?.free(); this.shade = new Sheet(gl, w, h, gl.RGBA16F); this.scene = new Sheet(gl, w, h, gl.RGBA16F);
  }
  draw(o: Pose) {
    const gl = this.gl, zoom = this.h / 2 / VIEW; if (gl.isContextLost()) return; this.shadows(o, this.shade, zoom);
    this.into(this.scene); this.see(this.look("room", o, zoom), [["shade", this.shade], ["pile", this.pile], ["plaster", this.plaster]]); this.full();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.see(this.look("thread", o, zoom), [["shade", this.shade], ["pile", this.pile]]); this.strands(this.thread, this.counts[0]); this.see(this.look("nail", o, zoom), [["shade", this.shade]]); this.strands(this.nail, this.counts[1]); gl.disable(gl.BLEND);
    this.into(null); const at = this.use("show"), k = this.w / this.css; this.see(at, [["scene", this.scene]]); gl.uniform3f(at("disc"), this.w / 2 + o.shift[0] * k - o.x * zoom / o.away, this.h / 2 - o.shift[1] * k - o.y * zoom / o.away, this.boardMm / 2 * zoom / o.away); gl.uniform1f(at("blue"), o.blue); gl.uniform1f(at("veil"), o.veil); gl.uniform1f(at("real"), o.real); gl.uniform1f(at("dot_"), k); gl.uniform1f(at("seed"), 0); this.full();
  }
  /** Gives the graphics card everything back. */
  close() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); this.canvas.width = this.canvas.height = 0; }
}

/** A picture kept on the graphics card. */
export class Sheet {
  readonly tex: WebGLTexture; readonly frame: WebGLFramebuffer;
  constructor(private gl: WebGL2RenderingContext, readonly w: number, readonly h: number, format: number, small = false, repeat = false) {
    this.tex = gl.createTexture(); this.frame = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texStorage2D(gl.TEXTURE_2D, small ? Math.floor(Math.log2(w)) + 1 : 1, format, w, h); const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, small ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); const sharp = gl.getExtension("EXT_texture_filter_anisotropic"); if (repeat && sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("No room on the graphics card");
  }
  shrink() { this.gl.bindTexture(this.gl.TEXTURE_2D, this.tex); this.gl.generateMipmap(this.gl.TEXTURE_2D); }
  free() { this.gl.deleteTexture(this.tex); this.gl.deleteFramebuffer(this.frame); }
}
export function program(gl: WebGL2RenderingContext, v: string, f: string, defines: string) {
  const p = gl.createProgram(), parts = ([[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const).map(([type, text]) => { const s = gl.createShader(type)!; gl.shaderSource(s, text.replace("\n", `\n${defines}`)); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Shader: ${parts.map(s => gl.getShaderInfoLog(s)).join("")}${gl.getProgramInfoLog(p)}`); parts.forEach(s => gl.deleteShader(s)); const seen = new Map<string, WebGLUniformLocation | null>(); return { p, at: (n: string) => { if (!seen.has(n)) seen.set(n, gl.getUniformLocation(p, n)); return seen.get(n)!; } };
}
