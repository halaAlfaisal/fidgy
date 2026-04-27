<script lang="ts">
  import { play } from "../sfx";
  import { celebrate } from "../stores";

  type EyeEx = {
    name: string;
    reps?: number;
    holdSec?: number;
    unit?: string;
    tip: string;
  };

  const list: EyeEx[] = [
    { name: "20-20-20", holdSec: 20, tip: "look at something 20ft / 6m away" },
    { name: "eye rolls", reps: 5, unit: "each direction", tip: "slow circles, big range" },
    { name: "near-far focus", reps: 10, unit: "shifts", tip: "thumb up close → wall far away" },
    { name: "figure-8 trace", reps: 5, unit: "each direction", tip: "trace a sideways 8 with your eyes" },
    { name: "palming", holdSec: 30, tip: "rub hands warm, cup over closed eyes" },
    { name: "rapid blinks", reps: 20, unit: "blinks", tip: "quick + light, then close 5s" },
    { name: "horizontal scan", reps: 8, unit: "each side", tip: "look left then right, head still" },
    { name: "vertical scan", reps: 8, unit: "each direction", tip: "look up then down, slow" },
    { name: "diagonal scan", reps: 6, unit: "each diagonal", tip: "upper-left ↔ lower-right" },
    { name: "eye squeeze", reps: 8, unit: "reps", tip: "squeeze tight 3s, release wide 3s" },
    { name: "look + hold corners", reps: 4, unit: "corners", tip: "hold each corner gaze 5s" },
    { name: "trace the room", holdSec: 25, tip: "scan slowly around your room edges" },
  ];

  function rand() {
    return list[Math.floor(Math.random() * list.length)];
  }

  let pick = $state<EyeEx>(rand());
  let count = $state(0);
  let holding = $state(false);
  let elapsed = $state(0);
  let timer: ReturnType<typeof setInterval> | null = null;

  function increment() {
    if (pick.reps == null) return;
    count += 1;
    play("click", 0.3);
    if (count === pick.reps) {
      play("chime", 0.5);
      celebrate();
    }
  }

  function startHold() {
    if (pick.holdSec == null || holding) return;
    holding = true;
    elapsed = 0;
    play("click", 0.3);
    timer = setInterval(() => {
      elapsed += 0.1;
      if (elapsed >= (pick.holdSec ?? 0)) {
        clearInterval(timer!);
        timer = null;
        holding = false;
        play("chime", 0.5);
        celebrate();
      }
    }, 100);
  }

  function reroll() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    pick = rand();
    count = 0;
    elapsed = 0;
    holding = false;
    play("pop", 0.4);
  }

  function markDone() {
    if (done) return;
    if (pick.reps != null) {
      count = pick.reps;
    } else if (pick.holdSec != null) {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      elapsed = pick.holdSec;
      holding = false;
    }
    play("chime", 0.5);
    celebrate();
  }

  const repsDone = $derived(pick.reps != null && count >= pick.reps);
  const holdDone = $derived(pick.holdSec != null && elapsed >= pick.holdSec);
  const done = $derived(repsDone || holdDone);
</script>

<div class="eyes">
  <div class="info">
    <div class="name">{pick.name}</div>
    {#if pick.reps != null}
      <div class="reps muted">{pick.reps} {pick.unit}</div>
    {:else if pick.holdSec != null}
      <div class="reps muted">hold {pick.holdSec}s</div>
    {/if}
    <div class="tip">{pick.tip}</div>
  </div>

  {#if pick.reps != null}
    <button class="counter" class:done onclick={increment}>
      <span class="num">{count}</span>
      <span class="of">/ {pick.reps}</span>
    </button>
  {:else if pick.holdSec != null}
    <button class="counter hold" class:done onclick={startHold} disabled={holding || holdDone}>
      <span class="num">{Math.floor(Math.max(0, (pick.holdSec ?? 0) - elapsed))}</span>
      <span class="of">{holding ? "hold…" : holdDone ? "done!" : "tap to hold"}</span>
    </button>
  {/if}

  <div class="actions">
    <button class="btn" onclick={reroll}>🎲 reroll</button>
    <button class="btn" onclick={markDone} disabled={done}>✓ done</button>
    {#if done}<span class="done-tag">✨ rest</span>{/if}
  </div>
</div>

<style>
  .eyes {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    flex: 1;
    justify-content: center;
  }
  .info { text-align: center; }
  .name {
    font-size: 22px;
    font-weight: 900;
    text-transform: lowercase;
  }
  .reps {
    font-size: 13px;
    margin-top: 2px;
  }
  .tip {
    margin-top: 6px;
    font-size: 12px;
    color: var(--muted);
    font-style: italic;
    max-width: 240px;
  }
  .counter {
    width: 130px;
    height: 130px;
    border-radius: 50%;
    background: #cfe6ff;
    color: #1d3a5b;
    display: grid;
    place-items: center;
    box-shadow: 0 8px 24px -8px rgba(60, 110, 180, 0.5);
    transition: transform 0.08s;
  }
  .counter:hover { transform: scale(1.04); }
  .counter:active { transform: scale(0.93); }
  .counter:disabled { cursor: default; transform: none; }
  .counter.done { background: var(--accent); color: #08322a; }
  .num {
    font-size: 40px;
    font-weight: 900;
    line-height: 1;
  }
  .of {
    font-size: 12px;
    margin-top: 4px;
    opacity: 0.8;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .done-tag {
    font-size: 13px;
    font-weight: 800;
    color: var(--accent);
  }
</style>
