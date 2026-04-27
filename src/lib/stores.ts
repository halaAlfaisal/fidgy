import { writable, derived } from "svelte/store";

// One source of truth for the robot's name. Change here to rename everywhere.
export const BOT_NAME = "fidgy";

export type Mode = "breathe" | "athkar" | "move" | "stretch" | "face" | "eyes" | "tidy" | "ideas";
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
  "breathe", "athkar", "move", "stretch", "face", "eyes", "tidy", "ideas",
];

export const modeMeta: Record<Mode, { label: string; emoji: string; tint: string }> = {
  breathe: { label: "breathe", emoji: "🌬️", tint: "var(--accent)" },
  athkar:  { label: "athkar",  emoji: "📿", tint: "var(--accent-violet)" },
  move:    { label: "move",    emoji: "🤸", tint: "var(--accent-warm)" },
  stretch: { label: "stretch", emoji: "🧘", tint: "#a8e6c9" },
  face:    { label: "face",    emoji: "😊", tint: "var(--accent-pink)" },
  eyes:    { label: "eyes",    emoji: "👀", tint: "#ffd9b0" },
  tidy:    { label: "tidy",    emoji: "🧹", tint: "#cfe6ff" },
  ideas:   { label: "ideas",   emoji: "💡", tint: "#ffd86b" },
};

export function pickRandomMode(): Mode {
  return modeOrder[Math.floor(Math.random() * modeOrder.length)];
}
