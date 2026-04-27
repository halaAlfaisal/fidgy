<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { play } from "../sfx";
  import { dashBestScore, recordDashScore } from "../stores";

  // Endless runner: Fidgy auto-runs to the right; obstacles scroll left.
  // Space / ↑ : jump · ↓ (hold) : kneel under birds · Space again : restart
  // Score grows over time, speed ramps up. Best score persists.

  const VB_W = 280;
  const VB_H = 200;
  const GROUND_Y = 160;
  const FIDGY_X = 28;
  const FIDGY_W = 22;
  const FIDGY_H = 28;
  const FIDGY_KNEEL_H = 16;
  const FIDGY_KNEEL_W = 28;
  const GRAVITY = 0.65;
  const JUMP_VEL = -11.5;
  const BIRD_Y = GROUND_Y - 36;

  type Obstacle = {
    x: number;
    type: "cactus" | "bird";
    w: number;
    h: number;
    y: number;
  };

  const MUTE_KEY = "fidgy-dash-muted";
  function loadMuted(): boolean {
    try { return localStorage.getItem(MUTE_KEY) === "1"; }
    catch { return false; }
  }
  function saveMuted(v: boolean) {
    try { localStorage.setItem(MUTE_KEY, v ? "1" : "0"); } catch { /* ignore */ }
  }
  let muted = $state(loadMuted());
  function toggleMute() { muted = !muted; saveMuted(muted); }
  function sfx(name: "click" | "pop" | "chime" | "sparkle", vol: number) {
    if (!muted) play(name, vol);
  }

  let fidgyY = $state(GROUND_Y - FIDGY_H);
  let fidgyVY = $state(0);
  let onGround = $state(true);
  let kneeling = $state(false);
  let obstacles = $state<Obstacle[]>([]);
  let score = $state(0);
  let speed = $state(3);
  let gameState = $state<"playing" | "over">("playing");

  // running animation: alternates leg position per frame group
  let runFrame = $state(0);

  function jump() {
    if (gameState !== "playing") return;
    if (onGround && !kneeling) {
      fidgyVY = JUMP_VEL;
      onGround = false;
      sfx("pop", 0.3);
    }
  }

  function setKneel(down: boolean) {
    if (gameState !== "playing") return;
    if (down && onGround) {
      kneeling = true;
      fidgyY = GROUND_Y - FIDGY_KNEEL_H;
    } else if (!down && kneeling) {
      kneeling = false;
      fidgyY = GROUND_Y - FIDGY_H;
    }
  }

  function spawnObstacle() {
    // bias toward cactus; birds appear more often as score climbs
    const birdChance = Math.min(0.45, 0.15 + score / 600);
    const isBird = Math.random() < birdChance;
    if (isBird) {
      obstacles = [
        ...obstacles,
        { x: VB_W + 20, type: "bird", w: 18, h: 12, y: BIRD_Y },
      ];
    } else {
      // cactus heights vary
      const heights = [16, 22, 30];
      const h = heights[Math.floor(Math.random() * heights.length)];
      obstacles = [
        ...obstacles,
        { x: VB_W + 20, type: "cactus", w: 12, h, y: GROUND_Y - h },
      ];
    }
  }

  function restart() {
    fidgyY = GROUND_Y - FIDGY_H;
    fidgyVY = 0;
    onGround = true;
    kneeling = false;
    obstacles = [];
    score = 0;
    speed = 3;
    gameState = "playing";
    lastSpawnAt = 0;
    scoreAcc = 0;
  }

  let raf = 0;
  let stopped = false;
  let lastSpawnAt = 0;
  let scoreAcc = 0;

  function tick(t: number) {
    if (stopped) return;

    if (gameState === "playing") {
      // physics
      if (!onGround) {
        fidgyVY += GRAVITY;
        fidgyY += fidgyVY;
        if (fidgyY >= GROUND_Y - FIDGY_H) {
          fidgyY = GROUND_Y - FIDGY_H;
          fidgyVY = 0;
          onGround = true;
        }
      }

      // scroll obstacles
      obstacles = obstacles
        .map((o) => ({ ...o, x: o.x - speed }))
        .filter((o) => o.x + o.w > -20);

      // spawn
      const minGap = Math.max(700, 1300 - score * 1.5);
      if (t - lastSpawnAt > minGap + Math.random() * 600) {
        spawnObstacle();
        lastSpawnAt = t;
      }

      // score
      scoreAcc += 1;
      if (scoreAcc >= 6) {
        scoreAcc = 0;
        score += 1;
        if (score > 0 && score % 100 === 0) sfx("sparkle", 0.4);
      }

      // speed ramps up
      speed = Math.min(8.5, 3 + score / 80);

      // running animation tick
      runFrame = Math.floor(t / 100) % 2;

      // collision (AABB with current Fidgy bbox)
      const fW = kneeling ? FIDGY_KNEEL_W : FIDGY_W;
      const fH = kneeling ? FIDGY_KNEEL_H : FIDGY_H;
      const fx1 = FIDGY_X + 2;
      const fx2 = FIDGY_X + fW - 2;
      const fy1 = fidgyY + 2;
      const fy2 = fidgyY + fH - 2;
      for (const o of obstacles) {
        const ox1 = o.x + 1;
        const ox2 = o.x + o.w - 1;
        const oy1 = o.y;
        const oy2 = o.y + o.h;
        if (fx1 < ox2 && fx2 > ox1 && fy1 < oy2 && fy2 > oy1) {
          gameState = "over";
          recordDashScore(score);
          sfx("chime", 0.4);
          break;
        }
      }
    }

    raf = requestAnimationFrame(tick);
  }

  onMount(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === " " || e.code === "Space" || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        if (gameState === "over") restart();
        else jump();
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        setKneel(true);
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        setKneel(false);
      }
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
</script>

