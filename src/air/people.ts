// Your photos to people the planner can wind. Everything happens on this device.
import { cropOf, frame as portraitOf, headOf, readPhoto, release, warm } from "../photo/index.ts";
import type { Person } from "./ask.ts";
/** Someone found in your photos, with a small square of their face for the screen. */
export type Found = { person: Person; face: HTMLCanvasElement; /** What it says, when it is a word. */ text?: string };
const MOST = 8; // faces to look at; the ball takes fewer
/** Waits for the careful cut-out, which knows hair and glasses, but not for ever. */
const ready = () => Promise.race([warm(), new Promise<boolean>(ok => setTimeout(() => ok(false), 15000))]).catch(() => false);
/** Every face, photo by photo, one from each when there are several photos. `seen` gets each one as it is found. `missed` counts photos with no face, `more` is true when some were left out. */
export async function find(files: File[], seen: (all: Found[]) => void = () => {}): Promise<{ found: Found[]; missed: number; more: boolean }> {
  const found: Found[] = [], several = files.length > 1; let missed = 0, more = false;
  try {
    await ready();
    for (const f of files) {
      if (found.length >= MOST) { more = true; break; } let image: ImageBitmap; try { image = await createImageBitmap(f, { imageOrientation: "from-image" }); } catch { throw new Error(several ? "One of those could not be opened. Try a JPG or PNG." : "That could not be opened. Try a JPG or PNG."); }
      const { faces } = await readPhoto(image); if (!faces.length) missed++; if (!several && faces.length > MOST) more = true;
      for (const q of faces.slice(0, several ? 1 : MOST)) { const p = await portraitOf(image, q, null), c = cropOf(p)!, face = document.createElement("canvas"); face.width = face.height = 132; const g = face.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(image, c.x, c.y, c.size, c.size, 0, 0, 132, 132); found.push({ person: { grey: p.grey, care: p.care, head: headOf(p) }, face }); seen(found); }
      image.close();
    }
  } finally { release(); }
  if (!found.length) throw new Error(several ? "I can't find a face in those photos. Try ones where they look at the camera." : "I can't find a face in that photo. Try one where they look at the camera."); return { found, missed, more };
}
