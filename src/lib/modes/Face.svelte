<script lang="ts">
  import { play } from "../sfx";
  import { celebrate } from "../stores";

  type FaceEx = { name: string; reps: number; unit: string; tip: string };

  const list: FaceEx[] = [
    { name: "cheek lifts", reps: 15, unit: "reps", tip: "smile wide, lift cheeks toward eyes" },
    { name: "jaw release", reps: 10, unit: "reps", tip: "open wide, slow exhale" },
    { name: "brow raises", reps: 12, unit: "reps", tip: "lift, hold 2s, release" },
    { name: "lion face", reps: 6, unit: "rounds", tip: "stick out tongue, roar silently" },
    { name: "fish lips", reps: 15, unit: "reps", tip: "suck cheeks in, smile" },
    { name: "eye squeezes", reps: 10, unit: "reps", tip: "squeeze tight, release wide" },
    { name: "neck stretches", reps: 6, unit: "each side", tip: "ear to shoulder, soft" },
    { name: "puff cheeks", reps: 10, unit: "reps", tip: "side to side, hold 3s" },
    { name: "kiss + smile", reps: 15, unit: "reps", tip: "alternate pucker and grin" },
    { name: "chin lift", reps: 10, unit: "reps", tip: "tilt head up, kiss the ceiling" },
  ];

  function rand() {
    return list[Math.floor(Math.random() * list.length)];
  }

  let pick = $state<FaceEx>(rand());
  let count = $state(0);

  function increment() {
    count += 1;
    play("click", 0.3);
    if (count === pick.reps) {
      play("chime", 0.5);
      celebrate();
    }
  }

  function reroll() {
    pick = rand();
    count = 0;
    play("pop", 0.4);
  }

  function markDone() {
    if (count >= pick.reps) return;
    count = pick.reps;
    play("chime", 0.5);
    celebrate();
  }

  const done = $derived(count >= pick.reps);
</script>

<div class="face">
  <div class="exercise">
    <div class="name">{pick.name}</div>
    <div class="reps muted">{pick.reps} {pick.unit}</div>
    <div class="tip">{pick.tip}</div>
  </div>

  <button class="counter" class:done onclick={increment}>
    <span class="num">{count}</span>
    <span class="of">/ {pick.reps}</span>
  </button>

  <div class="actions">
    <button class="btn" onclick={reroll}>🎲 reroll</button>
    <button class="btn" onclick={markDone} disabled={done}>✓ done</button>
    {#if done}<span class="done-tag">✨ glow</span>{/if}
  </div>
</div>

<style>
  .face {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    flex: 1;
    justify-content: center;
  }
  .exercise {
    text-align: center;
  }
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
  }
  .counter {
    width: 130px;
    height: 130px;
    border-radius: 50%;
    background: var(--accent-pink);
    color: #4a1530;
    display: grid;
    place-items: center;
    box-shadow: 0 8px 24px -8px rgba(220, 100, 140, 0.5);
    transition: transform 0.08s;
  }
  .counter:hover { transform: scale(1.04); }
  .counter:active { transform: scale(0.93); }
  .counter.done { background: var(--accent); color: #08322a; }
  .num {
    font-size: 44px;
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
