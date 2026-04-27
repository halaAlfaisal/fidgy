<script lang="ts">
  import { play } from "../sfx";
  import { celebrate } from "../stores";

  type Exercise = { name: string; reps: number; unit: string; tip?: string };

  const list: Exercise[] = [
    { name: "calf raises", reps: 20, unit: "reps", tip: "feet flat, lift heels slow" },
    { name: "seated twist", reps: 10, unit: "each side", tip: "exhale into the twist" },
    { name: "shoulder rolls", reps: 12, unit: "reps", tip: "slow, full circles" },
    { name: "seated march", reps: 30, unit: "knees", tip: "alternate, brisk" },
    { name: "ankle circles", reps: 10, unit: "each direction" },
    { name: "neck tilts", reps: 6, unit: "each direction", tip: "slow, no force" },
    { name: "knee extensions", reps: 12, unit: "each leg", tip: "squeeze quad at top" },
    { name: "seated cat-cow", reps: 8, unit: "rounds", tip: "round + arch the spine" },
    { name: "wrist rolls", reps: 10, unit: "each direction" },
    { name: "glute squeezes", reps: 20, unit: "reps", tip: "hold each 1 sec" },
  ];

  function rand() {
    return list[Math.floor(Math.random() * list.length)];
  }

  let pick = $state<Exercise>(rand());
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

<div class="move">
  <div class="exercise">
    <div class="name">{pick.name}</div>
    <div class="reps muted">{pick.reps} {pick.unit}</div>
    {#if pick.tip}
      <div class="tip">{pick.tip}</div>
    {/if}
  </div>

  <button class="counter" class:done onclick={increment}>
    <span class="num">{count}</span>
    <span class="of">/ {pick.reps}</span>
  </button>

  <div class="actions">
    <button class="btn" onclick={reroll}>🎲 reroll</button>
    <button class="btn" onclick={markDone} disabled={done}>✓ done</button>
    {#if done}<span class="done-tag">✨ nice</span>{/if}
  </div>
</div>

<style>
  .move {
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
    background: var(--accent-warm);
    color: #5a2c10;
    display: grid;
    place-items: center;
    box-shadow: 0 8px 24px -8px rgba(220, 130, 60, 0.5);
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
