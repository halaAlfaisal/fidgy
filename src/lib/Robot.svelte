<script lang="ts">
  import { onMount, onDestroy } from "svelte";

  interface Props {
    expression?: "sleepy" | "idle" | "excited" | "calm" | "happy" | "zen" | "shocked" | "love";
    size?: number;
    onChestClick?: () => void;
  }
  let { expression = "idle", size = 110, onChestClick }: Props = $props();

  function handleChest(e: MouseEvent) {
    if (!onChestClick) return;
    e.stopPropagation();
    onChestClick();
  }
  function handleChestDown(e: MouseEvent) {
    if (!onChestClick) return;
    e.stopPropagation();
  }

  // Random blink scheduler — only applies to expressions with open eyes.
  let blinking = $state(false);
  let blinkTimer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const eyesOpen = $derived(
    expression === "idle" ||
    expression === "calm" ||
    expression === "excited" ||
    expression === "shocked"
  );

  function scheduleBlink() {
    if (stopped) return;
    const delay = 2200 + Math.random() * 4800; // 2.2–7s
    blinkTimer = setTimeout(() => {
      if (stopped) return;
      blinking = true;
      setTimeout(() => {
        blinking = false;
        // ~15% chance of a quick double-blink
        if (Math.random() < 0.15) {
          setTimeout(() => {
            blinking = true;
            setTimeout(() => {
              blinking = false;
              scheduleBlink();
            }, 110);
          }, 130);
        } else {
          scheduleBlink();
        }
      }, 120);
    }, delay);
  }

  // Mouse-tracking pupils — pupils drift slightly toward the cursor's
  // direction relative to the robot's center.
  let pupilDx = $state(0);
  let pupilDy = $state(0);
  let robotEl: HTMLDivElement | undefined;

  function onMouseMove(e: MouseEvent) {
    if (!robotEl || !eyesOpen) return;
    const rect = robotEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const max = 2.6;
    if (dist < 1) {
      pupilDx = 0;
      pupilDy = 0;
      return;
    }
    pupilDx = (dx / dist) * max;
    pupilDy = (dy / dist) * max;
  }

  onMount(() => {
    scheduleBlink();
    window.addEventListener("mousemove", onMouseMove);
  });
  onDestroy(() => {
    stopped = true;
    if (blinkTimer) clearTimeout(blinkTimer);
    window.removeEventListener("mousemove", onMouseMove);
  });
</script>

<div
  bind:this={robotEl}
  class="robot"
  style:width="{size}px"
  class:happy={expression === "happy"}
  class:zen={expression === "zen"}
