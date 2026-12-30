// Make it for real: from a finished design to a finished portrait on the wall.
import type { Engine, Plan, Wish } from "../engine/contract.ts";
import { Make } from "./app.ts";
import { h } from "./dom.ts";
import icon from "./icon.png" with { type: "file" };
import worker from "./offline.js" with { type: "file" };
import { join, readPart, type Part } from "./recover.ts";
import { link, loop, p, Shell } from "./shell.ts";
import { begin, fromFile, savedBuilds, type Saved } from "./store.ts";
import { lost } from "./screens/help.ts";
import "./make.css";
export { savedBuilds, type Saved };
export { forget as forgetBuild } from "./store.ts";

/** Opens the maker's screens inside `root`. Close saves, removes them and calls `closed`. */
export function openMake(root: HTMLElement, start: { plan: Plan; wish: Wish; name: string } | { saved: Saved }, engine: Engine, closed: () => void = () => {}): { close(): void } {
  void keepOffline(); return new Make(root, "saved" in start ? start.saved : begin(start), engine, closed);
}

/** True when the page was opened from a code on a printed sheet. Then call `bringBack`. */
export const fromPaper = () => readPart(location.hash) !== null;
const PARTS = "make.parts";
/** Brings a build back from a saved file or from the printed codes, then opens it. */
export function bringBack(root: HTMLElement, engine: Engine, closed: () => void = () => {}): { close(): void } {
  let shell: Shell | null = new Shell(root), made: Make | null = null; const done = () => { shell?.close(); shell = null; removeEventListener("hashchange", scan); }, close = () => { if (made) return made.close(); done(); closed(); };
  const open = (saved: Saved, paper = false) => { done(); void keepOffline(); if (paper) saved.stage = "wind"; made = new Make(root, saved, engine, closed); if (paper) lost(made, "The codes may be older than your last evening of winding, so tell me where the thread is now. Follow it back from the loose end and read two nails."); };
  const show = (missing: number[] | null, of = 0, why = "") => {
    if (!shell) return; const pick = h<HTMLInputElement>("input", { type: "file", accept: ".thread,application/json,text/plain,application/octet-stream", hidden: true, onchange: async () => { const f = pick.files?.[0]; if (!f) return; try { open(fromFile(await f.text())); } catch (e) { show(missing, of, (e as Error).message); } pick.value = ""; } }), go = loop("Open a saved file", () => pick.click()), n = of - (missing?.length ?? 0);
    shell.top.replaceChildren(h("button.m-leave", { type: "button", onclick: close }, "Close")); shell.el.dataset.ground = "light";
    shell.show({ name: missing ? "codes" : "back", title: missing ? `${n} of ${of} codes in` : "Bring your build back", go: [go], body: [missing ? p(`Scan ${missing.length === 1 ? `code ${missing[0]}, the last one` : `codes ${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`}. Open your phone's camera, point it at the square, and tap the link. This page keeps the ones you've done.`, "m-lead") : p("Your lines, your board and your place can come from a file you kept or from your printed step sheet.", "m-lead"), missing && h("ol.m-parts", {}, ...Array.from({ length: of }, (_, i) => h("li", { class: missing.includes(i + 1) ? "" : "in" }, `${i + 1}`))), !!why && h("p.m-said.no", { role: "alert" }, why), h("div.m-go", {}, go), pick, !missing && h("h2", {}, "From the printed sheet"), !missing && p("The last page has square codes. Open your phone's camera, point it at the first one, and tap the link. Do the same for each."), missing && link("Start again", () => { localStorage.removeItem(PARTS); history.replaceState(null, "", location.pathname + location.search); show(null); })] }); };
  const scan = () => { const part = readPart(location.hash); if (!part) return show(null); history.replaceState(null, "", location.pathname + location.search); let have: Part[] = []; try { have = JSON.parse(localStorage.getItem(PARTS) ?? "[]") as Part[]; } catch { /* start fresh */ } have = [...have.filter(x => x.id === part.id && x.at !== part.at), part]; try { localStorage.setItem(PARTS, JSON.stringify(have)); } catch { /* one page can still hold them */ }
    try { const r = join(have); if ("missing" in r) return show(r.missing, part.of); localStorage.removeItem(PARTS); open(r.saved, true); } catch (e) { localStorage.removeItem(PARTS); show(null, 0, (e as Error).message); } };
  addEventListener("hashchange", scan); scan(); return { close };
}

let kept = false;
/** Keeps the app's files on the device and makes it possible to add it to the home screen. Safe to call early and often. */
export async function keepOffline() {
  if (kept) return; kept = true; const head = document.head, base = new URL("./", location.href).href, title = document.title, find = (q: string) => head.querySelector(q), png = new URL(icon, import.meta.url.startsWith("http") ? import.meta.url : base).href;
  if (!find("link[rel=manifest]")) head.append(h("link", { rel: "manifest", href: URL.createObjectURL(new Blob([JSON.stringify({ name: title, short_name: "One thread", id: base, start_url: base, scope: base, display: "standalone", background_color: "#7d2318", theme_color: "#7d2318", icons: [{ src: png, sizes: "512x512", type: "image/png", purpose: "any" }, { src: png, sizes: "512x512", type: "image/png", purpose: "maskable" }] })], { type: "application/manifest+json" })) }));
  if (!find("link[rel=apple-touch-icon]")) head.append(h("link", { rel: "apple-touch-icon", href: png })); if (!find("meta[name=apple-mobile-web-app-capable]")) head.append(h("meta", { name: "apple-mobile-web-app-capable", content: "yes" }));
  if (!("serviceWorker" in navigator) || !isSecureContext) return;
  try { const file = new URL(worker, import.meta.url), had = await navigator.serviceWorker.getRegistration(); if (had?.active && !/offline/.test(had.active.scriptURL)) return; await navigator.serviceWorker.register(file, { scope: "./" }); const reg = await navigator.serviceWorker.ready; reg.active?.postMessage({ keep: [location.href, ...performance.getEntriesByType("resource").map(e => e.name)] }); } catch { /* the app still works while there is a connection */ }
}
