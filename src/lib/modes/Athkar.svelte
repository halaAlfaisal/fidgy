<script lang="ts">
  import { play } from "../sfx";
  import { celebrate } from "../stores";

  type Dhikr = { ar: string; tr: string; target: number };

  const list: Dhikr[] = [
    { ar: "سُبْحَانَ ٱللَّٰه", tr: "SubhanAllah", target: 33 },
    { ar: "ٱلْحَمْدُ لِلَّٰه", tr: "Alhamdulillah", target: 33 },
    { ar: "ٱللَّٰهُ أَكْبَر", tr: "AllahuAkbar", target: 34 },
    { ar: "لَا إِلَٰهَ إِلَّا ٱللَّٰه", tr: "La ilaha illa Allah", target: 100 },
    { ar: "أَسْتَغْفِرُ ٱللَّٰه", tr: "Astaghfirullah", target: 100 },
    { ar: "ٱللَّٰهُمَّ صَلِّ عَلَىٰ مُحَمَّد", tr: "Allahumma salli ala Muhammad", target: 100 },
  ];

  let idx = $state(0);
  let count = $state(0);
  let pulse = $state(0);

  const current = $derived(list[idx]);
  const done = $derived(count >= current.target);

  function tap() {
    if (done) return;
    count += 1;
    pulse++;
    if (count === current.target) celebrate();
  }

  function reset() {
    count = 0;
  }

  function next() {
    idx = (idx + 1) % list.length;
    count = 0;
  }

  function prev() {
    idx = (idx - 1 + list.length) % list.length;
    count = 0;
  }

  function markDone() {
    if (done) return;
    count = current.target;
    celebrate();
  }
</script>

<div class="athkar">
  <div class="dhikr-row">
    <button class="nav" onclick={prev} aria-label="previous">‹</button>
    <div class="dhikr-text">
      <div class="ar" dir="rtl">{current.ar}</div>
      <div class="tr muted">{current.tr}</div>
    </div>
    <button class="nav" onclick={next} aria-label="next">›</button>
  </div>

  <button class="tap" class:done onclick={tap} aria-label="tap to count">
    {#key pulse}
      <span class="count">{count}</span>
    {/key}
    <span class="of muted">/ {current.target}</span>
  </button>

  <div class="actions">
    <button class="btn" onclick={reset}>reset</button>
    <button class="btn" onclick={markDone} disabled={done}>✓ done</button>
    {#if done}
      <span class="done-tag">✨ done</span>
    {/if}
  </div>
</div>

<style>
  .athkar {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    flex: 1;
    justify-content: center;
  }
  .dhikr-row {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
  }
  .nav {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.05);
    color: var(--muted);
    font-weight: 800;
    font-size: 18px;
    display: grid;
    place-items: center;
  }
  .nav:hover { background: rgba(0,0,0,0.1); color: var(--text); }
  .dhikr-text {
    flex: 1;
    text-align: center;
  }
  .ar {
    font-family: "Amiri", serif;
    font-size: 22px;
    font-weight: 700;
    line-height: 1.3;
    color: var(--text);
  }
  .tr {
    margin-top: 2px;
    font-size: 11px;
  }
  .tap {
    width: 130px;
    height: 130px;
    border-radius: 50%;
    background: var(--accent-violet);
    color: #2a1450;
    display: grid;
    place-items: center;
    box-shadow: 0 8px 24px -8px rgba(120, 80, 220, 0.5);
    transition: transform 0.08s, box-shadow 0.15s;
    position: relative;
  }
  .tap:hover { transform: scale(1.04); }
  .tap:active { transform: scale(0.93); }
  .tap.done {
    background: var(--accent);
    color: #08322a;
    cursor: default;
  }
  .count {
    font-size: 44px;
    font-weight: 900;
    animation: pop 0.18s ease-out;
    transform-origin: center;
    line-height: 1;
  }
  @keyframes pop {
    0% { transform: scale(1.2); }
    100% { transform: scale(1); }
  }
  .of {
    font-size: 12px;
    margin-top: 4px;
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
