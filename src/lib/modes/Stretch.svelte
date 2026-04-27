<script lang="ts">
  import { play } from "../sfx";
  import { celebrate } from "../stores";

  type Stretch = {
    name: string;
    pose: "seated" | "standing";
    reps?: number;
    holdSec?: number;
    unit?: string;
    tip: string;
  };

  const list: Stretch[] = [
    { name: "shoulder blade squeeze", pose: "seated", reps: 12, unit: "reps", tip: "draw shoulder blades together, hold 2s" },
    { name: "seated cat–cow", pose: "seated", reps: 8, unit: "rounds", tip: "round + arch with the breath" },
    { name: "seated spine twist", pose: "seated", reps: 10, unit: "each side", tip: "exhale into the twist, no force" },
    { name: "thread the needle", pose: "seated", reps: 6, unit: "each side", tip: "thread arm under, drop shoulder" },
    { name: "standing forward fold", pose: "standing", holdSec: 30, tip: "soft knees, let head hang" },
    { name: "side bend", pose: "standing", reps: 6, unit: "each side", tip: "reach overhead, lengthen ribs" },
    { name: "chest opener", pose: "standing", holdSec: 20, tip: "interlace hands behind, lift" },
    { name: "chin tucks", pose: "seated", reps: 10, unit: "reps", tip: "draw chin straight back, hold 2s" },
    { name: "standing backbend", pose: "standing", reps: 5, unit: "slow reps", tip: "hands on low back, lean back" },
    { name: "doorway pec stretch", pose: "standing", holdSec: 25, unit: "each side", tip: "forearm on frame, step through" },
    { name: "seated forward fold", pose: "seated", holdSec: 25, tip: "hinge at hips, soft round" },
    { name: "neck half-circle", pose: "seated", reps: 5, unit: "each direction", tip: "ear toward shoulder, slow" },
  ];

  function rand() {
    return list[Math.floor(Math.random() * list.length)];
  }

  let pick = $state<Stretch>(rand());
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

<div class="stretch">
  <div class="info">
    <div class="pose-tag">{pick.pose}</div>
    <div class="name">{pick.name}</div>
    {#if pick.reps != null}
      <div class="reps muted">{pick.reps} {pick.unit}</div>
    {:else if pick.holdSec != null}
      <div class="reps muted">hold {pick.holdSec}s {pick.unit ?? ""}</div>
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
    {#if done}<span class="done-tag">✨ nice</span>{/if}
  </div>
</div>

<style>
  .stretch {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    flex: 1;
    justify-content: center;
  }
  .info { text-align: center; }
  .pose-tag {
    display: inline-block;
    font-size: 10px;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 1.2px;
    background: rgba(168, 230, 201, 0.4);
    color: #2a5a40;
    padding: 2px 8px;
    border-radius: 10px;
    margin-bottom: 6px;
  }
  .name {
    font-size: 20px;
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
    background: #a8e6c9;
    color: #1f4a32;
    display: grid;
    place-items: center;
    box-shadow: 0 8px 24px -8px rgba(80, 180, 120, 0.5);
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
