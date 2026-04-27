<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { tweened } from "svelte/motion";
  import { cubicInOut } from "svelte/easing";

  // Solid central mint circle with three concentric rings around it. All four
  // grow together during inhale and shrink during exhale — pure breath-pulse,
  // no ripples emanating outward. Clear-cut edges, flat fills, no blur.

  type Layer = { rRest: number; rPeak: number; opacity: number };

  // Innermost first; rendered in reverse (largest behind) so the solid core
  // ends up on top.
  const LAYERS: Layer[] = [
    { rRest: 22, rPeak: 38,  opacity: 1.00 }, // solid core
    { rRest: 34, rPeak: 56,  opacity: 0.50 },
    { rRest: 48, rPeak: 76,  opacity: 0.28 },
    { rRest: 64, rPeak: 100, opacity: 0.14 },
  ];

  const VB_W = 240;
  const VB_H = 220;
  const CX = VB_W / 2;
  const CY = VB_H / 2 + 4;

  const INHALE_MS = 4000;
  const HOLD_MS = 7000;
  const EXHALE_MS = 8000;

  type Phase = "inhale" | "hold" | "exhale";
  let phase = $state<Phase>("inhale");
  let countdown = $state(INHALE_MS / 1000);

  const phaseLabels: Record<Phase, string> = {
    inhale: "breathe in",
    hold: "hold",
    exhale: "breathe out",
  };

  // 0 at exhale floor, 1 at peak inhale.
  const t = tweened(0, { duration: INHALE_MS, easing: cubicInOut });

  function layerR(layer: Layer, scale: number) {
    return layer.rRest + (layer.rPeak - layer.rRest) * scale;
  }

  let stopped = false;
  let countdownTimer: ReturnType<typeof setInterval> | null = null;

  function wait(ms: number) {
    return new Promise<void>((res) => setTimeout(res, ms));
  }
  function startCountdown(ms: number) {
    if (countdownTimer) clearInterval(countdownTimer);
    countdown = Math.ceil(ms / 1000);
    const start = Date.now();
    countdownTimer = setInterval(() => {
      const remaining = Math.max(0, ms - (Date.now() - start));
      countdown = Math.ceil(remaining / 1000);
      if (remaining <= 0 && countdownTimer) {
        clearInterval(countdownTimer);
        countdownTimer = null;
      }
    }, 100);
  }

  async function cycle() {
    while (!stopped) {
      phase = "inhale";
      startCountdown(INHALE_MS);
      await t.set(1, { duration: INHALE_MS, easing: cubicInOut });
      if (stopped) return;

      phase = "hold";
      startCountdown(HOLD_MS);
      await wait(HOLD_MS);
      if (stopped) return;

      phase = "exhale";
      startCountdown(EXHALE_MS);
      await t.set(0, { duration: EXHALE_MS, easing: cubicInOut });
    }
  }

  onMount(() => { cycle(); });
  onDestroy(() => {
    stopped = true;
    if (countdownTimer) clearInterval(countdownTimer);
  });
</script>

<div class="b-circle">
  <div class="phase">
    {#key phase}
      <div class="phase-label">{phaseLabels[phase]}</div>
    {/key}
    <div class="count">{countdown}</div>
  </div>

  <div class="orb-stage">
    <svg viewBox="0 0 {VB_W} {VB_H}" class="orb-svg" aria-hidden="true">
      <!-- render largest first so the solid core is on top -->
      {#each [...LAYERS].reverse() as layer, i (i)}
        <circle
          cx={CX}
          cy={CY}
          r={layerR(layer, $t)}
          fill="var(--accent)"
          opacity={layer.opacity}
        />
      {/each}
    </svg>
  </div>

  <div class="caption muted">in 4 · hold 7 · out 8</div>
</div>

<style>
  .b-circle {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    flex: 1;
    width: 100%;
    min-height: 0;
  }
  .phase {
    height: 44px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
  }
  .phase-label {
    font-size: 17px;
    font-weight: 900;
    letter-spacing: 0.4px;
    color: var(--text);
    animation: phase-in 0.45s ease-out;
  }
  @keyframes phase-in {
    from { opacity: 0; transform: translateY(4px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .count {
    font-size: 12px;
    font-weight: 800;
    color: var(--muted);
    letter-spacing: 1px;
  }

  .orb-stage {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    min-height: 0;
  }
  .orb-svg {
    width: 100%;
    max-width: 220px;
    height: auto;
    display: block;
  }
  .caption {
    margin-top: 2px;
  }
</style>
