<script lang="ts">
  import { onMount } from "svelte";
  import { listen } from "@tauri-apps/api/event";
  import { getCurrentWindow, currentMonitor } from "@tauri-apps/api/window";
  import { LogicalSize, LogicalPosition } from "@tauri-apps/api/dpi";
  import {
    claudeState,
    currentMode,
    view,
    expression,
    pickRandomMode,
    modeMeta,
    modeOrder,
    BOT_NAME,
    invadersBestScore,
    dashBestScore,
    type Mode,
  } from "./lib/stores";
  import Robot from "./lib/Robot.svelte";
  import Cloud from "./lib/Cloud.svelte";
  import Sparkles from "./lib/Sparkles.svelte";
  import { play } from "./lib/sfx";

  import Breathe from "./lib/modes/Breathe.svelte";
  import Athkar from "./lib/modes/Athkar.svelte";
  import Move from "./lib/modes/Move.svelte";
  import Stretch from "./lib/modes/Stretch.svelte";
  import Face from "./lib/modes/Face.svelte";
  import Eyes from "./lib/modes/Eyes.svelte";
  import Tidy from "./lib/modes/Tidy.svelte";
  import Ideas from "./lib/modes/Ideas.svelte";
  import Invaders from "./lib/modes/Invaders.svelte";
  import Dash from "./lib/modes/Dash.svelte";

  let showSparkles = $state(false);
  let donePulse = $state(0);
  let attentionPulse = $state(0);
  let isHeld = $state(false);
  let isMini = $state(false);
  let heldFallback: ReturnType<typeof setTimeout> | undefined;

  type StatusKind = "thinking" | "input" | "done";
  let status = $state<{ kind: StatusKind; text: string } | null>(null);
  let statusTimer: ReturnType<typeof setTimeout> | undefined;
  function setStatus(kind: StatusKind, text: string, autoClearMs?: number) {
    status = { kind, text };
    if (statusTimer) clearTimeout(statusTimer);
    if (autoClearMs) {
      statusTimer = setTimeout(() => { status = null; }, autoClearMs);
    }
  }

  const FULL_W = 360;
  const FULL_H = 540;
  const MINI_W = 140;
  const MINI_H = 160;
  const EDGE_MARGIN = 24;
  const BOTTOM_MARGIN = 80; // leave room for dock

  type EventPayload = { event: "thinking" | "done" | "input" };

  onMount(() => {
    let unlisten: (() => void) | undefined;
    (async () => {
      unlisten = await listen<EventPayload>("claude-event", (e) => {
        const ev = e.payload?.event;
        if (ev === "thinking") {
          claudeState.set("thinking");
          if ($view === "sleeping") view.set("picker");
          setStatus("thinking", "thinking…");
          play("pop");
        } else if (ev === "input") {
          // Claude is waiting on you to approve a tool / answer a prompt
          setStatus("input", "needs you ✋");
          play("pop", 0.6);
          void getCurrentWindow().setFocus().catch(() => {});
        } else if (ev === "done") {
          claudeState.set("done");
          showSparkles = false;
          requestAnimationFrame(() => {
            showSparkles = true;
            donePulse++;
          });
          attentionPulse++;
          setStatus("done", "done ✨", 4000);
          play("sparkle", 0.7);
          void getCurrentWindow().setFocus().catch(() => {});
          setTimeout(() => (showSparkles = false), 1600);
          setTimeout(() => claudeState.set("idle"), 3200);
        }
      });
    })();

    // Release the held wobble when the user releases the mouse anywhere.
    const onUp = () => {
      isHeld = false;
      if (heldFallback) clearTimeout(heldFallback);
    };
    window.addEventListener("mouseup", onUp);

    return () => {
      unlisten?.();
      window.removeEventListener("mouseup", onUp);
      if (heldFallback) clearTimeout(heldFallback);
    };
  });

  function pickMode(m: Mode) {
    play("click");
    currentMode.set(m);
    view.set("mode");
  }

  function surpriseMe() {
    play("click");
    pickMode(pickRandomMode());
  }

  function backToPicker() {
    play("pop", 0.3);
    currentMode.set(null);
    view.set("picker");
  }

  function closeWindow() {
    void getCurrentWindow().hide();
  }

  // Shrink to a Fidgy-sized window in the bottom-right corner.
  async function minimize() {
    if (isMini) return;
    play("pop", 0.4);
    const win = getCurrentWindow();
    try {
      const monitor = await currentMonitor();
      if (monitor) {
        const scale = monitor.scaleFactor || 1;
        const screenW = monitor.size.width / scale;
        const screenH = monitor.size.height / scale;
        const x = Math.round(screenW - MINI_W - EDGE_MARGIN);
        const y = Math.round(screenH - MINI_H - BOTTOM_MARGIN);
        await win.setSize(new LogicalSize(MINI_W, MINI_H));
        await win.setPosition(new LogicalPosition(x, y));
      } else {
        await win.setSize(new LogicalSize(MINI_W, MINI_H));
      }
      isMini = true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : JSON.stringify(e);
      console.error("minimize failed:", msg);
    }
  }

  // Restore the full window, recentered.
  async function restore() {
    if (!isMini) return;
    play("pop", 0.4);
    const win = getCurrentWindow();
    try {
      const monitor = await currentMonitor();
      if (monitor) {
        const scale = monitor.scaleFactor || 1;
        const screenW = monitor.size.width / scale;
        const screenH = monitor.size.height / scale;
        const x = Math.round((screenW - FULL_W) / 2);
        const y = Math.round((screenH - FULL_H) / 2);
        await win.setSize(new LogicalSize(FULL_W, FULL_H));
        await win.setPosition(new LogicalPosition(x, y));
      } else {
        await win.setSize(new LogicalSize(FULL_W, FULL_H));
      }
      isMini = false;
    } catch (e) {
      const msg = e instanceof Error ? e.message : JSON.stringify(e);
      console.error("restore failed:", msg);
    }
  }

  function toggleMini() {
    if (isMini) restore();
    else minimize();
  }

  function onRobotClick() {
    if (isMini) restore();
  }

  // Click-and-hold the robot to drag the window. If the user is sleeping it
  // also wakes — clicks (no drag) still register because Tauri's
  // startDragging only consumes the mouse if the cursor moves.
  async function onRobotMouseDown(e: MouseEvent) {
    if (e.button !== 0) return;

    if ($view === "sleeping") {
      claudeState.set("thinking");
      view.set("picker");
      play("pop");
    }

    isHeld = true;
    if (heldFallback) clearTimeout(heldFallback);
    // mouseup might not fire during native drag — clear the visual after 1.5s
    heldFallback = setTimeout(() => { isHeld = false; }, 1500);

    try {
      await getCurrentWindow().startDragging();
    } catch {
      /* ignore — drag failed, hide visual */
      isHeld = false;
    }
  }
