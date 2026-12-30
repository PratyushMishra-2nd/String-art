// The solver's inner loops in TypeScript: the twin of blood/thread.blood, line for line. Integers only, so both give the same threads.
/** Every table the solver works on. In WebAssembly they all live inside the engine's own memory, so nothing is copied to call it. */
export type Tables = {
  /** What one more thread would gain at each pixel, by columns and then by rows. `gain2` is the yellow thread's. */
  gain: Int16Array; gain2: Int16Array;
  target: Uint8Array; care: Uint8Array; hidden: Uint8Array; hiddenCare: Uint8Array;
  /** Darkness so far, 1024 to a unit, for one thread colour. */
  dark: Uint16Array;
  /** Light so far in daylight and in blue light, for two colours. */
  eye: Uint16Array; blue: Uint16Array;
  /** From darkness (or light) to how light it looks, 0 to 4080. */
  look: Int32Array;
  /** Five numbers a line: where it starts, steps, position, slope, length factor. */
  lines: Int32Array;
  /** Which line joins two nails, -1 when it is used or too short. What each was worth when last looked at. */
  id: Int32Array; worth: Int32Array; id2: Int32Array; worth2: Int32Array;
  out: Int32Array;
};
export type Colour = { gain: Int16Array; id: Int32Array; worth: Int32Array; ink: readonly [eye: number, blue: number] };
export type Kernel = {
  tables: Tables;
  field(cover: number): void;
  rows(gain: Int16Array, id: Int32Array, worth: Int32Array, nails: number): void;
  wind(nails: number, want: number, cover: number, from: number): number;
  fieldTwo(c: Colour, cover: number): void;
  windTwo(c: Colour, nails: number, want: number, cover: number, from: number): number;
};
export const MOST_NAILS = 512, MOST_LINES = 16384;
const PIXELS = 65536;
export const SHAPES = {
  gain: [Int16Array, 2 * PIXELS], gain2: [Int16Array, 2 * PIXELS], target: [Uint8Array, PIXELS], care: [Uint8Array, PIXELS], hidden: [Uint8Array, PIXELS], hiddenCare: [Uint8Array, PIXELS],
  dark: [Uint16Array, PIXELS], eye: [Uint16Array, PIXELS], blue: [Uint16Array, PIXELS], look: [Int32Array, 8192], lines: [Int32Array, MOST_NAILS * (MOST_NAILS - 1) / 2 * 5],
  id: [Int32Array, MOST_NAILS ** 2], worth: [Int32Array, MOST_NAILS ** 2], id2: [Int32Array, MOST_NAILS ** 2], worth2: [Int32Array, MOST_NAILS ** 2], out: [Int32Array, MOST_LINES],
} as const;
const clip = (v: number) => v > 32767 ? 32767 : v < -32767 ? -32767 : v;

