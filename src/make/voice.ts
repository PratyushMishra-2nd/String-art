// Hands-free: says each nail digit by digit, listens to a headset's buttons, and, if asked, to a few spoken words. Keeps the screen awake.
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
/** 143 is "one, four, three", so that 15 and 50 can't be mixed up. */
export const digits = (n: number) => [...`${n}`].map(d => WORDS[+d]).join(", ");
export type Word = "next" | "back" | "again" | "stop" | "go";
/** The command in what was heard, or null. The last one said wins. */
export function command(heard: string): Word | null {
  const map: Record<string, Word> = { next: "next", done: "next", ok: "next", okay: "next", back: "back", again: "again", repeat: "again", stop: "stop", pause: "stop", wait: "stop", go: "go", start: "go", carry: "go" }; let out: Word | null = null;
  for (const w of heard.toLowerCase().split(/[^a-z]+/)) if (Object.hasOwn(map, w)) out = map[w]!; return out;
}
type Heard = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>; resultIndex: number };
type Ear = { continuous: boolean; interimResults: boolean; lang: string; start(): void; abort(): void; onresult: ((e: Heard) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
const EarKind = () => (globalThis as unknown as Record<string, (new () => Ear) | undefined>).SpeechRecognition ?? (globalThis as unknown as Record<string, (new () => Ear) | undefined>).webkitSpeechRecognition;

export class Voice {
  readonly speaks = "speechSynthesis" in globalThis; readonly hears = !!EarKind(); listening = false; private ear: Ear | null = null; private hum: HTMLAudioElement | null = null; private voice: SpeechSynthesisVoice | null = null;
  constructor(private act: (w: Word | "press") => void) {}
  say(text: string) {
    if (!this.speaks) return; const s = speechSynthesis; s.cancel(); const u = new SpeechSynthesisUtterance(text); this.voice ??= s.getVoices().find(v => v.lang === "en-IN") ?? s.getVoices().find(v => v.lang.startsWith("en")) ?? null; if (this.voice) u.voice = this.voice; u.lang = this.voice?.lang ?? "en"; u.rate = .95; s.speak(u);
  }
  hush() { if (this.speaks) speechSynthesis.cancel(); }
  /** A headset's buttons only reach a page that is playing something, so it plays silence. */
  headset(title: string) {
    if (!("mediaSession" in navigator) || this.hum) return; const n = 8000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), w = (o: number, t: string) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true);
    this.hum = new Audio(URL.createObjectURL(new Blob([b], { type: "audio/wav" }))); this.hum.loop = true; void this.hum.play().catch(() => {}); const m = navigator.mediaSession; m.metadata = new MediaMetadata({ title });
    const on = (a: MediaSessionAction, w: Word | "press") => { try { m.setActionHandler(a, () => { this.act(w); void this.hum?.play().catch(() => {}); m.playbackState = "playing"; }); } catch { /* not offered here */ } }; on("nexttrack", "next"); on("previoustrack", "back"); on("play", "press"); on("pause", "press");
  }
  listen(on: boolean, told: (why: string) => void) {
    this.listening = false; this.ear?.abort(); this.ear = null; const Kind = EarKind(); if (!on || !Kind) return; const e = this.ear = new Kind(); this.listening = true; e.continuous = true; e.interimResults = false; e.lang = "en-IN";
    e.onresult = r => { for (let i = r.resultIndex; i < r.results.length; i++) { const w = r.results[i]!.isFinal ? command(r.results[i]![0]!.transcript) : null; if (w) this.act(w); } };
    e.onerror = x => { if (x.error === "not-allowed" || x.error === "service-not-allowed") { this.listening = false; told("The microphone is blocked for this page, so spoken words are off."); } else if (x.error === "network") { this.listening = false; told("Spoken words need the internet in this browser. They are off for now."); } }; e.onend = () => { if (this.listening && this.ear === e) setTimeout(() => { if (this.listening && this.ear === e) try { e.start(); } catch { /* already running */ } }, 300); };
    try { e.start(); } catch { this.listening = false; }
  }
  close() { this.hush(); this.listen(false, () => {}); this.hum?.pause(); this.hum = null; if ("mediaSession" in navigator) for (const a of ["nexttrack", "previoustrack", "play", "pause"] as const) try { navigator.mediaSession.setActionHandler(a, null); } catch { /* was never set */ } }
}
export class Awake {
  private lock: { release(): Promise<void>; released: boolean } | null = null; private on = false; readonly works = "wakeLock" in navigator;
  constructor() { document.addEventListener("visibilitychange", this.again); }
  private again = () => { if (this.on && document.visibilityState === "visible") void this.take(); };
  private async take() { if (!this.works || this.lock && !this.lock.released) return; try { this.lock = await navigator.wakeLock.request("screen"); if (!this.on) void this.lock.release(); } catch { this.lock = null; } }
  hold(on: boolean) { this.on = on; if (on) void this.take(); else { void this.lock?.release(); this.lock = null; } }
  close() { this.hold(false); document.removeEventListener("visibilitychange", this.again); }
}
