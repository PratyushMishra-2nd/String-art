type Kid = Node | string | number | null | undefined | false;
/** `h("p.note", { id: "x" }, "words")`. Functions become listeners, everything else an attribute. */
export function h<T extends HTMLElement = HTMLElement>(what: string, more: Record<string, unknown> | Kid = {}, ...kids: Kid[]): T {
  const [tag, ...classes] = what.split("."), e = document.createElement(tag!) as T; if (classes.length) e.className = classes.join(" ");
  if (more instanceof Node || typeof more !== "object" || more === null) kids.unshift(more as Kid);
  else for (const [k, v] of Object.entries(more)) { if (v === false || v == null) continue; if (k.startsWith("on")) e.addEventListener(k.slice(2), v as EventListener); else if (k === "value") (e as unknown as HTMLInputElement).value = `${v}`; else if (k === "checked") (e as unknown as HTMLInputElement).checked = !!v; else e.setAttribute(k, v === true ? "" : `${v}`); }
  e.append(...kids.filter((k): k is Node | string | number => k != null && k !== false).map(k => typeof k === "number" ? `${k}` : k)); return e;
}
export function s(tag: string, at: Record<string, string | number> = {}, ...kids: (Node | string)[]) { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, `${v}`); e.append(...kids); return e; }
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const num = (n: number) => n.toLocaleString("en-IN");
/** A length of time as a person would say it: rough when long, exact when short. */
export function time(sec: number) { const m = sec / 60; if (m < 1.5) return "a minute"; if (m < 20) return `${Math.round(m)} minutes`; if (m < 57) return `${Math.round(m / 5) * 5} minutes`; const t = Math.round(m / (m < 300 ? 10 : 30)) * (m < 300 ? 10 : 30), hr = Math.floor(t / 60), r = t % 60; return `${hr} h${r ? ` ${r} min` : ""}`; }
/** Hours as a range: "5 to 9 hours". */
export const span = (a: number, b: number) => { if (b < 7200) { const m = (s: number) => Math.max(5, Math.round(s / 300) * 5), x = m(a), y = m(b); return x === y ? `${x} minutes` : `${x} to ${y} minutes`; } const r = (s: number) => Math.max(.5, Math.round(s / 1800) / 2), x = r(a), y = r(b); return x === y ? `${x} hours` : `${x} to ${y} hours`; };
/** Hands a file to the person: a normal download. */
export function give(name: string, data: BlobPart, type: string) { const url = URL.createObjectURL(new Blob([data], { type })), a = h("a", { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
export const fileName = (name: string) => (name || "string art").normalize("NFKC").replace(/[\\/:*?"<>|]+/g, " ").trim().replace(/\s+/g, "-").slice(0, 40) || "string-art";
