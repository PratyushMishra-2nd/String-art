import { expect, test } from "bun:test";
import { unwrap, wrap, type Gift } from "../src/link.ts";
const path = (n: number, nails: number) => Array.from({ length: n }, (_, i) => (i * 97 + (i % 7) * 13) % nails);
const one: Gift = { nails: 240, path: path(3001, 240), ground: "dark", note: "For Amma ❤ from all of us" };
test("a portrait survives the link", () => expect(unwrap(wrap(one))).toEqual(one));
test("Two Faces survives the link", () => { const g: Gift = { nails: 300, path: path(501, 300), ground: "light", note: "", second: { path: path(401, 300), runs: [{ colour: "blue", lines: 250 }, { colour: "yellow", lines: 250 }, { colour: "blue", lines: 250 }, { colour: "yellow", lines: 150 }] } }; expect(unwrap(wrap(g))).toEqual(g); });
test("a link cut short or changed is refused, not drawn wrong", () => { const l = wrap(one); for (const s of [l.slice(0, 900), l.slice(0, -4).replace(/\.[^.]*$/, ""), "#for=1.2.3", "#other", l.replace("#for=1.240", "#for=1.100")]) expect(unwrap(s)).toBeNull(); });
