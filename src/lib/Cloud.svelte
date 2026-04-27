<script lang="ts">
  interface Props {
    children?: any;
    onclick?: () => void;
    tint?: string;
    delay?: number;
    big?: boolean;
    dark?: boolean;
  }
  let { children, onclick, tint = "#ffffff", delay = 0, big = false, dark = false }: Props = $props();
</script>

<button
  class="cloud"
  class:big
  class:dark
  style:--tint={tint}
  style:animation-delay="{delay}ms"
  onclick={onclick}
>
  <span class="cloud-bg"></span>
  <span class="cloud-content">
    {@render children?.()}
  </span>
</button>

<style>
  .cloud {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 12px 14px;
    color: var(--text);
    font-weight: 800;
    font-size: 13px;
    border-radius: 999px;
    background: transparent;
    animation: cloud-bob 3.8s ease-in-out infinite;
    transition: transform 0.12s ease;
    will-change: transform;
  }
  .cloud:hover { transform: translateY(-2px) scale(1.04); }
  .cloud:active { transform: scale(0.96); }

  .cloud.big {
    padding: 16px 20px;
    font-size: 14px;
  }

  /* dark-tinted clouds (e.g. invaders): flip text to white */
  .cloud.dark { color: #fff; }
  .cloud.dark .cloud-bg {
    border-color: rgba(255, 255, 255, 0.08);
    box-shadow:
      0 6px 18px -6px rgba(40, 50, 80, 0.35),
      inset 0 -3px 0 rgba(255, 255, 255, 0.05);
  }

  .cloud-bg {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--tint);
    box-shadow:
      0 6px 18px -6px rgba(40, 50, 80, 0.18),
      inset 0 -3px 0 rgba(0, 0, 0, 0.04);
    border: 1.5px solid rgba(40, 50, 80, 0.06);
  }

  .cloud-content {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  @keyframes cloud-bob {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-4px); }
  }
</style>