export function typescriptKernel(): Kernel {
  const t = Object.fromEntries(Object.entries(SHAPES).map(([k, [Kind, n]]) => [k, new Kind(n)])) as unknown as Tables;
  const { target, care, hidden, hiddenCare, dark, eye, blue, look, lines, out } = t;
  function gain(p: number, a: number) {
    let d = dark[p]!, q = d + a; if (q > 8191) q = 8191; if (d > 8191) d = 8191;
    const v = target[p]! << 4, x = look[d]! - v, y = look[q]! - v;
    return clip(Math.imul((Math.imul(x, x) - Math.imul(y, y)) >> 6, care[p]!) >> 4);
  }
  function gainTwo(p: number, a: number, inkEye: number, inkBlue: number) {
    const e = eye[p]!, b = blue[p]!, s = target[p]! << 4, h = hidden[p]! << 4;
    const x = look[e >> 3]! - s, y = look[(e + (Math.imul(inkEye - e, a) >> 10)) >> 3]! - s, z = look[b >> 3]! - h, w = look[(b + (Math.imul(inkBlue - b, a) >> 10)) >> 3]! - h;
    return clip((Math.imul((Math.imul(x, x) - Math.imul(y, y)) >> 6, care[p]!) + Math.imul((Math.imul(z, z) - Math.imul(w, w)) >> 6, hiddenCare[p]!)) >> 4);
  }
  function score(g: Int16Array, c: number) {
    c = Math.imul(c, 5); let at = lines[c]!, pos = lines[c + 2]!, sum = 0; const n = lines[c + 1]!, step = lines[c + 3]!;
    for (let i = 0; i < n; i++) { const k = (at + (pos >> 16)) | 0, f = (pos >> 10) & 63; sum = (sum + Math.imul(g[k]!, 64 - f) + Math.imul(g[k + 1]!, f)) | 0; at = (at + 256) | 0; pos = (pos + step) | 0; }
    return Math.imul(sum >> 10, lines[c + 4]!) >> 4;
  }
  /** The best free line from nail `at`, or -1 when none helps. A line whose last known worth is below the best is skipped. */
  function choose(g: Int16Array, id: Int32Array, worth: Int32Array, N: number, at: number) {
    const base = Math.imul(at, N); let top = 0, who = 0, best = 0, pick = -1;
    for (let q = 0; q < N; q++) { const r = worth[base + q]!; if (r > top) { top = r; who = q; } }
    if (top <= 0) return -1;
    const first = score(g, id[base + who]!); worth[base + who] = first; worth[who * N + at] = first; if (first > 0) { best = first; pick = who; }
    for (let q = 0; q < N; q++) if (worth[base + q]! > best) { const v = score(g, id[base + q]!); worth[base + q] = v; worth[q * N + at] = v; if (v > best) { best = v; pick = q; } }
    return pick;
  }
  function take(id: Int32Array, worth: Int32Array, a: number, b: number) { const c = id[a]! * 5; worth[a] = worth[b] = 0; id[a] = id[b] = -1; return c; }
  return {
    tables: t,
    field(a) { const g = t.gain; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const p = y << 8 | x, v = gain(p, a); g[x << 8 | y] = v; g[PIXELS + p] = v; } },
    rows(g, id, worth, N) { for (let i = 0; i < N; i++) { worth[i * N + i] = 0; for (let j = i + 1; j < N; j++) { const c = id[i * N + j]!, s = c < 0 ? 0 : score(g, c); worth[i * N + j] = s; worth[j * N + i] = s; } } },
    wind(N, want, a, at) {
      const g = t.gain; let done = 0;
      while (done < want) {
        const pick = choose(g, t.id, t.worth, N, at); if (pick < 0) break;
        const c = take(t.id, t.worth, at * N + pick, pick * N + at), col = lines[c]! < PIXELS, step = lines[c + 3]!, cover = Math.imul(a, lines[c + 4]!) >> 8; let line = (lines[c]! >> 8) & 255, pos = lines[c + 2]!;
        for (let i = lines[c + 1]!; i > 0; i--, line++, pos = (pos + step) | 0) {
          const k = pos >> 16, u = Math.imul(cover, (pos >> 10) & 63) >> 6;
          for (let j = 0; j < 2; j++) { const x = col ? line : k + j, y = col ? k + j : line, p = y << 8 | x, d = dark[p]! + (j ? u : cover - u); dark[p] = d > 32767 ? 32767 : d; const v = gain(p, a); g[x << 8 | y] = v; g[PIXELS + p] = v; }
        }
        out[done++] = pick; at = pick;
      }
      return done;
    },
    fieldTwo({ gain: g, ink: [e, b] }, a) { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const p = y << 8 | x, v = gainTwo(p, a, e, b); g[x << 8 | y] = v; g[PIXELS + p] = v; } },
    windTwo({ gain: g, id, worth, ink: [inkEye, inkBlue] }, N, want, a, at) {
      let done = 0;
      while (done < want) {
        const pick = choose(g, id, worth, N, at); if (pick < 0) break;
        const c = take(id, worth, at * N + pick, pick * N + at), col = lines[c]! < PIXELS, step = lines[c + 3]!, cover = Math.imul(a, lines[c + 4]!) >> 8; let line = (lines[c]! >> 8) & 255, pos = lines[c + 2]!;
        for (let i = lines[c + 1]!; i > 0; i--, line++, pos = (pos + step) | 0) {
          const k = pos >> 16, u = Math.imul(cover, (pos >> 10) & 63) >> 6;
          for (let j = 0; j < 2; j++) {
            const x = col ? line : k + j, y = col ? k + j : line, p = y << 8 | x, part = Math.min(1024, j ? u : cover - u), e = eye[p]!, b = blue[p]!;
            eye[p] = e + (Math.imul(inkEye - e, part) >> 10); blue[p] = b + (Math.imul(inkBlue - b, part) >> 10);
            const v = gainTwo(p, a, inkEye, inkBlue); g[x << 8 | y] = v; g[PIXELS + p] = v;
          }
        }
        out[done++] = pick; at = pick;
      }
      return done;
    },
  };
}

/** The same kernel from WebAssembly. All memory is taken here, once: memory that grows later would cut off every table made before. */
export function wasmKernel(bytes: BufferSource): Kernel {
  const x = new WebAssembly.Instance(new WebAssembly.Module(bytes), {}).exports as Record<string, (...n: number[]) => number> & { memory: WebAssembly.Memory };
  x.__wasm_call_ctors?.();
  const spots = Object.entries(SHAPES).map(([k, [Kind, n]]) => { const at = x.blood_alloc!(n * Kind.BYTES_PER_ELEMENT, 16) >>> 0; if (!at) throw new Error("no memory for the solver"); return [k, Kind, n, at] as const; });
  const t = Object.fromEntries(spots.map(([k, Kind, n, at]) => [k, new Kind(x.memory.buffer, at, n)])) as unknown as Tables;
  const s = (a: { byteOffset: number; length: number }, n = a.length) => [a.byteOffset, n];
  const ok = (v: number) => { if (!v) throw new Error("the solver refused its tables"); };
  return {
    tables: t,
    field: a => ok(x.sa_field!(...s(t.gain), ...s(t.target), ...s(t.care), ...s(t.dark), ...s(t.look), a)),
    rows: (g, id, worth, N) => ok(x.sa_rows!(...s(worth), ...s(g), ...s(t.lines), ...s(id), N)),
    wind: (N, want, a, at) => x.sa_wind!(...s(t.gain), ...s(t.target), ...s(t.care), ...s(t.dark), ...s(t.look), ...s(t.lines), ...s(t.id), ...s(t.worth), N, ...s(t.out, want), a, at) >>> 0,
    fieldTwo: (c, a) => ok(x.sa_field_two!(...s(c.gain), ...s(t.eye), ...s(t.blue), ...s(t.target), ...s(t.hidden), ...s(t.care), ...s(t.hiddenCare), ...s(t.look), a, ...c.ink)),
    windTwo: (c, N, want, a, at) => x.sa_wind_two!(...s(c.gain), ...s(t.eye), ...s(t.blue), ...s(t.target), ...s(t.hidden), ...s(t.care), ...s(t.hiddenCare), ...s(t.look), ...s(t.lines), ...s(c.id), ...s(c.worth), N, ...s(t.out, want), a, at, ...c.ink) >>> 0,
  };
}
