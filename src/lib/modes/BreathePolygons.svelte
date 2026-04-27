<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { tweened } from "svelte/motion";
  import { cubicInOut } from "svelte/easing";

  // Each polygon (3..7 sides) emerges in sequence from the top-center of the
  // previous one. Once a shape completes, it stays pinned to screen — by the
  // end of inhale, all 5 polygons are stacked together. Exhale reverses:
  // outermost (heptagon) collapses first, triangle last.
  //
  // No outlines, just shades of teal (saturated → pale, innermost → outermost).

  const W = 39;            // half-width of bottom edge
  const VB_W = 240;
  const VB_H = 220;
  const BASE_Y = 198;      // centers heptagon vertically
  const CENTER_X = VB_W / 2;

  function polygonVerts(n: number): [number, number][] {
    if (n === 2) {
      // degenerate "polygon" = the bottom edge AB only
      return [
        [CENTER_X - W, BASE_Y],
        [CENTER_X + W, BASE_Y],
      ];
    }
    const apothem = W / Math.tan(Math.PI / n);
    const R = W / Math.sin(Math.PI / n);
    const cy = BASE_Y - apothem;
    const verts: [number, number][] = [];
    for (let k = 0; k < n; k++) {
      const angle = -Math.PI / 2 - Math.PI / n + (k * 2 * Math.PI) / n;
      verts.push([
        CENTER_X + R * Math.cos(angle),
        cy - R * Math.sin(angle),
      ]);
    }
    return verts;
  }

  const VERTS_BY_N: Record<number, [number, number][]> = {};
  for (let n = 2; n <= 7; n++) VERTS_BY_N[n] = polygonVerts(n);

  type Source =
    | { type: "vertex"; idx: number }
    | { type: "midpoint"; idx1: number; idx2: number };

  // For each n, mapping from (n+1)-gon vertex index → source position in n-gon
  const TRANSITIONS: Record<number, Source[]> = {
    // 2 → 3 (line → triangle): apex emerges from midpoint of AB
    2: [
      { type: "vertex", idx: 0 },
      { type: "vertex", idx: 1 },
      { type: "midpoint", idx1: 0, idx2: 1 },
    ],
    // 3 → 4 (triangle → square): apex splits into TR and TL
    3: [
      { type: "vertex", idx: 0 },
      { type: "vertex", idx: 1 },
      { type: "vertex", idx: 2 }, // apex → TR
      { type: "vertex", idx: 2 }, // apex → TL (NEW)
    ],
    // 4 → 5 (square → pentagon): apex emerges from top-edge midpoint
    4: [
      { type: "vertex", idx: 0 },
      { type: "vertex", idx: 1 },
      { type: "vertex", idx: 2 },
      { type: "midpoint", idx1: 2, idx2: 3 },
      { type: "vertex", idx: 3 },
    ],
    // 5 → 6 (pentagon → hexagon): apex splits into TR and TL
    5: [
      { type: "vertex", idx: 0 },
      { type: "vertex", idx: 1 },
      { type: "vertex", idx: 2 },
      { type: "vertex", idx: 3 }, // apex → TR
      { type: "vertex", idx: 3 }, // apex → TL (NEW)
      { type: "vertex", idx: 4 },
    ],
    // 6 → 7 (hexagon → heptagon): apex emerges from top-edge midpoint
    6: [
      { type: "vertex", idx: 0 },
      { type: "vertex", idx: 1 },
      { type: "vertex", idx: 2 },
      { type: "vertex", idx: 3 },
      { type: "midpoint", idx1: 3, idx2: 4 },
      { type: "vertex", idx: 4 },
      { type: "vertex", idx: 5 },
    ],
  };

  // Polygon n at emergence progress p ∈ [0..1]: vertices interpolated from the
  // source positions in (n-1)-gon to the full positions in n-gon.
  function emerge(n: number, p: number): [number, number][] {
    if (p >= 1) return VERTS_BY_N[n];
    const src = VERTS_BY_N[n - 1];
    const tgt = VERTS_BY_N[n];
    const mapping = TRANSITIONS[n - 1];
    if (p <= 0) {
      return mapping.map((m) =>
        m.type === "vertex"
          ? (src[m.idx] as [number, number])
          : [
              (src[m.idx1][0] + src[m.idx2][0]) / 2,
              (src[m.idx1][1] + src[m.idx2][1]) / 2,
            ]
      );
    }
    return mapping.map((m, i) => {
      const sp: [number, number] =
        m.type === "vertex"
          ? src[m.idx]
          : [
              (src[m.idx1][0] + src[m.idx2][0]) / 2,
              (src[m.idx1][1] + src[m.idx2][1]) / 2,
            ];
      const tp = tgt[i];
      return [sp[0] + (tp[0] - sp[0]) * p, sp[1] + (tp[1] - sp[1]) * p];
    });
  }

  function vertsToPath(v: [number, number][]): string {
    if (v.length === 0) return "";
    let d = `M ${v[0][0].toFixed(2)} ${v[0][1].toFixed(2)}`;
    for (let i = 1; i < v.length; i++) {
      d += ` L ${v[i][0].toFixed(2)} ${v[i][1].toFixed(2)}`;
    }
    return d + " Z";
  }

  // Innermost → outermost teal gradient — softer/lighter shades, no stroke.
  const LAYERS: { n: number; fill: string }[] = [
    { n: 3, fill: "#7bd6c2" }, // soft mint, innermost
    { n: 4, fill: "#96decd" },
    { n: 5, fill: "#b1e6d8" },
    { n: 6, fill: "#cdede2" },
    { n: 7, fill: "#e8f5ee" }, // near-white teal, outermost
  ];

  // ── Phase machine — medical 4-7-8 ─────────────────────────────────────────
  type Phase = "inhale" | "hold" | "exhale";
  const INHALE_MS = 4000;
  const HOLD_MS = 7000;
  const EXHALE_MS = 8000;

  let phase = $state<Phase>("inhale");
  let countdown = $state(INHALE_MS / 1000);

  const phaseLabels: Record<Phase, string> = {
    inhale: "breathe in",
    hold: "hold",
    exhale: "breathe out",
  };

  // N = how many layers are currently revealed; 0 → 5 over inhale, stays at
  // 5 during hold, 5 → 0 over exhale. Layer i is fully drawn when N >= i+1.
  const N = tweened(0, { duration: INHALE_MS, easing: cubicInOut });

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
      await N.set(LAYERS.length, { duration: INHALE_MS, easing: cubicInOut });
      if (stopped) return;

      phase = "hold";
      startCountdown(HOLD_MS);
      await wait(HOLD_MS);
      if (stopped) return;

      phase = "exhale";
      startCountdown(EXHALE_MS);
      await N.set(0, { duration: EXHALE_MS, easing: cubicInOut });
    }
  }

  onMount(() => {
    cycle();
  });
  onDestroy(() => {
    stopped = true;
    if (countdownTimer) clearInterval(countdownTimer);
  });
</script>

<div class="b-poly">
  <div class="phase">
    {#key phase}
      <div class="phase-label">{phaseLabels[phase]}</div>
    {/key}
    <div class="count">{countdown}</div>
  </div>

  <div class="poly-stage">
    <svg viewBox="0 0 {VB_W} {VB_H}" class="poly-svg" aria-hidden="true">
      <!-- largest first (back), smallest last (front, on top) -->
      {#each [...LAYERS].reverse() as layer (layer.n)}
        {@const i = layer.n - 3}
        {@const p = Math.max(0, Math.min(1, $N - i))}
        {#if p > 0}
          <path
            d={vertsToPath(emerge(layer.n, p))}
            fill={layer.fill}
            stroke="none"
          />
        {/if}
      {/each}
    </svg>
  </div>

  <div class="caption muted">in 4 · hold 7 · out 8</div>
</div>

<style>
  .b-poly {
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
  .poly-stage {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    min-height: 0;
  }
  .poly-svg {
    width: 100%;
    max-width: 240px;
    height: auto;
    display: block;
  }
  .caption {
    margin-top: 2px;
  }
</style>
