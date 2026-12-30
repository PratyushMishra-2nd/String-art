// What to tell someone about their photo, in plain words. Limits were set by eye on the test photos: see council/1-prep.md.
import type { Measure } from "./shape.ts";
export const say = {
  none: "I can't find a person's face. For a pet, move the ring close around its face.",
  two: "There are two people here. Two faces don't fit well in one ring, so make one portrait of each.",
  many: "There are several people here. Tap the face you want.",
  small: "The face is very small in this photo. A closer photo will look more like them.",
  turned: "The face is turned to the side. A photo looking at the camera works better.",
  cut: "Part of the head is outside the photo.",
  behind: "The light is behind them, so the face is dark. Turn to face the light.",
  dark: "The face is very dark in this photo. Try one with more light on it.",
  shadow: "The eyes are in shadow. Try a photo facing a window.",
  hidden: "Dark glasses hide the eyes, and the eyes do most of the work. Try one without them.",
  side: "Strong light from one side hides half the face. Softer light works better.",
  burnt: "Part of the face is too bright and has lost its detail.",
  blurry: "The face is blurry. A sharper photo will look more like them.",
} as const;
export const limits = { behind: 3.2, dark: .5, eyes: .34, uneven: 1.2, burnt: .07, fine: .022 };
/** Worst problem first. */
export function judge(m: Measure): string[] {
  const o: string[] = []; if (m.behind > limits.behind) o.push(say.behind); else if (m.white < limits.dark) o.push(say.dark);
  if (m.eyes < .55 && m.glasses > .09) o.push(say.hidden); else if (m.eyes < limits.eyes) o.push(say.shadow);
  if (m.uneven > limits.uneven) o.push(say.side); if (m.burnt > limits.burnt) o.push(say.burnt); if (m.fine < limits.fine) o.push(say.blurry); return o;
}
/** Black thread on white suits every photo at least as well, with two exceptions in 47. White thread on black keeps up only with a closed mouth, no glasses and no strong beard or moustache; elsewhere it loses smiles. */
export const suits = (m: Measure): "light" | "both" => m.gap < .03 && m.glasses < .01 && m.beard > .85 && m.beard < 1.1 ? "both" : "light";
