<script lang="ts">
  interface Props { count?: number; }
  let { count = 16 }: Props = $props();

  const particles = $derived(
    Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 60 + Math.random() * 80;
      return {
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist,
        size: 4 + Math.random() * 6,
        delay: Math.random() * 200,
        duration: 700 + Math.random() * 400,
        hue: ["#ffe98c", "#5cd6c0", "#ffb482", "#ff8fb1", "#b69cff"][i % 5],
      };
    })
  );
</script>

<div class="sparkles" aria-hidden="true">
  {#each particles as p}
    <span
      class="spark"
      style:--tx="{p.tx}px"
      style:--ty="{p.ty}px"
      style:--size="{p.size}px"
      style:--delay="{p.delay}ms"
      style:--duration="{p.duration}ms"
      style:--hue={p.hue}
    ></span>
  {/each}
</div>

<style>
  .sparkles {
    position: absolute;
    inset: 0;
    pointer-events: none;
    display: grid;
    place-items: center;
    z-index: 4;
  }
  .spark {
    position: absolute;
    width: var(--size);
    height: var(--size);
    background: var(--hue);
    border-radius: 50%;
    box-shadow: 0 0 8px var(--hue);
    opacity: 0;
    transform: translate(0, 0) scale(0);
    animation: burst var(--duration) ease-out var(--delay) forwards;
  }
  @keyframes burst {
    0%   { opacity: 0; transform: translate(0, 0) scale(0); }
    20%  { opacity: 1; transform: translate(calc(var(--tx) * 0.4), calc(var(--ty) * 0.4)) scale(1.2); }
    100% { opacity: 0; transform: translate(var(--tx), var(--ty)) scale(0.4); }
  }
</style>
