<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { play } from "../sfx";
  import { celebrate, invadersBestScore, recordInvadersScore } from "../stores";

  // Tiny Space-Invaders. ←/→ to move, space to shoot. Win by clearing the
  // wave; the next stage spawns automatically with faster aliens that start
  // closer to the player line. Lose if any alien reaches the player.
  // Mute toggle silences only this mode's SFX (Claude-event sounds still play).

  const VB_W = 280;
  const VB_H = 360;
  const PLAYER_W = 26;
  const PLAYER_H = 14;
  const ALIEN_W = 18;
  const ALIEN_H = 14;
  const BULLET_W = 3;
  const BULLET_H = 9;
  const PLAYER_Y = VB_H - 28;

  const ROWS = 3;
  const COLS = 6;
  const ALIEN_GAP_X = 14;
  const ALIEN_GAP_Y = 10;
  const FORMATION_W = COLS * ALIEN_W + (COLS - 1) * ALIEN_GAP_X;

  type Alien = { x: number; y: number; alive: boolean; kind: 0 | 1 | 2 };
  type Bullet = { x: number; y: number };

  const MUTE_KEY = "fidgy-invaders-muted";
  function loadMuted(): boolean {
    try { return localStorage.getItem(MUTE_KEY) === "1"; }
    catch { return false; }
  }
  function saveMuted(v: boolean) {
    try { localStorage.setItem(MUTE_KEY, v ? "1" : "0"); } catch { /* ignore */ }
  }

  let muted = $state(loadMuted());
  function toggleMute() {
    muted = !muted;
    saveMuted(muted);
  }
  function sfx(name: "click" | "pop" | "chime" | "sparkle", vol: number) {
    if (!muted) play(name, vol);
  }

  let stage = $state(1);
  let playerX = $state((VB_W - PLAYER_W) / 2);
  let bullets = $state<Bullet[]>([]);
  let aliens = $state<Alien[]>([]);
  let alienDir = $state(1);
  let alienSpeed = $state(0.35);
  let alienDrop = $state(10);
  let score = $state(0);
  let gameState = $state<"playing" | "won" | "lost">("playing");

  // Difficulty scaling per stage:
  //   - faster initial side-to-side speed
  //   - bigger drop on edge bounce
  //   - aliens start closer to the player
  function difficultyFor(s: number) {
    return {
      baseSpeed: 0.35 + (s - 1) * 0.18,
      drop: 10 + (s - 1) * 2,
      startY: Math.max(18, 28 - (s - 1) * 3),
    };
  }

  function spawn(forStage: number, resetScore: boolean) {
    stage = forStage;
    if (resetScore) score = 0;
    const d = difficultyFor(forStage);
    const startX = (VB_W - FORMATION_W) / 2;
    const arr: Alien[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        arr.push({
          x: startX + c * (ALIEN_W + ALIEN_GAP_X),
          y: d.startY + r * (ALIEN_H + ALIEN_GAP_Y),
          alive: true,
          kind: r as 0 | 1 | 2,
        });
      }
    }
    aliens = arr;
    bullets = [];
    playerX = (VB_W - PLAYER_W) / 2;
    alienDir = 1;
    alienSpeed = d.baseSpeed;
    alienDrop = d.drop;
    gameState = "playing";
  }

  const keys = new Set<string>();
  let raf = 0;
  let stopped = false;
  let lastShotAt = 0;

  function shoot() {
    if (gameState !== "playing") return;
    const now = performance.now();
    if (now - lastShotAt < 220) return;
    lastShotAt = now;
    bullets = [
      ...bullets,
      { x: playerX + PLAYER_W / 2, y: PLAYER_Y - BULLET_H },
    ];
    sfx("click", 0.25);
  }

  function tick() {
    if (stopped) return;

    if (gameState === "playing") {
      // player move
      const speed = 3.2;
      if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A"))
        playerX = Math.max(0, playerX - speed);
      if (keys.has("ArrowRight") || keys.has("d") || keys.has("D"))
        playerX = Math.min(VB_W - PLAYER_W, playerX + speed);

      // bullets up
      bullets = bullets
        .map((b) => ({ ...b, y: b.y - 6 }))
        .filter((b) => b.y > -BULLET_H);

      // aliens horizontal
      let hitEdge = false;
      const moved = aliens.map((a) => {
        if (!a.alive) return a;
        const nx = a.x + alienDir * alienSpeed;
        if (nx < 4 || nx > VB_W - ALIEN_W - 4) hitEdge = true;
        return { ...a, x: nx };
      });
      if (hitEdge) {
        alienDir = -alienDir;
        for (const a of moved) if (a.alive) a.y += alienDrop;
      }
      aliens = moved;

      // bullet ↔ alien collisions
      const stillBullets: Bullet[] = [];
      for (const b of bullets) {
        let hit = false;
        for (const a of aliens) {
          if (
            a.alive &&
            b.x > a.x &&
            b.x < a.x + ALIEN_W &&
            b.y < a.y + ALIEN_H &&
            b.y > a.y - 4
          ) {
            a.alive = false;
            score += 10;
            recordInvadersScore(score);
            alienSpeed = Math.min(2.2, alienSpeed + 0.045);
            hit = true;
            sfx("pop", 0.35);
            break;
          }
        }
        if (!hit) stillBullets.push(b);
      }
      bullets = stillBullets;

      // win → advance stage after a brief celebration
      if (aliens.every((a) => !a.alive)) {
        gameState = "won";
        celebrate();
        sfx("sparkle", 0.6);
        setTimeout(() => {
          if (!stopped && gameState === "won") spawn(stage + 1, false);
        }, 1500);
      }

      // lose
      if (aliens.some((a) => a.alive && a.y + ALIEN_H >= PLAYER_Y - 4)) {
        gameState = "lost";
        sfx("chime", 0.3);
      }
    }

    raf = requestAnimationFrame(tick);
  }

  onMount(() => {
    spawn(1, true);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        shoot();
        return;
      }
      keys.add(e.key);
      if (e.key.startsWith("Arrow")) e.preventDefault();
    }
    function onKeyUp(e: KeyboardEvent) {
      keys.delete(e.key);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  });

  onDestroy(() => {
    stopped = true;
    if (raf) cancelAnimationFrame(raf);
  });

  function pressLeft(down: boolean) {
    if (down) keys.add("ArrowLeft");
    else keys.delete("ArrowLeft");
  }
  function pressRight(down: boolean) {
    if (down) keys.add("ArrowRight");
    else keys.delete("ArrowRight");
  }
