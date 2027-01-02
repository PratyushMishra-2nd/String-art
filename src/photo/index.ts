// The photo step for the screens. All the work happens in one worker on this device; the photo is never sent anywhere.
import type { Portrait } from "../engine/contract.ts";
import type { Head } from "./shape.ts";
/** A face in the photo, in photo pixels: the box from hairline to chin, by its top left corner. `id` 0 is the biggest.
 *  `notes`: what may spoil this face, worst first. For faces after the first, the light is only judged once they are framed: see `notesOf`. */
export type Found = { id: number; x: number; y: number; width: number; height: number; notes?: string[] };
/** A square in photo pixels, by its top left corner. It may reach past the photo's edge. */
export type Crop = { x: number; y: number; size: number };
let worker: Worker | null = null, next = 0, photos = 0, busy = false; const waiting = new Map<number, { ok: (v: any) => void; no: (e: Error) => void }>(), names = new WeakMap<ImageBitmap, number>(), crops = new WeakMap<Portrait, Crop>(), told = new WeakMap<Portrait, string[]>(), heads = new WeakMap<Portrait, Head>();
function start() {
  if (worker) return worker; worker = new Worker(new URL("photo/worker.js", document.baseURI), { type: "module" });
  worker.onmessage = e => { const w = waiting.get(e.data.id); waiting.delete(e.data.id); if (w) e.data.error ? w.no(new Error(e.data.error)) : w.ok(e.data.value); };
  worker.onerror = e => { for (const w of waiting.values()) w.no(new Error(e.message || "The photo worker could not start")); waiting.clear(); worker = null; }; return worker;
}
/** Lets the models and their memory go. The next call starts afresh. */
export function release() { if (waiting.size) return; worker?.terminate(); worker = null; }
const ask = (m: object, move: Transferable[] = []) => new Promise<any>((ok, no) => { const id = next++; waiting.set(id, { ok, no }); start().postMessage({ id, ...m }, move); });
async function about(image: ImageBitmap, m: object) { let photo = names.get(image); if (photo === undefined) names.set(image, photo = photos++); const r = await ask({ ...m, photo }); return r === "again" ? ask({ ...m, photo, image }) : r; } // the photo is copied over once, not on every call
/** Start loading the models. Call it when "Choose a photo" or "Use my camera" is pressed, or as soon as the page is idle. Safe to call often.
 *  Resolves when the careful cut-out has arrived too: true if it did. A portrait framed before that used the quick one, so frame it again. */
export const warm = (): Promise<boolean> => ask({ do: "whole" });
/** Finds every face, biggest first, and says in plain words what may spoil the portrait, worst first. With several faces `notes` is only about that; use each face's own `notes`. `board`: "both" when white thread on black would hold up too; otherwise suggest black on white. */
export const readPhoto = (image: ImageBitmap): Promise<{ faces: Found[]; notes: string[]; board: "light" | "both" }> => about(image, { do: "read" });
/** The framed Portrait. `face` null: a pet or an object. `crop` null: framed for you; `cropOf` says where. */
export async function frame(image: ImageBitmap, face: Found | null, crop: Crop | null): Promise<Portrait> { const r = await about(image, { do: "frame", face: face?.id ?? null, crop }); crops.set(r.portrait, r.crop); told.set(r.portrait, r.notes); if (r.head) heads.set(r.portrait, r.head); return r.portrait; }
/** The square a Portrait was cut from, so the screen can show it and let people move it. */
export const cropOf = (p: Portrait) => crops.get(p) ?? null;
/** Where the hair, glasses, eyes and mouth are. Null for a pet, or before the larger model has arrived. */
export const headOf = (p: Portrait) => heads.get(p) ?? null;
/** Everything there is to say about the face in a Portrait, its light included. */
export const notesOf = (p: Portrait) => told.get(p) ?? [];
/** One camera frame. Null when there is no face, or while the last frame is still being worked on. */
export async function live(video: HTMLVideoElement): Promise<Portrait | null> {
  if (busy || video.readyState < 2 || !video.videoWidth) return null; busy = true;
  try { const k = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight)), image = await createImageBitmap(video, { resizeWidth: Math.round(video.videoWidth * k), resizeHeight: Math.round(video.videoHeight * k) }); return await ask({ do: "live", image, ms: performance.now() }, [image]); } finally { busy = false; }
}