>
  <svg viewBox="0 0 110 130" class="robot-svg" aria-hidden="true">
    <!-- antenna -->
    <line x1="55" y1="6" x2="55" y2="20" stroke="#cfd5dd" stroke-width="2.5" stroke-linecap="round" />
    <circle cx="55" cy="6" r="3.5" fill="var(--accent)" />

    <!-- shadow under robot — counter-bobs to stay anchored to the ground,
         and shrinks as Fidgy lifts off, like a real cast shadow -->
    <ellipse class="shadow" cx="55" cy="125" rx="32" ry="3.5" fill="rgba(40,50,80,0.14)" />

    <!-- body (rounded box) -->
    <rect
      x="14"
      y="22"
      width="82"
      height="92"
      rx="18"
      ry="18"
      fill="#fefefe"
      stroke="#d8dde4"
      stroke-width="2"
    />

    <!-- subtle inner shading -->
    <rect x="14" y="22" width="82" height="92" rx="18" ry="18" fill="url(#shade)" />

    <!-- face screen -->
    <rect
      x="22"
      y="42"
      width="66"
      height="44"
      rx="10"
      ry="10"
      fill="#1f2330"
    />

    <!-- eyes -->
    <g class="eyes" class:blinking={blinking && eyesOpen}>
      {#if expression === "shocked"}
        <!-- wide-eyed surprise — same teal family, just bigger -->
        <ellipse cx="40" cy="63" rx="8" ry="9" fill="#7ddcc7" />
        <ellipse cx="70" cy="63" rx="8" ry="9" fill="#7ddcc7" />
        <ellipse cx="55" cy="78" rx="2.5" ry="3.5" fill="#1f2330" opacity="0.6" />
      {:else if expression === "zen"}
        <path d="M32 65 q6 5 12 0" stroke="#9ee5d6" stroke-width="3" stroke-linecap="round" fill="none" />
        <path d="M66 65 q6 5 12 0" stroke="#9ee5d6" stroke-width="3" stroke-linecap="round" fill="none" />
      {:else if expression === "sleepy"}
        <path d="M32 64 q6 -6 12 0" stroke="#ffe98c" stroke-width="3.5" stroke-linecap="round" fill="none" />
        <path d="M66 64 q6 -6 12 0" stroke="#ffe98c" stroke-width="3.5" stroke-linecap="round" fill="none" />
      {:else if expression === "happy"}
        <g class="eye-pop">
          <path
            d="M38 64 l2 -7 l2 7 l7 0 l-5.5 4 l2 7 l-5.5 -4 l-5.5 4 l2 -7 l-5.5 -4 z"
            fill="#ffe98c"
          />
          <path
            d="M72 64 l2 -7 l2 7 l7 0 l-5.5 4 l2 7 l-5.5 -4 l-5.5 4 l2 -7 l-5.5 -4 z"
            fill="#ffe98c"
          />
        </g>
      {:else if expression === "love"}
        <!-- peach-pink hearts -->
        <g class="eye-pop">
          <path
            transform="translate(33 56) scale(0.56)"
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.18L12 21.35z"
            fill="#ff6c9e"
          />
          <path
            transform="translate(63 56) scale(0.56)"
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.18L12 21.35z"
            fill="#ff6c9e"
          />
        </g>
      {:else if expression === "excited"}
        <circle cx="40" cy="64" r="7" fill="#4ec8b0" />
        <circle cx="70" cy="64" r="7" fill="#4ec8b0" />
      {:else if expression === "calm"}
        <circle cx="40" cy="64" r="6.5" fill="#4ec8b0" />
        <circle cx="70" cy="64" r="6.5" fill="#4ec8b0" />
      {:else}
        <circle cx="40" cy="64" r="6.5" fill="#4ec8b0" />
        <circle cx="70" cy="64" r="6.5" fill="#4ec8b0" />
      {/if}

      <!-- mouse-tracking pupils — creamy yellow dots that follow the cursor -->
      {#if eyesOpen}
        {@const py = expression === "shocked" ? 63 : 64}
        {@const pr = expression === "shocked" ? 2.4 : 1.9}
        <circle cx={40 + pupilDx} cy={py + pupilDy} r={pr} fill="#ffe98c" />
        <circle cx={70 + pupilDx} cy={py + pupilDy} r={pr} fill="#ffe98c" />
      {/if}
    </g>

    <!-- chest light — also a clickable minimize/restore button when handler is provided -->
    <circle
      cx="55"
      cy="100"
      r="4"
      fill="var(--accent)"
      class="chest"
      class:clickable={!!onChestClick}
      onclick={handleChest}
      onmousedown={handleChestDown}
    />
    {#if onChestClick}
      <!-- larger invisible hit target for easier click -->
      <circle
        cx="55"
        cy="100"
        r="11"
        fill="transparent"
        class="chest-hit"
        onclick={handleChest}
        onmousedown={handleChestDown}
      />
    {/if}

    <defs>
      <linearGradient id="shade" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stop-color="rgba(0,0,0,0)" />
        <stop offset="100%" stop-color="rgba(0,0,0,0.06)" />
      </linearGradient>
    </defs>
  </svg>
</div>

<style>
  .robot {
    display: inline-block;
    animation: bob 3.4s ease-in-out infinite;
    will-change: transform;
  }
  .robot.happy {
    animation: hop 0.55s ease-in-out infinite;
  }
  .robot.zen {
    animation: bob-zen 6.2s ease-in-out infinite;
  }
  @keyframes bob-zen {
    0%, 100% { transform: translateY(-2px); }
    50% { transform: translateY(-10px); }
  }
  .robot-svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }
  @keyframes bob {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-6px); }
  }
  @keyframes hop {
    0%, 100% { transform: translateY(0) rotate(-2deg); }
    50% { transform: translateY(-10px) rotate(2deg); }
  }

  /* Shadow counter-bobs: when the robot lifts (translateY(-6px) at 50%),
     the shadow gets translateY(+6px) so it stays glued to the ground, and
     shrinks horizontally + softens to look like a smaller cast shadow. */
  .shadow {
    transform-origin: center;
    transform-box: fill-box;
    animation: shadow-bob 3.4s ease-in-out infinite;
  }
  @keyframes shadow-bob {
    0%, 100% { transform: translateY(0)   scale(1, 1);     opacity: 1;   }
    50%      { transform: translateY(6px) scale(0.65, 0.7); opacity: 0.55; }
  }

  /* zen mode bobs higher (10px), so shadow translates 10px down */
  .robot.zen .shadow {
    animation: shadow-bob-zen 6.2s ease-in-out infinite;
  }
  @keyframes shadow-bob-zen {
    0%, 100% { transform: translateY(2px)  scale(0.95, 0.95); opacity: 0.9; }
    50%      { transform: translateY(10px) scale(0.6, 0.65);  opacity: 0.45; }
  }

  /* hop is faster + bigger; shadow keeps up */
  .robot.happy .shadow {
    animation: shadow-bob-happy 0.55s ease-in-out infinite;
  }
  @keyframes shadow-bob-happy {
    0%, 100% { transform: translateY(0)    scale(0.85, 0.85); opacity: 0.9; }
    50%      { transform: translateY(10px) scale(0.5, 0.55);  opacity: 0.4; }
  }

  .eyes {
    transform-origin: center;
    transform-box: fill-box;
    transition: transform 0.07s ease-out;
  }
  .eyes.blinking {
    transform: scaleY(0.06);
  }

  .eye-pop {
    animation: eye-pop 0.8s ease-out;
    transform-origin: 55px 64px;
    transform-box: fill-box;
  }
  @keyframes eye-pop {
    0% { transform: scale(0.4); }
    60% { transform: scale(1.2); }
    100% { transform: scale(1); }
  }

  .chest {
    animation: pulse 2s ease-in-out infinite;
    transform-origin: center;
    transform-box: fill-box;
  }
  .chest.clickable, .chest-hit {
    cursor: pointer;
  }
  @keyframes pulse {
    0%, 100% { opacity: 0.5; r: 4; }
    50% { opacity: 1; r: 4.6; }
  }
</style>
