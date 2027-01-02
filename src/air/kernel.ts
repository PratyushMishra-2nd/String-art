// The sculpture solver's inner loops in TypeScript: the twin of blood/air/air.blood, line for line. Integers only, so both give the same thread.
import { MOST_NAILS, MOST_VIEWS, pairs } from "./lines.ts";
const P = 65536;
export const MOST_LINES = 24000;
/** The tables, for so many nails and eyes. The pictures always have room for every eye; the big tables only take what is needed. */
export const shapes = (nails: number, views: number) => ({
  /** What one more thread would gain at each pixel, for each eye: by columns, then by rows. */ gain: [Int16Array, MOST_VIEWS * 2 * P],
  target: [Uint8Array, MOST_VIEWS * P], care: [Uint8Array, MOST_VIEWS * P], /** Thread so far, 1024 to a whole pixel. */ dark: [Uint16Array, MOST_VIEWS * P],
  look: [Int32Array, 8192], lines: [Int32Array, pairs(nails) * views * 3],
  /** 1 while the line between two nails may still be used. */ free: [Uint8Array, nails ** 2], /** What it was worth when last looked at. */ worth: [Int32Array, nails ** 2],
  /** Nails in winding order. */ path: [Int32Array, MOST_LINES + 1],
} as const);
type Shapes = ReturnType<typeof shapes>;
export type Tables = { -readonly [K in keyof Shapes]: InstanceType<Shapes[K][0]> };
export type Kernel = {
  tables: Tables;
  /** Works out every gain, then what every free line is worth. */ look(nails: number, views: number, cover: number): void;
  /** Winds on from `path[done]` until `want` lines are on or nothing helps. Returns the lines on now. */ wind(nails: number, views: number, cover: number, done: number, want: number): number;
  /** Takes each turn from `from` up to `to` off its nail and puts it where its two lines do most good. Returns how many moved. */ polish(nails: number, views: number, cover: number, from: number, to: number): number;
};
const clip = (v: number) => v > 32767 ? 32767 : v < -32767 ? -32767 : v;
export function typescriptKernel(nails = MOST_NAILS, views = MOST_VIEWS): Kernel {
  const t = Object.fromEntries(Object.entries(shapes(nails, views)).map(([k, [Kind, n]]) => [k, new Kind(n)])) as unknown as Tables, { gain: g, target, care, dark, look, lines, free, worth, path } = t;
  function gain(p: number, a: number) {
    let d = dark[p]!, q = d + a; if (q > 8191) q = 8191; if (d > 8191) d = 8191;
    const v = target[p]! << 4, x = look[d]! - v, y = look[q]! - v;
    return clip(Math.imul((Math.imul(x, x) - Math.imul(y, y)) >> 6, care[p]!) >> 4);
  }
  /** What one line is worth: the gains under it, for every eye at once. */
  function score(c: number, V: number) {
    let all = 0, q = Math.imul(Math.imul(c, V), 3);
    for (let v = 0; v < V; v++, q += 3) {
      const w = lines[q]!, n = w >> 17, s = lines[q + 2]!, step = s >> 11; let at = (w & 131071) + (v << 17) | 0, pos = lines[q + 1]!, sum = 0;
      for (let i = 0; i < n; i++) { const k = at + (pos >> 16) | 0, f = (pos >> 10) & 63; sum = (sum + Math.imul(g[k]!, 64 - f) + Math.imul(g[k + 1]!, f)) | 0; at = (at + 256) | 0; pos = (pos + step) | 0; }
      all = (all + (Math.imul(sum >> 10, s & 2047) >> 4)) | 0;
    }
    return all;
  }
  const line = (a: number, b: number, M: number) => a < b ? (Math.imul(a, 2 * M - a - 1) >> 1) + b - a - 1 : (Math.imul(b, 2 * M - b - 1) >> 1) + a - b - 1;
  function price(a: number, b: number, M: number, V: number) { const s = score(line(a, b, M), V); worth[Math.imul(a, M) + b] = s; worth[Math.imul(b, M) + a] = s; return s; }
  /** Puts a thread on (`sign` 1) or takes it off (-1), for every eye. */
  function put(a: number, b: number, M: number, V: number, cover: number, sign: number) {
    const open = sign < 0 ? 1 : 0; free[Math.imul(a, M) + b] = open; free[Math.imul(b, M) + a] = open;
    let q = Math.imul(Math.imul(line(a, b, M), V), 3);
    for (let v = 0; v < V; v++, q += 3) {
      const w = lines[q]!, col = (w & 65536) === 0, s = lines[q + 2]!, step = s >> 11, all = Math.imul(cover, s & 2047) >> 8, G = v << 17, D = v << 16; let n = w >> 17, x0 = (w >> 8) & 255, pos = lines[q + 1]!;
      for (; n > 0; n--, x0++, pos = (pos + step) | 0) {
        const k = pos >> 16, u = Math.imul(all, (pos >> 10) & 63) >> 6;
        for (let j = 0; j < 2; j++) { const x = col ? x0 : k + j, y = col ? k + j : x0, p = D + (y << 8 | x), part = j ? u : all - u; dark[p] = dark[p]! + (sign < 0 ? -part : part); const e = gain(p, cover); g[G + (x << 8 | y)] = e; g[G + P + (y << 8 | x)] = e; }
      }
    }
  }
  return {
    tables: t,
    look(M, V, a) {
      for (let v = 0; v < V; v++) for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const e = gain((v << 16) + (y << 8 | x), a); g[(v << 17) + (x << 8 | y)] = e; g[(v << 17) + P + (y << 8 | x)] = e; }
      for (let i = 0; i < M; i++) { worth[i * M + i] = 0; for (let j = i + 1; j < M; j++) price(i, j, M, V); }
    },
    wind(M, V, a, done, want) {
      while (done < want) {
        const at = path[done]!, base = Math.imul(at, M); let top = 0, who = 0, best = 0, pick = -1;
        for (let q = 0; q < M; q++) if (free[base + q] && worth[base + q]! > top) { top = worth[base + q]!; who = q; }
        if (top <= 0) break;
        const first = price(at, who, M, V); if (first > 0) { best = first; pick = who; }
        for (let q = 0; q < M; q++) if (free[base + q] && worth[base + q]! > best) { const s = price(at, q, M, V); if (s > best) { best = s; pick = q; } }
        if (pick < 0) break;
        put(at, pick, M, V, a, 1); path[++done] = pick;
      }
      return done;
    },
    polish(M, V, cover, from, to) {
      let moved = 0;
      for (let i = from; i < to; i++) {
        const a = path[i - 1]!, b = path[i]!, c = path[i + 1]!; if (a === c) continue;
        put(a, b, M, V, cover, -1); put(b, c, M, V, cover, -1);
        const A = Math.imul(a, M), C = Math.imul(c, M); let best = (price(a, b, M, V) + price(b, c, M, V)) | 0, pick = b, top = best, who = b;
        for (let q = 0; q < M; q++) if (free[A + q] && free[C + q]) { const s = (worth[A + q]! + worth[C + q]!) | 0; if (s > top) { top = s; who = q; } }
        if (who !== b) { const s = (price(a, who, M, V) + price(who, c, M, V)) | 0; if (s > best) { best = s; pick = who; } }
        for (let q = 0; q < M; q++) if (free[A + q] && free[C + q] && worth[A + q]! + worth[C + q]! > best) { const s = (price(a, q, M, V) + price(q, c, M, V)) | 0; if (s > best) { best = s; pick = q; } }
        put(a, pick, M, V, cover, 1); put(pick, c, M, V, cover, 1); path[i] = pick; if (pick !== b) moved++;
      }
      return moved;
    },
  };
}
/** The same kernel from WebAssembly. All memory is taken here, once: memory that grows later would cut off every table made before. */
export function wasmKernel(bytes: BufferSource, nails = MOST_NAILS, views = MOST_VIEWS): Kernel {
  const x = new WebAssembly.Instance(new WebAssembly.Module(bytes), {}).exports as Record<string, (...n: number[]) => number> & { memory: WebAssembly.Memory }; x.__wasm_call_ctors?.();
  const spots = Object.entries(shapes(nails, views)).map(([k, [Kind, n]]) => { const at = x.blood_alloc!(n * Kind.BYTES_PER_ELEMENT, 16) >>> 0; if (!at) throw new Error("no memory for the solver"); return [k, Kind, n, at] as const; });
  const t = Object.fromEntries(spots.map(([k, Kind, n, at]) => [k, new Kind(x.memory.buffer, at, n)])) as unknown as Tables, s = (a: { byteOffset: number; length: number }) => [a.byteOffset, a.length];
  const all = [...s(t.gain), ...s(t.target), ...s(t.care), ...s(t.dark), ...s(t.look), ...s(t.lines), ...s(t.free), ...s(t.worth)], path = s(t.path);
  return {
    tables: t,
    look: (M, V, a) => { if (!x.air_look!(...all, M, V, a)) throw new Error("the solver refused its tables"); },
    wind: (M, V, a, done, want) => x.air_wind!(...all, ...path, M, V, a, done, want) >>> 0,
    polish: (M, V, a, from, to) => x.air_polish!(...all, ...path, M, V, a, from, to) >>> 0,
  };
}
