// Square codes for the printed sheet, following ISO 18004: a link in plain bytes, then capitals and digits packed two to 11 bits.
const PER = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28];
const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21];
const ALNUM = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
const raw = (v: number) => { let n = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; } return n; };
const mul = (a: number, b: number) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11d; z ^= (b >>> i & 1) * a; } return z; };
function check(data: number[], degree: number) {
  const g = Array<number>(degree).fill(0); g[degree - 1] = 1; let root = 1; for (let i = 0; i < degree; i++) { for (let j = 0; j < degree; j++) { g[j] = mul(g[j]!, root); if (j + 1 < degree) g[j]! ^= g[j + 1]!; } root = mul(root, 2); }
  const r = Array<number>(degree).fill(0); for (const b of data) { const f = b ^ r.shift()!; r.push(0); g.forEach((c, i) => { r[i]! ^= mul(c, f); }); } return r;
}
/** Rows of dark (true) and light squares, medium error correction, the smallest size that fits up to version 25. */
export function square(link: string, tail: string): boolean[][] {
  const head = new TextEncoder().encode(link), bits: number[] = [], put = (v: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push(v >>> i & 1); };
  const need = (v: number) => (link ? 4 + (v < 10 ? 8 : 16) + head.length * 8 : 0) + (tail ? 4 + (v < 10 ? 9 : 11) + (tail.length >> 1) * 11 + tail.length % 2 * 6 : 0), room = (v: number) => (raw(v) >> 3) - PER[v]! * BLOCKS[v]!;
  let v = 1; while (v <= 25 && need(v) > room(v) * 8) v++; if (v > 25) throw new Error("too much for one code");
  if (link) { put(4, 4); put(head.length, v < 10 ? 8 : 16); head.forEach(b => put(b, 8)); }
  if (tail) { put(2, 4); put(tail.length, v < 10 ? 9 : 11); for (let i = 0; i < tail.length; i += 2) { const a = ALNUM.indexOf(tail[i]!), b = i + 1 < tail.length ? ALNUM.indexOf(tail[i + 1]!) : 0; if (a < 0 || b < 0) throw new Error("letter"); if (i + 1 < tail.length) put(a * 45 + b, 11); else put(a, 6); } }
  const cap = room(v) * 8; put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0); const data: number[] = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2)); for (let p = 0xec; data.length < room(v); p ^= 0xfd) data.push(p);
  // split into blocks, add their checks, and deal them out in turn
  const nb = BLOCKS[v]!, ec = PER[v]!, total = raw(v) >> 3, short = nb - total % nb, len = Math.floor(total / nb), rows: { d: number[]; e: number[] }[] = []; for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k += len - ec + +(i >= short)); rows.push({ d, e: check(d, ec) }); }
  const words: number[] = []; for (let i = 0; i <= len - ec; i++) for (const r of rows) if (i < r.d.length) words.push(r.d[i]!); for (let i = 0; i < ec; i++) for (const r of rows) words.push(r.e[i]!);
  const n = v * 4 + 17, m = Array.from({ length: n }, () => Array<boolean>(n).fill(false)), fixed = m.map(r => r.slice()), set = (x: number, y: number, on: boolean) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y]![x] = on; fixed[y]![x] = true; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]] as const) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  if (v > 1) { const k = Math.floor(v / 7) + 2, step = Math.floor((v * 8 + k * 3 + 5) / (k * 4 - 4)) * 2, at = [6]; for (let p = n - 7; at.length < k; p -= step) at.splice(1, 0, p); at.forEach((x, i) => at.forEach((y, j) => { if (i === 0 && j === 0 || i === 0 && j === k - 1 || i === k - 1 && j === 0) return; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) set(x + a, y + b, Math.max(Math.abs(a), Math.abs(b)) !== 1); })); }
  const format = (mask: number) => { let r = mask; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537; const f = (mask << 10 | r) ^ 0x5412, b = (i: number) => (f >>> i & 1) === 1; for (let i = 0; i <= 5; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, b(i)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, b(i)); set(8, n - 8, true); };
  format(0); if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1f25; const f = v << 12 | r; for (let i = 0; i < 18; i++) { const on = (f >>> i & 1) === 1, a = n - 11 + i % 3, b = Math.floor(i / 3); set(a, b, on); set(b, a, on); } }
  let k = 0; for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? n - 1 - i : i; if (!fixed[y]![x] && k < words.length * 8) { m[y]![x] = (words[k >>> 3]! >>> 7 - (k & 7) & 1) === 1; k++; } } }
  const flips = [(x: number, y: number) => (x + y) % 2, (_: number, y: number) => y % 2, (x: number) => x % 3, (x: number, y: number) => (x + y) % 3, (x: number, y: number) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x: number, y: number) => x * y % 2 + x * y % 3, (x: number, y: number) => (x * y % 2 + x * y % 3) % 2, (x: number, y: number) => ((x + y) % 2 + x * y % 3) % 2];
  const flip = (f: number) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y]![x] && flips[f]!(x, y) === 0) m[y]![x] = !m[y]![x]; };
  const score = () => { let s = 0, dark = 0; for (let t = 0; t < 2; t++) for (let y = 0; y < n; y++) { let run = 0, last = false, row = ""; for (let x = 0; x < n; x++) { const c = t ? m[x]![y]! : m[y]![x]!; row += +c; if (x && c === last) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; last = c; if (!t && c) dark++; } for (const p of ["10111010000", "00001011101"]) for (let i = row.indexOf(p); i >= 0; i = row.indexOf(p, i + 1)) s += 40; }
    for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (m[y]![x] === m[y - 1]![x] && m[y]![x] === m[y]![x - 1] && m[y]![x] === m[y - 1]![x - 1]) s += 3; return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10; };
  let best = 0, low = Infinity; for (let f = 0; f < 8; f++) { flip(f); format(f); const s = score(); if (s < low) { low = s; best = f; } flip(f); } flip(best); format(best); return m;
}
