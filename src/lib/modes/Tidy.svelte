<script lang="ts">
  import { play } from "../sfx";
  import { celebrate } from "../stores";

  // One-action tidy prompts. User can mark "done" (reroll + ding) or "skip"
  // (reroll silently) or "scrap" to never see again (persisted).

  const STORAGE_KEY = "fidgy-tidy-scrapped";

  const ALL: string[] = [
    "wipe down your monitor",
    "clean out one drawer",
    "throw out old papers from one stack",
    "put 5 things back where they belong",
    "wipe your phone screen",
    "empty your trash bin",
    "water one plant",
    "wipe down your desk surface",
    "fold or hang one piece of clothing",
    "clean one mirror",
    "do 5 dishes",
    "wipe the bathroom sink",
    "make your bed",
    "vacuum a 1m × 1m patch",
    "dust one surface",
    "organize your charging cables",
    "throw out 3 expired things from your fridge",
    "wipe your keyboard",
    "clear 5 things off your desk",
    "tidy your nightstand",
    "rinse out your water bottle",
    "wipe down a doorknob or light switch",
    "sort through one bag or backpack pocket",
  ];

  let scrapped = $state<Set<string>>(new Set());

  function loadScrapped() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) scrapped = new Set(JSON.parse(raw));
    } catch { /* ignore */ }
  }
  function saveScrapped() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...scrapped]));
    } catch { /* ignore */ }
  }

  loadScrapped();

  const available = $derived(ALL.filter((t) => !scrapped.has(t)));

  function rand(exclude?: string): string {
    const pool = available.filter((t) => t !== exclude);
    if (pool.length === 0) return ALL[0]; // graceful fallback
    return pool[Math.floor(Math.random() * pool.length)];
  }

  let task = $state(rand());
  let completed = $state(false);

  function done() {
    completed = true;
    play("chime", 0.5);
    celebrate("love");
  }
  function next(label: "skip" | "reroll" = "reroll") {
    task = rand(task);
    completed = false;
    play(label === "skip" ? "click" : "pop", 0.3);
  }
  function scrap() {
    scrapped.add(task);
    saveScrapped();
    scrapped = new Set(scrapped); // trigger reactivity
    play("click", 0.3);
    task = rand(task);
    completed = false;
  }
</script>

<div class="tidy">
  <div class="prompt">
    <div class="ask muted">clean one thing</div>
    <div class="task" class:done={completed}>{task}</div>
  </div>

  {#if completed}
    <div class="celebrate">✨ nice</div>
    <div class="actions">
      <button class="btn btn-primary" onclick={() => next("reroll")}>another</button>
    </div>
  {:else}
    <div class="actions main-actions">
      <button class="btn btn-primary" onclick={done}>✓ done</button>
      <button class="btn" onclick={() => next("skip")}>skip</button>
    </div>
    <button class="scrap muted" onclick={scrap}>never ask me this</button>
  {/if}

  <div class="meta muted">
    {available.length} prompts · {scrapped.size} scrapped
  </div>
</div>

<style>
  .tidy {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    flex: 1;
    justify-content: center;
  }
  .prompt {
    text-align: center;
    padding: 18px 14px;
    background: #cfe6ff;
    border-radius: 18px;
    width: 100%;
    color: #1d3a5b;
    box-shadow: 0 8px 22px -10px rgba(60, 110, 180, 0.4);
  }
  .ask {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 1.4px;
    color: #4a6c92;
    margin-bottom: 6px;
  }
  .task {
    font-size: 18px;
    font-weight: 900;
    line-height: 1.3;
  }
  .task.done {
    text-decoration: line-through;
    opacity: 0.55;
  }
  .celebrate {
    font-size: 22px;
    font-weight: 900;
    color: var(--accent);
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .scrap {
    font-size: 11px;
    text-decoration: underline;
    text-underline-offset: 3px;
    background: none;
    cursor: pointer;
  }
  .scrap:hover { color: var(--text); }
  .meta {
    font-size: 10px;
    margin-top: 4px;
  }
</style>
