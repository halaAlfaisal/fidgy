<script lang="ts">
  import BreathePolygons from "./BreathePolygons.svelte";
  import BreatheCircle from "./BreatheCircle.svelte";
  import { play } from "../sfx";

  type Style = "polygons" | "circle";
  // polygons is the default — circle is opt-in via the toggle
  let style = $state<Style>("polygons");

  function pick(s: Style) {
    if (s === style) return;
    play("click", 0.3);
    style = s;
  }
</script>

<div class="breathe-root">
  <div class="anim-slot">
    {#if style === "polygons"}
      <BreathePolygons />
    {:else}
      <BreatheCircle />
    {/if}
  </div>

  <div class="toggle">
    <button
      class:active={style === "polygons"}
      onclick={() => pick("polygons")}
    >polygons</button>
    <button
      class:active={style === "circle"}
      onclick={() => pick("circle")}
    >circle</button>
  </div>
</div>

<style>
  .breathe-root {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
    width: 100%;
    min-height: 0;
  }
  .anim-slot {
    flex: 1;
    display: flex;
    min-height: 0;
  }

  .toggle {
    display: inline-flex;
    align-self: center;
    background: #f3f5f8;
    border-radius: 999px;
    padding: 3px;
    gap: 2px;
  }
  .toggle button {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.5px;
    text-transform: lowercase;
    padding: 6px 14px;
    border-radius: 999px;
    color: var(--muted);
    transition: background 0.18s, color 0.18s;
  }
  .toggle button.active {
    background: #fff;
    color: var(--text);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  }
  .toggle button:hover:not(.active) {
    color: var(--text);
  }
</style>
