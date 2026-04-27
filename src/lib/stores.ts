import { writable, derived } from "svelte/store";

// One source of truth for the robot's name. Change here to rename everywhere.
export const BOT_NAME = "fidgy";

export type Mode = "breathe" | "athkar" | "move" | "stretch" | "face" | "eyes" | "tidy" | "ideas" | "invaders" | "dash";
export type ClaudeState = "idle" | "thinking" | "done";
export type View = "sleeping" | "picker" | "mode";

export const claudeState = writable<ClaudeState>("idle");
export const currentMode = writable<Mode | null>(null);
export const view = writable<View>("sleeping");

// Brief celebration override — modes call celebrate("happy") for stars or
// celebrate("love") for peach-pink hearts.
export type CelebrationType = "happy" | "love";
export const celebrating = writable(false);
export const celebrateType = writable<CelebrationType>("happy");
let celebrateTimer: ReturnType<typeof setTimeout> | undefined;
export function celebrate(type: CelebrationType = "happy", durationMs = 1800) {
  celebrateType.set(type);
  celebrating.set(true);
  if (celebrateTimer) clearTimeout(celebrateTimer);
  celebrateTimer = setTimeout(() => celebrating.set(false), durationMs);
}

export const expression = derived(
  [claudeState, view, currentMode, celebrating, celebrateType],
  ([$cs, $v, $m, $celeb, $celebType]) => {
    if ($celeb) return $celebType; // "happy" stars or "love" hearts
    if ($v === "mode" && $m === "breathe") return "zen";
    if ($cs === "done") return "happy";
    if ($cs === "thinking") return $v === "mode" ? "calm" : "excited";
    return "idle";
  }
);

export const modeOrder: Mode[] = [
  "breathe", "athkar", "move", "stretch", "face", "eyes", "tidy", "ideas", "invaders", "dash",
];

export const modeMeta: Record<Mode, { label: string; emoji: string; tint: string }> = {
  breathe:  { label: "breathe",  emoji: "🌬️", tint: "var(--accent)" },
  athkar:   { label: "athkar",   emoji: "📿", tint: "var(--accent-violet)" },
  move:     { label: "move",     emoji: "🤸", tint: "var(--accent-warm)" },
  stretch:  { label: "stretch",  emoji: "🧘", tint: "#a8e6c9" },
  face:     { label: "face",     emoji: "😊", tint: "var(--accent-pink)" },
  eyes:     { label: "eyes",     emoji: "👀", tint: "#ffd9b0" },
  tidy:     { label: "tidy",     emoji: "🧹", tint: "#cfe6ff" },
  ideas:    { label: "ideas",    emoji: "💡", tint: "#ffd86b" },
  invaders: { label: "invaders", emoji: "👾", tint: "#1f2330" },
  dash:     { label: "dash",     emoji: "🏃", tint: "#3d4250" },
};

export function pickRandomMode(): Mode {
  return modeOrder[Math.floor(Math.random() * modeOrder.length)];
}

// Persistent best score for the Invaders mini-game. Shared so the picker
// can show it on the cloud button.
const INVADERS_BEST_KEY = "fidgy-invaders-best";
function loadInvadersBest(): number {
  try {
    const v = parseInt(localStorage.getItem(INVADERS_BEST_KEY) || "0", 10);
    return Number.isFinite(v) ? v : 0;
  } catch { return 0; }
}
export const invadersBestScore = writable<number>(loadInvadersBest());
export function recordInvadersScore(score: number) {
  invadersBestScore.update((best) => {
    if (score > best) {
      try { localStorage.setItem(INVADERS_BEST_KEY, String(score)); } catch { /* ignore */ }
      return score;
    }
    return best;
  });
}

// Persistent best score for the Dash runner game.
const DASH_BEST_KEY = "fidgy-dash-best";
function loadDashBest(): number {
  try {
    const v = parseInt(localStorage.getItem(DASH_BEST_KEY) || "0", 10);
    return Number.isFinite(v) ? v : 0;
  } catch { return 0; }
}
export const dashBestScore = writable<number>(loadDashBest());
export function recordDashScore(score: number) {
  dashBestScore.update((best) => {
    if (score > best) {
      try { localStorage.setItem(DASH_BEST_KEY, String(score)); } catch { /* ignore */ }
      return score;
    }
    return best;
  });
}