</script>

<div class="app-root" class:attention={attentionPulse > 0} class:mini={isMini}>
  {#key attentionPulse}
    <div class="pulse-ring"></div>
  {/key}

  {#if !isMini}
    <div class="drag-strip"></div>
    <button class="close-x" onclick={closeWindow} aria-label="hide">×</button>
  {/if}

  <div
    class="robot-wrap"
    class:held={isHeld}
    class:mini-bot={isMini}
    onmousedown={onRobotMouseDown}
    onclick={onRobotClick}
    role="presentation"
  >
    <Robot
      expression={isHeld ? "shocked" : $expression}
      size={isMini ? 100 : 104}
      onChestClick={toggleMini}
    />
    {#if showSparkles}
      {#key donePulse}
        <Sparkles count={26} />
      {/key}
    {/if}

    {#if status}
      {#key status.text + status.kind}
        <div class="status-chip status-{status.kind}">
          {status.text}
        </div>
      {/key}
    {/if}
  </div>

  {#if !isMini && $view === "sleeping"}
    <div class="hint muted">tap to wake {BOT_NAME}</div>
  {:else if !isMini && $view === "picker"}
    <div class="picker-actions">
      <button class="btn btn-primary" onclick={surpriseMe}>surprise me ✨</button>
      <span class="or-wrap">
        <svg
          class="brush"
          viewBox="0 0 110 32"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <!-- fractal-noise displacement = ragged paint edges -->
            <filter id="brush-rough" x="-8%" y="-20%" width="116%" height="140%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.07 0.85"
                numOctaves="2"
                seed="7"
                result="t"
              />
              <feDisplacementMap in="SourceGraphic" in2="t" scale="3.4" />
            </filter>
          </defs>

          <!-- main paint body, irregular ends -->
          <path
            d="M4,16 Q14,7 28,10 Q44,13 60,11 Q78,9 96,12 Q104,14 106,17 Q103,23 92,23 Q74,25 56,22 Q38,20 22,24 Q10,25 4,21 Q2,18 4,16 Z"
            fill="#ffe600"
            filter="url(#brush-rough)"
            opacity="0.92"
          />

          <!-- bristle streaks for that dragged-paint texture -->
          <path
            d="M8,12 Q40,10 70,12 T100,13"
            stroke="#fff58c"
            stroke-width="0.6"
            fill="none"
            opacity="0.6"
            filter="url(#brush-rough)"
          />
          <path
            d="M6,21 Q40,24 70,21 T102,22"
            stroke="#ffc700"
            stroke-width="0.7"
            fill="none"
            opacity="0.55"
            filter="url(#brush-rough)"
          />

          <!-- splatter dots + leading bristle drops -->
          <circle cx="2" cy="15" r="0.9" fill="#ffe600" opacity="0.7" />
          <circle cx="108" cy="19" r="0.8" fill="#ffe600" opacity="0.65" />
          <circle cx="100" cy="6" r="0.5" fill="#ffe600" opacity="0.5" />
          <circle cx="14" cy="26" r="0.6" fill="#ffe600" opacity="0.55" />
        </svg>
        <span class="or">or pick</span>
      </span>
    </div>

    <div class="clouds-grid">
      {#each modeOrder as m, i}
        {@const isGame = m === "invaders" || m === "dash"}
        {@const best = m === "invaders" ? $invadersBestScore : m === "dash" ? $dashBestScore : 0}
        <Cloud
          onclick={() => pickMode(m)}
          tint={modeMeta[m].tint}
          delay={i * 90}
          dark={isGame}
          big={isGame}
        >
          {#snippet children()}
            <span class="emoji">{modeMeta[m].emoji}</span>
            <span>{modeMeta[m].label}</span>
            {#if isGame && best > 0}
              <span class="best">best {best}</span>
            {/if}
          {/snippet}
        </Cloud>
      {/each}
    </div>
  {:else if !isMini && $view === "mode" && $currentMode}
    <div class="panel">
      <div class="panel-head">
        <button class="panel-back" onclick={backToPicker}>← back</button>
        <div class="panel-title">
          {modeMeta[$currentMode].emoji}
          {modeMeta[$currentMode].label}
        </div>
        <span style="width: 38px"></span>
      </div>
      {#if $currentMode === "breathe"}<Breathe />
      {:else if $currentMode === "athkar"}<Athkar />
      {:else if $currentMode === "move"}<Move />
      {:else if $currentMode === "stretch"}<Stretch />
      {:else if $currentMode === "face"}<Face />
      {:else if $currentMode === "eyes"}<Eyes />
      {:else if $currentMode === "tidy"}<Tidy />
      {:else if $currentMode === "ideas"}<Ideas />
      {:else if $currentMode === "invaders"}<Invaders />
      {:else if $currentMode === "dash"}<Dash />
      {/if}
    </div>
  {/if}
</div>

<style>
  .app-root {
    position: relative;
  }
  /* in mini mode, center the robot in the small window with no padding */
  .app-root.mini {
    padding: 0;
    align-items: center;
    justify-content: center;
  }
  .robot-wrap.mini-bot {
    cursor: pointer;
  }

  .pulse-ring {
    position: absolute;
    inset: 0;
    border-radius: var(--radius);
    pointer-events: none;
    box-shadow: 0 0 0 0 rgba(92, 214, 192, 0.55);
    animation: pulse-ring 1.4s ease-out forwards;
    z-index: 0;
  }
  @keyframes pulse-ring {
    0%   { box-shadow: 0 0 0 0 rgba(92, 214, 192, 0.55); }
    60%  { box-shadow: 0 0 0 28px rgba(92, 214, 192, 0); }
    100% { box-shadow: 0 0 0 28px rgba(92, 214, 192, 0); }
  }

  .robot-wrap {
    position: relative;
    width: 110px;
    height: 130px;
    cursor: grab;
    display: grid;
    place-items: center;
    overflow: visible;
    transform-origin: 50% 4px;     /* swing pivot near the antenna tip */
    transition: transform 0.18s ease;
  }
  .robot-wrap:active { cursor: grabbing; }

  /* held = user is pressing on the robot — wobble like dangling from antenna,
     and pause the idle bob so they don't fight */
  .robot-wrap.held {
    animation: held-swing 0.55s ease-in-out infinite;
  }
  .robot-wrap.held :global(.robot) {
    animation: none;
  }
  @keyframes held-swing {
    0%   { transform: rotate(-7deg); }
    50%  { transform: rotate(7deg); }
    100% { transform: rotate(-7deg); }
  }

  .robot-wrap :global(.sparkles) {
    overflow: visible;
  }

  /* status chip pinned to the right of Fidgy */
  .status-chip {
    position: absolute;
    top: 30px;
    left: calc(100% + 6px);
    padding: 5px 10px;
    border-radius: 14px;
    font-size: 11px;
    font-weight: 800;
    white-space: nowrap;
    box-shadow: 0 4px 14px -6px rgba(40, 50, 80, 0.25);
    animation: chip-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
    pointer-events: none;
    z-index: 5;
  }
  .status-thinking {
    background: rgba(0, 0, 0, 0.06);
    color: var(--muted);
  }
  .status-input {
    background: #ffe98c;
    color: #5a4810;
    animation: chip-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
               chip-bounce 1.2s ease-in-out infinite 0.4s;
  }
  .status-done {
    background: var(--accent);
    color: #08322a;
  }
  @keyframes chip-in {
    0%   { opacity: 0; transform: translateX(-6px) scale(0.85); }
    100% { opacity: 1; transform: translateX(0) scale(1); }
  }
  @keyframes chip-bounce {
    0%, 100% { transform: translateY(0); }
    50%      { transform: translateY(-3px); }
  }

  .speech {
    font-size: 14px;
    font-weight: 800;
  }
  .hint {
    margin-top: 6px;
    font-size: 11px;
    text-align: center;
  }
  .picker-actions {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 4px;
  }
  .or-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
  }
  .brush {
    position: absolute;
    inset: -2px -4px;
    width: calc(100% + 8px);
    height: calc(100% + 4px);
    z-index: 0;
    pointer-events: none;
  }
  .or {
    position: relative;
    z-index: 1;
    font-size: 12px;
    font-weight: 800;
    color: var(--text);
  }
  .clouds-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    width: 100%;
    margin-top: 4px;
  }
  /* both games (last two children) take full width */
  .clouds-grid > *:nth-last-child(1),
  .clouds-grid > *:nth-last-child(2) {
    grid-column: span 2;
  }
  .emoji {
    font-size: 16px;
  }
  .best {
    margin-left: 6px;
    font-size: 11px;
    font-weight: 700;
    opacity: 0.8;
    letter-spacing: 0.4px;
  }
</style>
