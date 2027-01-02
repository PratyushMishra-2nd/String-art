// Built as its own file, dist/photo/worker.js. The build copies the model files beside it.
import loader from "./models/vision_loader.js" with { type: "file" };
import wasm from "./models/vision.wasm" with { type: "file" };
import marks from "./models/face.task" with { type: "file" };
import quick from "./models/person.tflite" with { type: "file" };
import parts from "./models/parts.tflite" with { type: "file" };
import { openFinder } from "./find.ts";
import { camera, notesFor, open, portrait, read, type Photo } from "./work.ts";
const here = (p: unknown) => new URL(p as string, self.location.href).href, ready = openFinder({ loader: here(loader), wasm: here(wasm), marks: here(marks), quick: here(quick), parts: here(parts) }), kept = new Map<number, Photo>(); let film: ReturnType<typeof camera> | null = null, line = Promise.resolve();
async function answer(m: any): Promise<unknown> {
  const f = await ready; if (m.do === "live") return (film ??= camera(f))(m.image, m.ms);
  let p = kept.get(m.photo); if (!p) { if (!m.image) return "again"; kept.set(m.photo, p = open(m.image)); m.image.close(); if (kept.size > 2) kept.delete(kept.keys().next().value!); }
  if (m.do === "read") { const r = await read(f, p), k = p.k; return { notes: r.notes, measure: r.measure, board: r.board, faces: r.faces.map((q, id) => ({ id, x: (q.x - q.w / 2) / k, y: (q.y - q.h / 2) / k, width: q.w / k, height: q.h / k, notes: r.each[id] })) }; }
  const { portrait: r, square: s, measure, head } = await portrait(f, p, m.face, m.crop), b = m.face === null ? undefined : p.faces?.[m.face]; return { portrait: r, head, notes: b ? notesFor(p, b, measure) : [], crop: { x: (s.x - s.side / 2) / p.k, y: (s.y - s.side / 2) / p.k, size: s.side / p.k } };
}
self.onmessage = e => { if (e.data.do === "whole") { ready.then(async f => { await f.whole; self.postMessage({ id: e.data.id, value: f.careful() }); }, x => self.postMessage({ id: e.data.id, error: String(x) })); return; } // may take long, so it must not hold up the line
  line = line.then(async () => { try { self.postMessage({ id: e.data.id, value: await answer(e.data) }); } catch (x) { self.postMessage({ id: e.data.id, error: String(x) }); } }); };
