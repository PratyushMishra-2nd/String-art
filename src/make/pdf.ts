// Just enough PDF to print at true size: lines, circles, text in the reader's own Helvetica, and black and white pictures.
// Everything is in millimetres from the top left corner of the paper.
const MM = 72 / 25.4;
const WIDE = [[278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584],
  [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584]];
export const PAPER = { A4: [210, 297], Letter: [215.9, 279.4] } as const;
/** True when the text can be printed with the reader's own letters; other scripts are printed as a picture. */
export const plain = (s: string) => /^[\x20-\x7e]*$/.test(s);
export type Art = { w: number; h: number; dark: (x: number, y: number) => boolean };
type Ink = { size?: number; bold?: boolean; grey?: number; align?: "left" | "centre" | "right"; turn?: number };
const f = (n: number) => +n.toFixed(4) + "";

export class Pdf {
  private pages: { w: number; h: number; ops: string[] }[] = [];
  private get p() { return this.pages.at(-1)!; }
  get count() { return this.pages.length; }
  page(w: number, h: number) { this.pages.push({ w, h, ops: [] }); return this; }
  private X = (x: number) => f(x * MM); private Y = (y: number) => f((this.p.h - y) * MM);
  static width(s: string, size: number, bold = false) { let t = 0; for (const c of s) t += WIDE[+bold]![c.charCodeAt(0) - 32] ?? 556; return t / 1000 * size / MM; }
  /** `size` is in points. `turn` is clockwise, in radians, around the point given. The point sits on the baseline. */
  text(x: number, y: number, s: string, { size = 10, bold = false, grey = 0, align = "left", turn = 0 }: Ink = {}) {
    const back = align === "left" ? 0 : Pdf.width(s, size, bold) * (align === "right" ? 1 : .5), c = Math.cos(turn), n = Math.sin(turn);
    this.p.ops.push(`BT /F${bold ? 2 : 1} ${f(size)} Tf ${f(grey)} g ${f(c)} ${f(-n)} ${f(n)} ${f(c)} ${this.X(x - back * c)} ${this.Y(y - back * n)} Tm (${s.replace(/[^\x20-\x7e]/g, "?").replace(/[\\()]/g, "\\$&")}) Tj ET`); return this;
  }
  /** Text broken to a width. Returns the y of the line after it. */
  words(x: number, y: number, wide: number, s: string, ink: Ink = {}) {
    const size = ink.size ?? 10, step = size * .49; let row = ""; for (const w of s.split(" ")) { if (row && Pdf.width(`${row} ${w}`, size, ink.bold) > wide) { this.text(x, y, row, ink); y += step; row = w; } else row = row ? `${row} ${w}` : w; }
    this.text(x, y, row, ink); return y + step;
  }
  line(x0: number, y0: number, x1: number, y1: number, { thick = .2, grey = 0, dash = 0 } = {}) { this.p.ops.push(`${f(grey)} G ${f(thick * MM)} w [${dash ? f(dash * MM) : ""}] 0 d ${this.X(x0)} ${this.Y(y0)} m ${this.X(x1)} ${this.Y(y1)} l S`); return this; }
  box(x: number, y: number, w: number, h: number, { thick = .3, grey = 0 } = {}) { this.p.ops.push(`${f(grey)} G ${f(thick * MM)} w [] 0 d ${this.X(x)} ${this.Y(y + h)} ${f(w * MM)} ${f(h * MM)} re S`); return this; }
  fill(x: number, y: number, w: number, h: number, grey: number) { this.p.ops.push(`${f(grey)} g ${this.X(x)} ${this.Y(y + h)} ${f(w * MM)} ${f(h * MM)} re f`); return this; }
  circle(cx: number, cy: number, r: number, { thick = .2, grey = 0, dash = 0, solid = false } = {}) {
    const n = 16, k = 4 / 3 * Math.tan(Math.PI / n / 2), P = (a: number, t = 0) => `${this.X(cx + r * (Math.cos(a) - t * Math.sin(a)))} ${this.Y(cy + r * (Math.sin(a) + t * Math.cos(a)))}`; let s = `${P(0)} m`;
    for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n; s += ` ${P(a, k)} ${P(b, -k)} ${P(b)} c`; }
    this.p.ops.push(solid ? `${f(grey)} g ${s} f` : `${f(grey)} G ${f(thick * MM)} w [${dash ? f(dash * MM) : ""}] 0 d ${s} S`); return this;
  }
  shape(points: [number, number][], grey = 0) { this.p.ops.push(`${f(grey)} g ${points.map(([x, y], i) => `${this.X(x)} ${this.Y(y)} ${i ? "l" : "m"}`).join(" ")} h f`); return this; }
  clip(x: number, y: number, w: number, h: number, draw: () => void) { this.p.ops.push(`q ${this.X(x)} ${this.Y(y + h)} ${f(w * MM)} ${f(h * MM)} re W n`); draw(); this.p.ops.push("Q"); return this; }
  art(x: number, y: number, w: number, h: number, a: Art) {
    let hex = ""; for (let j = 0; j < a.h; j++) for (let i = 0; i < a.w; i += 8) { let b = 0; for (let k = 0; k < 8; k++) b = b << 1 | +!(i + k < a.w && a.dark(i + k, j)); hex += b.toString(16).padStart(2, "0"); }
    this.p.ops.push(`q ${f(w * MM)} 0 0 ${f(h * MM)} ${this.X(x)} ${this.Y(y + h)} cm BI /W ${a.w} /H ${a.h} /BPC 1 /CS /G /F /AHx ID ${hex}> EI Q`); return this;
  }
  bytes(title: string): Uint8Array<ArrayBuffer> {
    const out: string[] = ["%PDF-1.4\n"], at: number[] = []; let len = out[0]!.length; const n = this.pages.length, add = (body: string) => { at.push(len); const s = `${at.length} 0 obj\n${body}\nendobj\n`; out.push(s); len += s.length; };
    add("<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>"); add(`<</Type/Pages/Count ${n}/Kids[${this.pages.map((_, i) => `${6 + i * 2} 0 R`).join(" ")}]>>`);
    add("<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>"); add("<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>"); add(`<</Title(${title.replace(/[^\x20-\x7e]/g, "").replace(/[\\()]/g, "")})>>`);
    this.pages.forEach((p, i) => { const s = p.ops.join("\n"); add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${f(p.w * MM)} ${f(p.h * MM)}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${7 + i * 2} 0 R>>`); add(`<</Length ${s.length}>>\nstream\n${s}\nendstream`); });
    out.push(`xref\n0 ${at.length + 1}\n0000000000 65535 f \n${at.map(a => `${`${a}`.padStart(10, "0")} 00000 n \n`).join("")}trailer\n<</Size ${at.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${len}\n%%EOF\n`);
    return Uint8Array.from(out.join(""), c => c.charCodeAt(0));
  }
}
