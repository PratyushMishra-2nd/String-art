// A portrait inside a link: the nails in winding order, packed into the part after "#", which browsers never send to a server.
import type { Ground, Plan } from "./engine/contract.ts";
export type Gift = { nails: number; path: number[]; second?: Plan["second"]; ground: Ground; note: string };
const to = (b: Uint8Array) => { let s = ""; for (const v of b) s += String.fromCharCode(v); return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, ""); };
const from = (s: string) => Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
/** 9 bits a nail, enough for 512. */
function pack(path: number[]) { const o = new Uint8Array(Math.ceil(path.length * 9 / 8)); path.forEach((n, i) => { for (let b = 0; b < 9; b++) if (n >> b & 1) { const k = i * 9 + b; o[k >> 3]! |= 1 << (k & 7); } }); return o; }
const unpack = (b: Uint8Array, count: number) => Array.from({ length: count }, (_, i) => { let n = 0; for (let k = 0; k < 9; k++) if (b[(i * 9 + k) >> 3]! >> ((i * 9 + k) & 7) & 1) n |= 1 << k; return n; });
export function wrap(g: Gift): string {
  const head = [1, g.nails, g.ground === "dark" ? 1 : 0, g.path.length, g.second?.path.length ?? 0, (g.second?.runs ?? []).map(r => (r.colour === "blue" ? "b" : "y") + r.lines).join("")].join(".");
  return `#for=${head}.${to(pack(g.path))}.${g.second ? to(pack(g.second.path)) : ""}.${to(new TextEncoder().encode(g.note.slice(0, 280)))}`;
}
/** Null when the link is not a gift or was cut short on its way. */
export function unwrap(hash: string): Gift | null {
  if (!hash.startsWith("#for=")) return null; const p = hash.slice(5).split("."); if (p.length !== 9 || p[0] !== "1") return null;
  try {
    const nails = +p[1]!, a = +p[3]!, b = +p[4]!; if (!(nails >= 3 && nails <= 512 && a >= 2 && a <= 12000 && b >= 0 && b <= 12000)) return null;
    const one = from(p[6]!), two = from(p[7]!); if (one.length !== Math.ceil(a * 9 / 8) || two.length !== Math.ceil(b * 9 / 8)) return null;
    const path = unpack(one, a), more = unpack(two, b); if ([...path, ...more].some(n => n >= nails)) return null;
    const runs = [...p[5]!.matchAll(/([by])(\d+)/g)].map(m => ({ colour: m[1] === "b" ? "blue" as const : "yellow" as const, lines: +m[2]! })), sum = (c: string) => runs.reduce((s, r) => s + (r.colour === c ? r.lines : 0), 0); if (b && (sum("blue") !== a - 1 || sum("yellow") !== b - 1)) return null;
    return { nails, path, ground: p[2] === "1" ? "dark" : "light", note: new TextDecoder().decode(from(p[8]!)), ...(b ? { second: { path: more, runs } } : {}) };
  } catch { return null; }
}
