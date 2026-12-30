// The floor and its one line: it leaves the board at a nail, goes round what to press next, and ends loose under your finger or on the spool.
type P = [number, number]; type Box = { x: number; y: number; w: number; h: number };
const GAP = 34, FLOUR = "#fff8f0", H = Math.PI / 2;
export type Route = { stops: HTMLElement[]; nail?: P; spool?: { at: HTMLElement; full: number; tint: string } };

export class Line {
  private g: CanvasRenderingContext2D; private w = 0; private h = 0; private path: P[] = []; private rope: { x: number; y: number; px: number; py: number }[] = []; private route: Route = { stops: [] }; private keep: Box[] = []; private grow = 1; private raf = 0; private want: P | null = null; private busy = 0; private pulled = 0;
  constructor(private canvas: HTMLCanvasElement, private home: HTMLElement, private board: HTMLElement, private words: () => Iterable<Element>, private still: boolean) { this.g = canvas.getContext("2d")!; if (!still) home.addEventListener("pointermove", this.point); }
  private point = (e: PointerEvent) => { if (e.pointerType !== "mouse" || !this.rope.length) return; const r = this.canvas.getBoundingClientRect(); this.want = [e.clientX - r.left, e.clientY - r.top]; this.wake(); };
  close() { cancelAnimationFrame(this.raf); this.home.removeEventListener("pointermove", this.point); }
  private box(e: Element): Box { const a = this.canvas.getBoundingClientRect(), b = e.getBoundingClientRect(); return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }; }
  /** Draws the line for a screen. `pull` draws it in from the board, for a change of screen. */
  set(route: Route, pull = false) { this.route = route; this.layout(); this.grow = 1; if (pull && !this.still) { this.grow = 0; this.pulled = performance.now(); this.wake(700); } this.draw(); }
  layout() {
    this.canvas.style.height = "0"; const w = this.home.clientWidth, hh = this.home.scrollHeight, d = Math.min(2, devicePixelRatio || 1); this.canvas.style.height = `${hh}px`;
    if (w !== this.w || hh !== this.h || this.canvas.width !== Math.round(w * d)) { this.w = w; this.h = hh; this.canvas.width = Math.round(w * d); this.canvas.height = Math.round(hh * d); this.g.setTransform(d, 0, 0, d, 0, 0); }
    this.keep = [...this.words()].map(e => this.box(e)).filter(b => b.w && b.h); this.path = this.plan();
    if (this.route.spool || !this.path.length || !this.free) this.rope = []; else { const [x, y] = this.path.at(-1)!; this.rope = Array.from({ length: 13 }, (_, i) => ({ x: x - i * .5, y: y + i * 5, px: x - i * .5, py: y + i * 5 })); for (let i = 0; i < 40; i++) this.swing(); }
  }
  /** Nothing to read below the last stop, so the end can hang loose there. */
  private get free() { const s = this.route.stops.at(-1); if (!s) return false; const b = this.box(s), foot = b.y + b.h; return !this.keep.some(k => k.y > foot - 4 && k.y < foot + 90 && k.x < b.x + b.w); }
  /** One unbroken curve. It keeps to the clear side of the words and goes all the way round each stop, crossing itself as a kolam line does. */
  private plan(): P[] {
    const { stops, nail, spool } = this.route, b = this.box(this.board), R = b.w / 2, cx = b.x + R, cy = b.y + R; if (!stops.length || !b.w) return []; const first = this.box(stops[0]!), wide = first.x + first.w < b.x + 20, out: P[] = [];
    let angle = wide ? Math.max(Math.PI * .72, Math.min(Math.PI * 1.1, Math.PI - Math.asin(Math.max(-1, Math.min(1, (first.y + first.h - cy) / R * .8))))) : Math.PI * .27; let at: P, heading: P;
    if (nail) { // from the nail to press for, along the rim, to where the line leaves
      const from = Math.atan2(nail[1] - .5, nail[0] - .5), rim = R + 6; let turn = (angle - from) % (2 * Math.PI); if (turn > Math.PI) turn -= 2 * Math.PI; if (turn < -Math.PI) turn += 2 * Math.PI; out.push([b.x + nail[0] * b.w, b.y + nail[1] * b.w]);
      const n = Math.max(2, Math.ceil(Math.abs(turn) * 24)); for (let i = 0; i <= n; i++) { const a = from + turn * i / n; out.push([cx + rim * Math.cos(a), cy + rim * Math.sin(a)]); } at = out.at(-1)!; const s = Math.sign(turn) || 1; heading = [-Math.sin(angle) * s, Math.cos(angle) * s]; if (wide ? heading[0] > 0 : heading[1] < 0) heading = [Math.cos(angle), Math.sin(angle)];
    } else { at = [cx + R * .956 * Math.cos(angle), cy + R * .956 * Math.sin(angle)]; heading = [Math.cos(angle), Math.sin(angle)]; out.push(at); }
    const go = (to: P, dir: P, reach = Math.hypot(to[0] - at[0], to[1] - at[1]) * .42, end = reach) => { const p: P = [at[0] + heading[0] * reach, at[1] + heading[1] * reach], q: P = [to[0] - dir[0] * end, to[1] - dir[1] * end]; for (let i = 1; i <= 36; i++) { const t = i / 36, u = 1 - t, f = (k: 0 | 1) => u * u * u * at[k] + 3 * u * u * t * p[k] + 3 * u * t * t * q[k] + t * t * t * to[k]; out.push([f(0), f(1)]); } at = to; heading = dir; };
    const side = wide ? Math.min(b.x - 14, this.box(stops[0]!.closest(".m-panel") ?? stops[0]!).x + this.box(stops[0]!.closest(".m-panel") ?? stops[0]!).w + 16) : this.w - (spool ? 7 : 13); if (!wide) { const low = spool ? first.y + first.h - 34 : first.y - 18; if (low - at[1] > 60) { go([side, Math.min(low, at[1] + 90)], [0, 1], 40); if (low > at[1]) go([side, low], [0, 1]); } }
    else if (spool) go([side - 8, first.y + first.h + 5], [-1, 0], undefined, 40); // under the buttons, not through their names
    else if (first.y - at[1] > 150) { go([side, at[1] + 110], [0, 1], 60); go([side, first.y - 8], [0, 1]); }
    stops.forEach((el, n) => {
      const s = this.box(el), x0 = s.x - 5, x1 = s.x + s.w + 5, y0 = s.y - 5, y1 = s.y + s.h + 5, r = (y1 - y0) / 2, left = n % 2 === 0 || !(stops[n - 1] && this.box(stops[n - 1]!).y + this.box(stops[n - 1]!).h > s.y - 90), way = left ? -1 : 1, arc = (x: number, a: number, z: number) => { for (let i = 1; i <= 24; i++) { const t = a + (z - a) * i / 24; out.push([x + r * Math.cos(t), (y0 + y1) / 2 + r * Math.sin(t)]); } };
      const below = stops[n + 1] && this.box(stops[n + 1]!).y - y1 > 90, close = !!n && this.box(stops[n - 1]!).y + this.box(stops[n - 1]!).h > y0 - 90;
      const near = Math.abs(at[0] - (left ? x1 - r : x0 + r)); go([left ? x1 - r : x0 + r, y1], [way, 0], close ? r * 2.2 : spool && !wide ? 30 : wide && !n && heading[1] < .5 ? undefined : Math.min(s.h + 24, near + 60), close ? r * 2.2 : wide && !n && heading[1] < .5 ? undefined : Math.max(20, near * .7));
      if (below) { // the next stop is far down the page: over the top, and back out to the clear side
        arc(x0 + r, H, 3 * H); at = [x1 - r, y0]; heading = [1, 0]; out.push(at); const y = this.box(stops[n + 1]!).y - 18; go([side, y1 + 44], [0, 1], Math.max(20, (side - at[0]) * .8), 44); go([side, y], [0, 1]); return; }
      if (left) { arc(x0 + r, H, 3 * H); arc(x1 - r, -H, H); } else { arc(x1 - r, H, -H); arc(x0 + r, 3 * H, H); } at = [left ? x0 + r : x1 - r, y1]; out.push(at);
    });
    if (spool) { const s = this.box(spool.at); go([s.x + s.w / 2, s.y + 5], [0, 1], Math.min(46, Math.abs(s.x - at[0]) + 20), Math.max(12, (s.y - at[1]) * .8)); } else { const s = this.box(stops.at(-1)!), left = at[0] < s.x + s.w / 2, clear = this.free; go([left ? clear ? Math.max(10, s.x - 12) : Math.max(wide ? s.x - 16 : 9, Math.min(9, s.x)) : Math.min(this.w - 14, s.x + s.w + 12), at[1] + 26], [0, 1], 26); }
    return out;
  }
  private wake(ms = 1800) { this.busy = performance.now() + ms; if (!this.raf && !this.still) this.raf = requestAnimationFrame(this.frame); }
  private frame = (now: number) => { this.raf = 0; if (this.grow < 1) { const k = Math.min(1, Math.max(0, (now - this.pulled) / 650)); this.grow = 1 - (1 - k) ** 3; } this.swing(); this.draw(); if (now < this.busy || this.grow < 1) this.raf = requestAnimationFrame(this.frame); };
  private swing() {
    const N = this.rope; if (!N.length) return; const [ax, ay] = this.path.at(-1)!, LEN = 5.2; for (const p of N) { const x = p.x, y = p.y; p.x += (p.x - p.px) * .93; p.y += (p.y - p.py) * .93 + .16; p.px = x; p.py = y; }
    if (this.want && this.want[1] > ay - 14) { const e = N.at(-1)!, near = Math.max(0, 1 - Math.hypot(this.want[0] - ax, this.want[1] - ay) / 150), over = (x: number, y: number) => this.keep.some(k => x > k.x - 6 && x < k.x + k.w + 6 && y > k.y - 4 && y < k.y + k.h + 4), x = e.x + (this.want[0] - e.x) * .08 * near, y = e.y + (this.want[1] - e.y) * .08 * near; if (!over(x, y)) { e.x = x; e.y = y; } }
    for (let k = 0; k < 8; k++) { N[0]!.x = ax; N[0]!.y = ay; for (let i = 1; i < N.length; i++) { const a = N[i - 1]!, b = N[i]!, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = (d - LEN) / d / 2; if (i > 1) { a.x += dx * m; a.y += dy * m; } b.x -= dx * m * (i > 1 ? 1 : 2); b.y -= dy * m * (i > 1 ? 1 : 2); } }
  }
  draw() {
    const g = this.g, b = this.box(this.board), R = b.w / 2 + 16, cx = b.x + b.w / 2, cy = b.y + b.w / 2; g.clearRect(0, 0, this.w, this.h); g.fillStyle = "rgb(255 248 240 / .3)";
    const ox = this.w % GAP / 2, oy = GAP / 2; for (let j = 0, y = oy; y < this.h; y += GAP, j++) for (let x = ox + (j % 2 ? GAP / 2 : 0); x < this.w; x += GAP) { if (Math.hypot(x - cx, y - cy) < R || this.keep.some(k => x > k.x - 9 && x < k.x + k.w + 9 && y > k.y - 6 && y < k.y + k.h + 6)) continue; g.beginPath(); g.arc(x, y, 1.7, 0, 7); g.fill(); }
    if (this.route.spool) this.spool(this.route.spool); const P = this.path; if (P.length < 2) return; const n = Math.max(2, Math.floor(P.length * this.grow)); g.lineCap = g.lineJoin = "round"; g.strokeStyle = FLOUR; g.lineWidth = 3; g.beginPath(); g.moveTo(...P[0]!); for (let i = 1; i < n; i++) g.lineTo(...P[i]!);
    if (this.grow >= 1) { const N = this.rope; for (let i = 1; i < N.length - 1; i++) g.quadraticCurveTo(N[i]!.x, N[i]!.y, (N[i]!.x + N[i + 1]!.x) / 2, (N[i]!.y + N[i + 1]!.y) / 2); } g.stroke();
  }
  /** What is still to wind, as thread on a spool. */
  private spool({ at, full, tint }: NonNullable<Route["spool"]>) {
    const g = this.g, s = this.box(at), core = s.w * .3, wide = core + (s.w - core - 8) * Math.sqrt(Math.max(0, full)), x = s.x + s.w / 2, top = s.y + 6, tall = s.h - 12; g.fillStyle = "#5e170f"; g.fillRect(x - core / 2, top, core, tall); g.fillStyle = tint; if (full > 0) g.fillRect(x - wide / 2, top + 2, wide, tall - 4);
    g.strokeStyle = "rgb(60 14 8 / .38)"; g.lineWidth = 1; if (full > 0) for (let y = top + 4.5; y < top + tall - 3; y += 3) { g.beginPath(); g.moveTo(x - wide / 2, y + .8); g.lineTo(x + wide / 2, y - .8); g.stroke(); }
    g.fillStyle = FLOUR; for (const y of [s.y, s.y + s.h - 6]) { g.beginPath(); g.roundRect(s.x, y, s.w, 6, 3); g.fill(); }
  }
}
