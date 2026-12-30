// Before the first line: three ways to make sure a nine-hour build can't vanish.
import type { Make } from "../app.ts";
import { fileName, give, h } from "../dom.ts";
import { loop, p } from "../shell.ts";
import { toFile } from "../store.ts";
import { printSteps } from "./paper.ts";

type Install = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
let install: Install | null = null; addEventListener("beforeinstallprompt", e => { e.preventDefault(); install = e as Install; });
export const file = (m: Make) => give(`${fileName(m.s.name)}-line-${m.s.done}.thread`, toFile(m.s), "application/json");
const isApp = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true, apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;

/** The three ways, as rows. Also used from the help screen. */
export function ways(m: Make): HTMLElement {
  const row = (title: string, words: (string | Node)[], act?: [string, () => void]) => { const li = h("li", {}, h("h2", {}, title), ...words.map(w => typeof w === "string" ? p(w) : w)); if (act) { const b = h("button.m-small", { type: "button", onclick: () => { act[1](); b.classList.add("did"); b.textContent = `${act[0]} again`; m.shell.settle(); } }, act[0]); li.append(b); } return li; };
  return h("ul.m-ways", {},
    row("Print the step sheet", ["Every line in blocks of 50 with boxes to tick, so you can wind without a phone. Its last page has square codes that bring this build back on any phone."], ["Save the step sheet", () => printSteps(m)]),
    row("Keep a file", ["It holds everything, with the small grey copy of the photo used for planning. Keep it in your files or send it to yourself."], ["Save the file", () => file(m)]),
    isApp() ? row("On your home screen", ["Already done. Your phone won't clear it."]) : apple()
      ? row("Add it to your home screen", ["Safari clears a site you haven't opened for 7 days of use. Apps on the home screen are left alone, but they start empty, so do it in this order:", h("ol.m-steps", {}, h("li", {}, "Save the file, above."), h("li", {}, "Tap Share, then Add to Home Screen."), h("li", {}, "Open the new icon, choose “I have a saved build”, and pick the file."))])
      : row("Add it to your home screen", [install ? "It opens like an app, works without the internet, and your browser won't clear it." : "In your browser's menu, choose Install or Add to Home screen. It then opens like an app, works without the internet, and your browser is less likely to clear it."], install ? ["Add it", () => { void install?.prompt(); }] : undefined));
}
export function safe(m: Make) {
  const start = loop(m.s.done ? "Carry on winding" : "Start winding", () => m.go("wind"));
  m.show({ name: "safe", title: "Never lose your place", go: [start], body: [p("Every line is saved on this device as you wind it. Phones get lost, though, and browsers clean up. Do at least one of these.", "m-lead"), !m.saves && p("This browser isn't letting the app save anything, perhaps because it is a private window. Print the sheet or keep a file, or open the app in a normal window.", "m-warn"), ways(m), h("div.m-go", {}, start)] });
}
