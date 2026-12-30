// The floor: a grid of dots, and one line that leaves the board, loops round each button and ends loose under your finger.
type P = [number, number];
const GAP = 34;

export class Floor {
  private g: CanvasRenderingContext2D; private w = 0; private h = 0; private rope: { x: number; y: number; px: number; py: number }[] = []; private path: P[] = []; private want: P | null = null; private grow = 1; private hang = 81; /** The loose end may not swing past these, so it never crosses a word. */ private from = 0; private to = 1e9;
  constructor(private canvas: HTMLCanvasElement, private board: HTMLElement, private stops: HTMLElement[], private words: HTMLElement[], private still: boolean) { this.g = canvas.getContext("2d")!; this.layout(); }
  private box(e: HTMLElement) { const a = this.canvas.getBoundingClientRect(), b = e.getBoundingClientRect(); return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }; }
  layout() {
    const r = this.canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); this.w = r.width; this.h = r.height; this.canvas.width = r.width * d; this.canvas.height = r.height * d; this.g.setTransform(d, 0, 0, d, 0, 0);
    this.route(); const [x, y] = this.path.at(-1)!; const gap = this.hang / 15; this.rope = Array.from({ length: 16 }, (_, i) => ({ x, y: y + i * gap, px: x, py: y + i * gap })); if (this.still) for (let i = 0; i < 240; i++) this.swing();
  }
  /** One unbroken curve. It keeps clear of the words, and goes all the way round each button, crossing itself as a kolam line does. */
  private route() {
    const b = this.box(this.board), R = b.w / 2, cx = b.x + R, cy = b.y + R, wide = cy > this.h * .4 && this.w > this.h, out: P[] = [], H = Math.PI / 2;
    const one = this.stops[0] && this.box(this.stops[0]), crowded = !!one && this.words.some(e => { const q = this.box(e); return q.y > one.y + one.h && q.x + q.w > one.x + one.w + 24; }); // words to the right, below the button: come in from higher up
    const angle = !wide ? Math.PI * .3 : crowded ? Math.PI - Math.asin(Math.max(-.5, Math.min(.5, (one!.y + one!.h - 46 - cy) / R))) : Math.PI * .83; let at: P = [cx + R * .956 * Math.cos(angle), cy + R * .956 * Math.sin(angle)], heading: P = [Math.cos(angle), Math.sin(angle)]; out.push(at);
    /** Runs smoothly to `to`, arriving in direction `dir`. */
    const go = (to: P, dir: P, reach = Math.hypot(to[0] - at[0], to[1] - at[1]) * .42) => {
      const p: P = [at[0] + heading[0] * reach, at[1] + heading[1] * reach], q: P = [to[0] - dir[0] * reach, to[1] - dir[1] * reach];
      for (let i = 1; i <= 40; i++) { const t = i / 40, u = 1 - t, f = (k: 0 | 1) => u * u * u * at[k] + 3 * u * u * t * p[k] + 3 * u * t * t * q[k] + t * t * t * to[k]; out.push([f(0), f(1)]); } at = to; heading = dir; };
    if (!wide) { // down a lane of its own beside the words, and only then across to the first button
      const all = this.words.map(e => this.box(e)), h = all[0]!, x = Math.min(this.w - 13, Math.max(...all.map(q => q.x + q.w)) + 22), top = this.stops[0] ? this.box(this.stops[0]).y : h.y + h.h, low = Math.max(...all.filter(q => q.y + q.h <= top + 1).map(q => q.y + q.h)) - 8;
      go([x, h.y + h.h / 2], [0, 1]); const from = at[1]; if (low > from) for (let i = 1; i <= 20; i++) out.push(at = [x, from + (low - from) * i / 20]); }
    if (wide && !this.stops.length) go([at[0] + heading[0] * 40, at[1] + 50], [0, 1], 24); // nothing to go round yet: it only hangs from the board
    this.stops.forEach((el, n) => {
      const s = this.box(el), x0 = s.x - 5, x1 = s.x + s.w + 5, y0 = s.y - 5, y1 = s.y + s.h + 5, r = (y1 - y0) / 2, left = n % 2 === 0, way = left ? -1 : 1;
      const side = (x: number, a: number, z: number) => { for (let i = 1; i <= 24; i++) { const t = a + (z - a) * i / 24; out.push([x + r * Math.cos(t), (y0 + y1) / 2 + r * Math.sin(t)]); } };
      go([left ? x1 - r : x0 + r, y1], [way, 0], n ? r * 2.3 : undefined);
      if (left) { side(x0 + r, H, 3 * H); side(x1 - r, -H, H); } else { side(x1 - r, H, -H); side(x0 + r, 3 * H, H); }
      at = [left ? x0 + r : x1 - r, y1]; out.push(at);
    });
    // the loose end carries on the way it was going, out past the words, and hangs where nothing is written
    const below = this.words.map(e => this.box(e)).filter(q => q.y + q.h > at[1]), right = this.stops.length % 2 === 0, x = !this.stops.length ? at[0] : right ? Math.min(this.w - 13, Math.max(at[0] + 62, ...below.map(q => q.x + q.w + 16))) : Math.max(13, Math.min(at[0] - 62, ...below.map(q => q.x - 16)));
    this.from = right && below.length ? Math.min(x, Math.max(...below.map(q => q.x + q.w)) + 7) : 6; this.to = !right && below.length ? Math.max(x, Math.min(...below.map(q => q.x)) - 7) : this.w - 6;
    const under = below.filter(q => x > q.x - 9 && x < q.x + q.w + 9).map(q => q.y), room = Math.min(this.h - 8, ...under.map(y => y - 8)) - at[1], drop = Math.max(6, Math.min(34, room * .5)); if (this.stops.length) go([x, at[1] + drop], [0, 1], drop); this.hang = Math.max(8, Math.min(81, room - drop)); this.path = out;
  }
  /** A new screen: the line lets go of the old buttons and is pulled round the new ones. */
  lead(stops: HTMLElement[], words: HTMLElement[]) { this.stops = stops; this.words = words; this.layout(); if (this.still) return this.draw(); this.pulled = performance.now(); this.grow = 0; }
  private pulled = 0;
  point(p: P | null) { this.want = p; }
  /** How much of the line has been drawn, 0 to 1. */
  set drawn(v: number) { this.grow = v; }
  private swing() {
    const N = this.rope, [ax, ay] = this.path.at(-1)!, LEN = this.hang / 15, wind = Math.sin(performance.now() / 1700) * .035;
    for (const p of N) { const x = p.x, y = p.y; p.x += (p.x - p.px) * .94 + wind; p.y += (p.y - p.py) * .94 + .16; p.px = x; p.py = y; if (p !== N[0]) p.x = Math.max(this.from, Math.min(this.to, p.x)); }
    if (this.want) { const e = N.at(-1)!, dx = this.want[0] - e.x, dy = this.want[1] - e.y, near = Math.max(0, 1 - Math.hypot(this.want[0] - ax, this.want[1] - ay) / 190); e.x += dx * .09 * near; e.y += dy * .09 * near; }
    for (let k = 0; k < 10; k++) { N[0]!.x = ax; N[0]!.y = ay; for (let i = 1; i < N.length; i++) { const a = N[i - 1]!, b = N[i]!, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = (d - LEN) / d / 2; if (i > 1) { a.x += dx * m; a.y += dy * m; } b.x -= dx * m * (i > 1 ? 1 : 2); b.y -= dy * m * (i > 1 ? 1 : 2); } }
  }
  draw() {
    const g = this.g; if (this.pulled) { const t = Math.min(1, (performance.now() - this.pulled) / 750); this.grow = 1 - (1 - t) ** 4; if (t === 1) this.pulled = 0; } if (!this.still) this.swing(); g.clearRect(0, 0, this.w, this.h);
    const b = this.box(this.board), R = b.w / 2 + 16, cx = b.x + b.w / 2, cy = b.y + b.w / 2, keep = [...this.words, ...this.stops].map(e => this.box(e));
    g.fillStyle = "rgb(255 248 240 / .34)"; const ox = (this.w % GAP) / 2, oy = (this.h % GAP) / 2;
    for (let j = 0, y = oy; y < this.h; y += GAP, j++) for (let x = ox + (j % 2 ? GAP / 2 : 0); x < this.w; x += GAP) { if (Math.hypot(x - cx, y - cy) < R || keep.some(k => x > k.x - 12 && x < k.x + k.w + 12 && y > k.y - 10 && y < k.y + k.h + 10)) continue; g.beginPath(); g.arc(x, y, 1.7, 0, 7); g.fill(); }
    const P = this.path, n = Math.max(2, Math.floor(P.length * this.grow)); g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#fff8f0"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(...P[0]!); for (let i = 1; i < n; i++) g.lineTo(...P[i]!);
    if (this.grow >= 1) { const N = this.rope; for (let i = 1; i < N.length - 1; i++) g.quadraticCurveTo(N[i]!.x, N[i]!.y, (N[i]!.x + N[i + 1]!.x) / 2, (N[i]!.y + N[i + 1]!.y) / 2); } g.stroke();
  }
}
