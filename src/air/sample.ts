// The three sample people as the planner needs them, so that they can be wound again in another shape. Everything about one person lies side by side in one picture.
import type { Head } from "../photo/shape.ts";
import type { Found } from "./people.ts";
import heads from "./sample.json";
import sheet from "./sample.png";
const S = 256;
export async function sample(): Promise<Found[]> {
  const r = await fetch(new URL(sheet, import.meta.url)); if (!r.ok) throw new Error("The sample faces did not load. Try again."); const image = await createImageBitmap(await r.blob(), { colorSpaceConversion: "none" }), c = document.createElement("canvas"); c.width = image.width; c.height = image.height; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(image, 0, 0); image.close();
  return heads.map((head, row) => { const [grey, care, hair, extra, person] = Array.from({ length: 5 }, (_, k) => { const d = g.getImageData(k * S, row * S, S, S).data, o = new Uint8Array(S * S); for (let i = 0; i < o.length; i++) o[i] = d[i * 4]!; return o; }) as [Uint8Array, Uint8Array, Uint8Array, Uint8Array, Uint8Array], face = document.createElement("canvas"); face.width = face.height = 132; face.getContext("2d")!.drawImage(c, 0, row * S, S, S, 0, 0, 132, 132); return { person: { grey, care, head: { ...head, hair, extra, person } as Head }, face }; });
}
