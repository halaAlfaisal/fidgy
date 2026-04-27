// Web Audio synth — no SFX files needed. Each sound is a short oscillator
// envelope. Sparkle is an ascending arpeggio, chime a triad, pop a blip.

type SfxName = "click" | "pop" | "chime" | "sparkle";

let ctx: AudioContext | null = null;
function ensureCtx() {
  if (!ctx) {
    const C = (window.AudioContext || (window as any).webkitAudioContext);
    ctx = new C();
  }
  return ctx;
}

// WKWebView (Tauri's macOS webview) is strict: AudioContext stays suspended
// until both (a) a user gesture occurs AND (b) we play a silent buffer to
// fully unlock the audio pipeline. Without the silent-buffer trick,
// resume() alone doesn't make Web Audio audible in production builds.
let unlocked = false;
function unlock() {
  if (unlocked) return;
  try {
    const c = ensureCtx();
    if (c.state === "suspended") void c.resume();
    // play a 1-sample silent buffer — the canonical WKWebView/iOS unlock
    const buf = c.createBuffer(1, 1, 22050);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    src.start(0);
    unlocked = true;
  } catch { /* no audio support */ }
}
if (typeof window !== "undefined") {
  const events: (keyof WindowEventMap)[] = ["click", "keydown", "pointerdown", "touchstart", "mousemove"];
  const onAny = () => {
    unlock();
    if (unlocked) {
      for (const ev of events) window.removeEventListener(ev, onAny, true);
    }
  };
  for (const ev of events) {
    window.addEventListener(ev, onAny, { passive: true, capture: true });
  }
}

function tone(freq: number, dur: number, vol: number, when = 0, type: OscillatorType = "sine") {
  const c = ensureCtx();
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function play(name: SfxName, volume = 1) {
  try {
    const c = ensureCtx();
    if (c.state === "suspended") void c.resume();
  } catch {
    return;
  }
  const v = Math.max(0, Math.min(1, volume));
  switch (name) {
    case "click":
      tone(720, 0.05, 0.18 * v, 0, "triangle");
      break;
    case "pop":
      tone(440, 0.08, 0.22 * v);
      tone(880, 0.06, 0.16 * v, 0.02);
      break;
    case "chime":
      // C major triad, gently
      tone(523.25, 0.6, 0.20 * v);
      tone(659.25, 0.7, 0.16 * v, 0.04);
      tone(783.99, 0.8, 0.14 * v, 0.08);
      break;
    case "sparkle":
      // ascending bell arpeggio
      [880, 1108, 1318, 1760, 2093, 2637].forEach((f, i) => {
        tone(f, 0.18, 0.16 * v, i * 0.06, "sine");
      });
      break;
  }
}