<div class="dash">
  <div class="hud">
    <span class="score">
      score {score}
      {#if $dashBestScore > 0}<span class="best-inline">best {$dashBestScore}</span>{/if}
    </span>
    <span class="hud-right">
      {#if gameState === "over"}<span class="status lose">crashed 💥</span>
      {:else}<span class="status muted-text">space ↑ ↓</span>{/if}
      <button
        class="mute"
        onclick={toggleMute}
        aria-label={muted ? "unmute" : "mute"}
      >{muted ? "🔇" : "🔊"}</button>
    </span>
  </div>

  <div class="stage-frame">
    <svg viewBox="0 0 {VB_W} {VB_H}" class="canvas" aria-hidden="true">
      <rect width={VB_W} height={VB_H} fill="#fafbfd" rx="12" />

      <!-- distant ground texture (dots scrolling) -->
      <g fill="rgba(40,50,80,0.10)">
        {#each Array(6) as _, k}
          {@const dx = ((k * 60) - (Date.now() / 30) * (speed / 3)) % VB_W}
          <circle cx={(dx + VB_W) % VB_W} cy={GROUND_Y + 6} r="1" />
        {/each}
      </g>

      <!-- ground line -->
      <line x1="0" y1={GROUND_Y} x2={VB_W} y2={GROUND_Y} stroke="#1f2330" stroke-width="1.5" />

      <!-- Fidgy -->
      {#if !kneeling}
        <g transform="translate({FIDGY_X} {fidgyY})">
          <!-- body -->
          <rect x="1" width={FIDGY_W} height={FIDGY_H - 5} rx="4" fill="#fefefe" stroke="#d8dde4" stroke-width="1" />
          <!-- face screen -->
          <rect x="4" y="6" width={FIDGY_W - 6} height="9" rx="2" fill="#1f2330" />
          <!-- eyes -->
          <circle cx="8" cy="10.5" r="1.5" fill="#4ec8b0" />
          <circle cx={FIDGY_W - 5} cy="10.5" r="1.5" fill="#4ec8b0" />
          <!-- legs (animated) -->
          {#if onGround}
            {#if runFrame === 0}
              <rect x="3" y={FIDGY_H - 5} width="5" height="5" fill="#fefefe" stroke="#d8dde4" />
              <rect x={FIDGY_W - 7} y={FIDGY_H - 3} width="5" height="3" fill="#fefefe" stroke="#d8dde4" />
            {:else}
              <rect x="3" y={FIDGY_H - 3} width="5" height="3" fill="#fefefe" stroke="#d8dde4" />
              <rect x={FIDGY_W - 7} y={FIDGY_H - 5} width="5" height="5" fill="#fefefe" stroke="#d8dde4" />
            {/if}
          {:else}
            <!-- jumping: legs tucked -->
            <rect x="4" y={FIDGY_H - 4} width="4" height="4" fill="#fefefe" stroke="#d8dde4" />
            <rect x={FIDGY_W - 7} y={FIDGY_H - 4} width="4" height="4" fill="#fefefe" stroke="#d8dde4" />
          {/if}
          <!-- antenna -->
          <line x1={FIDGY_W / 2} y1="-3" x2={FIDGY_W / 2} y2="2" stroke="#cfd5dd" stroke-width="1.2" />
          <circle cx={FIDGY_W / 2} cy="-3" r="1.4" fill="#5cd6c0" />
        </g>
      {:else}
        <!-- kneeling: wider, shorter -->
        <g transform="translate({FIDGY_X - 3} {fidgyY})">
          <rect x="1" width={FIDGY_KNEEL_W} height={FIDGY_KNEEL_H} rx="4" fill="#fefefe" stroke="#d8dde4" />
          <rect x="4" y="3" width={FIDGY_KNEEL_W - 6} height="7" rx="2" fill="#1f2330" />
          <circle cx="8" cy="6.5" r="1.4" fill="#4ec8b0" />
          <circle cx={FIDGY_KNEEL_W - 5} cy="6.5" r="1.4" fill="#4ec8b0" />
        </g>
      {/if}

      <!-- Obstacles -->
      {#each obstacles as o, i (i)}
        {#if o.type === "cactus"}
          <g transform="translate({o.x} {o.y})">
            <rect width={o.w} height={o.h} fill="#3eb59f" rx="2" />
            <rect x="-3" y={o.h * 0.35} width="3" height="6" fill="#3eb59f" rx="1" />
            <rect x={o.w} y={o.h * 0.55} width="3" height="6" fill="#3eb59f" rx="1" />
          </g>
        {:else}
          <g transform="translate({o.x} {o.y})">
            <ellipse cx={o.w / 2} cy={o.h / 2} rx={o.w / 2} ry={o.h / 2} fill="#1f2330" />
            <!-- wing flap with runFrame -->
            {#if runFrame === 0}
              <path d="M{o.w * 0.2},{o.h * 0.5} q{o.w * 0.3},-6 {o.w * 0.6},0" stroke="#1f2330" stroke-width="2" fill="none" stroke-linecap="round" />
            {:else}
              <path d="M{o.w * 0.2},{o.h * 0.5} q{o.w * 0.3},6 {o.w * 0.6},0" stroke="#1f2330" stroke-width="2" fill="none" stroke-linecap="round" />
            {/if}
            <circle cx={o.w * 0.7} cy={o.h * 0.4} r="1" fill="#fff" />
          </g>
        {/if}
      {/each}

      {#if gameState === "over"}
        <g>
          <rect x={VB_W / 2 - 60} y={VB_H / 2 - 22} width="120" height="44" rx="8" fill="rgba(255,255,255,0.85)" />
          <text x={VB_W / 2} y={VB_H / 2 - 4} text-anchor="middle" font-size="14" font-weight="900" fill="#ff6c9e">crashed</text>
          <text x={VB_W / 2} y={VB_H / 2 + 12} text-anchor="middle" font-size="9.5" font-weight="700" fill="#7a8290">space to retry</text>
        </g>
      {/if}
    </svg>
  </div>

  <div class="ctrls">
    {#if gameState === "playing"}
      <button
        class="touch-btn"
        onpointerdown={() => setKneel(true)}
        onpointerup={() => setKneel(false)}
        onpointerleave={() => setKneel(false)}
        aria-label="kneel"
      >▼</button>
      <button class="touch-btn fire" onclick={jump} aria-label="jump">▲</button>
    {:else}
      <button class="btn btn-primary" onclick={restart}>play again</button>
    {/if}
  </div>
</div>

<style>
  .dash {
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
  .hud-right { display: inline-flex; align-items: center; gap: 6px; }
  .status { font-size: 11px; letter-spacing: 0.6px; }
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
    max-height: 280px;
    display: block;
  }

  .ctrls {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
  .touch-btn {
    width: 64px;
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
