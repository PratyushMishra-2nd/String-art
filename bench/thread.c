// The same solver in C with hand-written SIMD, for the benchmark only. Same exports and argument order as blood/thread.blood (a table arrives as pointer, length).
#include <wasm_simd128.h>
typedef unsigned char u8; typedef unsigned short u16; typedef short i16; typedef int i32; typedef unsigned int u32;
#define EXPORT(n) __attribute__((export_name(n)))
#define L(n) u32 n
extern u8 __heap_base; static u32 top;
EXPORT("blood_alloc") void *alloc(u32 size, u32 align) { if (!top) top = (u32)&__heap_base; u32 at = (top + align - 1) & ~(align - 1); top = at + size; u32 have = __builtin_wasm_memory_size(0) * 65536; if (top > have && __builtin_wasm_memory_grow(0, (top - have + 65535) / 65536) == -1ul) return 0; return (void *)at; }
static inline i32 clip(i32 v) { return v > 32767 ? 32767 : v < -32767 ? -32767 : v; }
static inline i32 gain(const u8 *T, const u8 *W, const u16 *D, const i32 *lut, i32 p, i32 a) { i32 d = D[p], q = d + a; if (q > 8191) q = 8191; if (d > 8191) d = 8191; i32 t = T[p] * 16, x = lut[d] - t, y = lut[q] - t; return clip(((x * x - y * y) >> 6) * W[p] >> 4); }
EXPORT("sa_field") u32 field(i16 *G, L(a1), const u8 *T, L(a2), const u8 *W, L(a3), const u16 *D, L(a4), const i32 *lut, L(a5), i32 a) { for (i32 y = 0; y < 256; y++) for (i32 x = 0; x < 256; x++) { i32 p = y * 256 + x, v = gain(T, W, D, lut, p, a); G[x * 256 + y] = v; G[65536 + p] = v; } return 1; }
// Each load32_lane fetches a pixel and its neighbour at once; the 16-bit dot product blends the pairs.
static inline i32 score(const i16 *G, const i32 *g) {
  const i16 *r = G + g[0]; i32 n = g[1], dy = g[3], i = 0, sum; v128_t acc = wasm_i32x4_splat(0), pos = wasm_i32x4_make(g[2], g[2] + dy, g[2] + 2 * dy, g[2] + 3 * dy), step = wasm_i32x4_splat(4 * dy);
  const v128_t m = wasm_i32x4_splat(63), one = wasm_i32x4_splat(64);
  for (; i + 4 <= n; i += 4) {
    v128_t k = wasm_i32x4_shr(pos, 16), f = wasm_v128_and(wasm_i32x4_shr(pos, 10), m), w = wasm_v128_or(wasm_i32x4_sub(one, f), wasm_i32x4_shl(f, 16));
    v128_t p = wasm_v128_load32_zero(r + wasm_i32x4_extract_lane(k, 0)); p = wasm_v128_load32_lane(r + 256 + wasm_i32x4_extract_lane(k, 1), p, 1); p = wasm_v128_load32_lane(r + 512 + wasm_i32x4_extract_lane(k, 2), p, 2); p = wasm_v128_load32_lane(r + 768 + wasm_i32x4_extract_lane(k, 3), p, 3);
    acc = wasm_i32x4_add(acc, wasm_i32x4_dot_i16x8(p, w)); r += 1024; pos = wasm_i32x4_add(pos, step);
  }
  sum = wasm_i32x4_extract_lane(acc, 0) + wasm_i32x4_extract_lane(acc, 1) + wasm_i32x4_extract_lane(acc, 2) + wasm_i32x4_extract_lane(acc, 3);
  for (i32 q = g[2] + i * dy; i < n; i++) { i32 k = q >> 16, f = (q >> 10) & 63; sum += r[k] * (64 - f) + r[k + 1] * f; r += 256; q += dy; }
  return (sum >> 10) * g[4] >> 4;
}
EXPORT("sa_rows") u32 rows(i32 *row, L(a1), const i16 *G, L(a2), const i32 *geom, L(a3), const i32 *id, L(a4), u32 N) { for (u32 i = 0; i < N; i++) { row[i * N + i] = 0; for (u32 j = i + 1; j < N; j++) { i32 c = id[i * N + j], s = c < 0 ? 0 : score(G, geom + c * 5); row[i * N + j] = s; row[j * N + i] = s; } } return 1; }
static inline u32 choose(const i16 *G, const i32 *geom, const i32 *id, i32 *row, u32 N, u32 at) {
  i32 *r = row + at * N, top = 0, best = 0; const i32 *c = id + at * N; u32 who = 0, pick = N;
  for (u32 q = 0; q < N; q++) if (r[q] > top) top = r[q], who = q;
  if (top > 0) { i32 s = score(G, geom + c[who] * 5); r[who] = s; row[who * N + at] = s; if (s > 0) best = s, pick = who;
    for (u32 q = 0; q < N; q++) if (r[q] > best) { s = score(G, geom + c[q] * 5); r[q] = s; row[q * N + at] = s; if (s > best) best = s, pick = q; } }
  return pick;
}
#define TAKE const i32 *g = geom + id[at * N + pick] * 5; row[at * N + pick] = row[pick * N + at] = 0; id[at * N + pick] = id[pick * N + at] = -1; i32 col = g[0] < 65536, line = (g[0] >> 8) & 255, pos = g[2], cover = a * g[4] >> 8;
EXPORT("sa_wind") u32 wind(i16 *G, L(a1), const u8 *T, L(a2), const u8 *W, L(a3), u16 *D, L(a4), const i32 *lut, L(a5), const i32 *geom, L(a6), i32 *id, L(a7), i32 *row, L(a8), u32 N, i32 *out, u32 want, i32 a, u32 at) {
  u32 done = 0;
  while (done < want) { u32 pick = choose(G, geom, id, row, N, at); if (pick == N) break; TAKE
    for (i32 i = 0; i < g[1]; i++, line++, pos += g[3]) { i32 k = pos >> 16, u = cover * ((pos >> 10) & 63) >> 6; for (i32 j = 0; j < 2; j++) { i32 x = col ? line : k + j, y = col ? k + j : line, p = y * 256 + x, d = D[p] + (j ? u : cover - u); D[p] = d > 32767 ? 32767 : d; i32 v = gain(T, W, D, lut, p, a); G[x * 256 + y] = v; G[65536 + p] = v; } }
    out[done++] = pick; at = pick; }
  return done;
}
static inline i32 two(const u16 *E, const u16 *B, const u8 *T, const u8 *H, const u8 *W, const u8 *V, const i32 *lut, i32 p, i32 a, i32 ie, i32 ib) {
  i32 e = E[p], b = B[p], t = T[p] * 16, h = H[p] * 16, x = lut[e >> 3] - t, y = lut[(e + ((ie - e) * a >> 10)) >> 3] - t, z = lut[b >> 3] - h, w = lut[(b + ((ib - b) * a >> 10)) >> 3] - h;
  return clip((((x * x - y * y) >> 6) * W[p] + ((z * z - w * w) >> 6) * V[p]) >> 4);
}
EXPORT("sa_field_two") u32 field_two(i16 *G, L(a1), const u16 *E, L(a2), const u16 *B, L(a3), const u8 *T, L(a4), const u8 *H, L(a5), const u8 *W, L(a6), const u8 *V, L(a7), const i32 *lut, L(a8), i32 a, i32 ie, i32 ib) { for (i32 y = 0; y < 256; y++) for (i32 x = 0; x < 256; x++) { i32 p = y * 256 + x, v = two(E, B, T, H, W, V, lut, p, a, ie, ib); G[x * 256 + y] = v; G[65536 + p] = v; } return 1; }
EXPORT("sa_wind_two") u32 wind_two(i16 *G, L(a1), u16 *E, L(a2), u16 *B, L(a3), const u8 *T, L(a4), const u8 *H, L(a5), const u8 *W, L(a6), const u8 *V, L(a7), const i32 *lut, L(a8), const i32 *geom, L(a9), i32 *id, L(a10), i32 *row, L(a11), u32 N, i32 *out, u32 want, i32 a, u32 at, i32 ie, i32 ib) {
  u32 done = 0;
  while (done < want) { u32 pick = choose(G, geom, id, row, N, at); if (pick == N) break; TAKE
    for (i32 i = 0; i < g[1]; i++, line++, pos += g[3]) { i32 k = pos >> 16, u = cover * ((pos >> 10) & 63) >> 6; for (i32 j = 0; j < 2; j++) { i32 x = col ? line : k + j, y = col ? k + j : line, p = y * 256 + x, part = j ? u : cover - u; if (part > 1024) part = 1024; E[p] += (ie - E[p]) * part >> 10; B[p] += (ib - B[p]) * part >> 10; i32 v = two(E, B, T, H, W, V, lut, p, a, ie, ib); G[x * 256 + y] = v; G[65536 + p] = v; } }
    out[done++] = pick; at = pick; }
  return done;
}