</script>

<div class="invaders">
  <div class="hud">
    <span class="score">
      stage {stage} · {score}
      {#if $invadersBestScore > 0}
        <span class="best-inline">best {$invadersBestScore}</span>
      {/if}
    </span>
    <span class="hud-right">
      {#if gameState === "won"}<span class="status win">stage cleared ✨</span>
      {:else if gameState === "lost"}<span class="status lose">they got you 💥</span>
      {:else}<span class="status muted-text">←/→ space</span>
      {/if}
      <button
        class="mute"
        onclick={toggleMute}
        aria-label={muted ? "unmute" : "mute"}
      >{muted ? "🔇" : "🔊"}</button>
    </span>
  </div>

  <div class="stage-frame">
    <svg viewBox="0 0 {VB_W} {VB_H}" class="canvas" aria-hidden="true">
      <rect width={VB_W} height={VB_H} fill="#0e1316" rx="12" />

      <!-- starfield -->
      <g fill="rgba(255,255,255,0.18)">
        <circle cx="20" cy="40" r="0.8" />
        <circle cx="60" cy="80" r="0.6" />
        <circle cx="120" cy="20" r="0.9" />
        <circle cx="180" cy="100" r="0.7" />
        <circle cx="240" cy="60" r="0.8" />
        <circle cx="40" cy="160" r="0.6" />
        <circle cx="200" cy="200" r="0.7" />
        <circle cx="100" cy="280" r="0.5" />
        <circle cx="260" cy="320" r="0.7" />
      </g>

      <!-- aliens -->
      {#each aliens as a, i (i)}
        {#if a.alive}
          <g transform="translate({a.x} {a.y})">
            {#if a.kind === 0}
              <rect width={ALIEN_W} height={ALIEN_H} rx="3" fill="#ff8fb1" />
              <circle cx="5" cy="6" r="1.6" fill="#1f2330" />
              <circle cx={ALIEN_W - 5} cy="6" r="1.6" fill="#1f2330" />
              <rect x="3" y={ALIEN_H - 3} width={ALIEN_W - 6} height="2" fill="#1f2330" opacity="0.4" />
            {:else if a.kind === 1}
              <rect width={ALIEN_W} height={ALIEN_H} rx="3" fill="#ffe98c" />
              <circle cx="5" cy="6" r="1.6" fill="#1f2330" />
              <circle cx={ALIEN_W - 5} cy="6" r="1.6" fill="#1f2330" />
              <path d="M3,{ALIEN_H - 2} L{ALIEN_W - 3},{ALIEN_H - 2}" stroke="#1f2330" stroke-width="1.4" />
            {:else}
              <rect width={ALIEN_W} height={ALIEN_H} rx="3" fill="#5cd6c0" />
              <circle cx="5" cy="6" r="1.6" fill="#1f2330" />
              <circle cx={ALIEN_W - 5} cy="6" r="1.6" fill="#1f2330" />
              <path d="M2,{ALIEN_H - 2} q3,-3 6,0 t6,0 t6,0" stroke="#1f2330" stroke-width="1.2" fill="none" />
            {/if}
          </g>
        {/if}
      {/each}

      <!-- bullets -->
      {#each bullets as b, i (i)}
        <rect
          x={b.x - BULLET_W / 2}
          y={b.y}
          width={BULLET_W}
          height={BULLET_H}
          fill="#ffe98c"
          rx="1"
        />
      {/each}

      <!-- player ship -->
      {#if gameState !== "lost"}
        <g transform="translate({playerX} {PLAYER_Y})">
          <polygon
            points="{PLAYER_W / 2},-2 {PLAYER_W},{PLAYER_H} 0,{PLAYER_H}"
            fill="#5cd6c0"
          />
          <rect x="2" y={PLAYER_H - 4} width={PLAYER_W - 4} height="3" fill="#3eb59f" />
        </g>
      {/if}
    </svg>
  </div>

  <div class="ctrls">
    {#if gameState === "playing" || gameState === "won"}
      <button
        class="touch-btn"
        onpointerdown={() => pressLeft(true)}
        onpointerup={() => pressLeft(false)}
        onpointerleave={() => pressLeft(false)}
        aria-label="left"
      >◀</button>
      <button class="touch-btn fire" onclick={shoot} aria-label="fire">🔥</button>
      <button
        class="touch-btn"
        onpointerdown={() => pressRight(true)}
        onpointerup={() => pressRight(false)}
        onpointerleave={() => pressRight(false)}
        aria-label="right"
      >▶</button>
    {:else}
      <button class="btn btn-primary" onclick={() => spawn(1, true)}>play again</button>
    {/if}
  </div>
</div>

<style>
  .invaders {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    min-height: 0;
  }
  .hud {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.4px;
  }
  .score { color: var(--text); }
  .best-inline {
    margin-left: 6px;
    color: var(--muted);
    font-weight: 700;
    font-size: 10px;
  }
  .hud-right {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .status {
    font-size: 11px;
    letter-spacing: 0.6px;
  }
  .status.win  { color: var(--accent); }
  .status.lose { color: #ff6c9e; }
  .status.muted-text { color: var(--muted); }

  .mute {
    background: rgba(0, 0, 0, 0.05);
    border-radius: 8px;
    padding: 2px 6px;
    font-size: 13px;
    line-height: 1;
    cursor: pointer;
  }
  .mute:hover { background: rgba(0, 0, 0, 0.10); }

  .stage-frame {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
  }
  .canvas {
    width: 100%;
    height: 100%;
    max-height: 320px;
    display: block;
  }

  .ctrls {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
  .touch-btn {
    width: 48px;
    height: 36px;
    border-radius: 12px;
    background: #f3f5f8;
    color: var(--text);
    font-size: 14px;
    font-weight: 800;
    user-select: none;
    transition: background 0.1s, transform 0.08s;
  }
  .touch-btn:active { background: #e2e7ee; transform: scale(0.94); }
  .touch-btn.fire {
    background: var(--accent);
    color: #08322a;
  }
  .touch-btn.fire:active { background: #4dc6b0; }
</style>
