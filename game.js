(() => {
  "use strict";

  // =========================================================================
  // CONSTANTS & DIRECTIONS
  // =========================================================================
  const COLS = 12;
  const ROWS = 8;
  const TILE = 80; // 960 x 640 canvas
  const DIRS = [
    { dx: 1, dy: 0 },  // 0: Right
    { dx: 0, dy: 1 },  // 1: Down
    { dx: -1, dy: 0 }, // 2: Left
    { dx: 0, dy: -1 }  // 3: Up
  ];

  // Reflection table: REFLECT[mirror.rot][incomingDir] -> outgoingDir or -1 (dark backing)
  // rot 0: '/' shiny Top-Left     -> Right->Up, Down->Left
  // rot 1: '\' shiny Top-Right    -> Down->Right, Left->Up
  // rot 2: '/' shiny Bottom-Right -> Left->Down, Up->Right
  // rot 3: '\' shiny Bottom-Left  -> Up->Left, Right->Down
  const REFLECT = [
    [3, 2, -1, -1],
    [-1, 0, 3, -1],
    [-1, -1, 1, 0],
    [1, -1, -1, 2]
  ];

  // =========================================================================
  // LEVEL DEFINITIONS (4 Verified Solvable Levels)
  // =========================================================================
  const LEVELS = [
    {
      id: 1,
      name: "Level 1: Calibration Chamber",
      hint: "Low-hazard training • Click mirrors to rotate 90° and hit targets 1 → 2 in order",
      timeLimit: 0, // 0 = Practice / Unlimited
      emitter: { x: 1, y: 6, dir: 0 },
      targets: [
        { x: 4, y: 6, order: 1 },
        { x: 3, y: 4, order: 2 }
      ],
      mirrors: [
        { x: 9, y: 6, rot: 2 }, // sol: 0
        { x: 9, y: 1, rot: 0 }, // sol: 3
        { x: 3, y: 1, rot: 1 }  // sol: 2
      ],
      walls: [
        { x: 5, y: 3 }, { x: 6, y: 3 }, { x: 6, y: 4 }
      ],
      hazards: [],
      shifters: []
    },
    {
      id: 2,
      name: "Level 2: Shifting Corridor",
      hint: "Watch the sliding security gates • Route the beam through targets 1 → 2 → 3 before time runs out!",
      timeLimit: 45,
      emitter: { x: 0, y: 1, dir: 0 },
      targets: [
        { x: 2, y: 1, order: 1 },
        { x: 6, y: 5, order: 2 },
        { x: 6, y: 2, order: 3 }
      ],
      mirrors: [
        { x: 4, y: 1, rot: 1 }, // sol: 3
        { x: 4, y: 5, rot: 2 }, // sol: 1
        { x: 10, y: 5, rot: 3 }, // sol: 0
        { x: 10, y: 2, rot: 0 }  // sol: 3
      ],
      walls: [
        { x: 5, y: 1 }, { x: 6, y: 1 }, { x: 5, y: 2 },
        { x: 5, y: 3 }, { x: 5, y: 4 }, { x: 3, y: 3 },
        { x: 8, y: 4 }, { x: 8, y: 6 }, { x: 9, y: 3 }
      ],
      hazards: [],
      // Synchronized gates: open at the same phase so beam shoots straight through!
      shifters: [
        { ax: 7, ay: 6, bx: 7, by: 5, speed: 1.5, phase: 0 },
        { ax: 7, ay: 1, bx: 7, by: 2, speed: 1.5, phase: 0 }
      ]
    },
    {
      id: 3,
      name: "Level 3: Prism Vault",
      hint: "Sequence matters (1 → 2 → 3) • Avoid red Overload Cores (-3s penalty) and time the vault gate!",
      timeLimit: 55,
      emitter: { x: 1, y: 6, dir: 3 },
      targets: [
        { x: 5, y: 1, order: 1 },
        { x: 6, y: 6, order: 2 },
        { x: 6, y: 3, order: 3 }
      ],
      mirrors: [
        { x: 1, y: 1, rot: 0 }, // sol: 2
        { x: 9, y: 1, rot: 2 }, // sol: 3
        { x: 9, y: 6, rot: 1 }, // sol: 0
        { x: 4, y: 6, rot: 3 }, // sol: 1
        { x: 4, y: 3, rot: 0 }  // sol: 2
      ],
      walls: [
        { x: 3, y: 2 }, { x: 3, y: 4 }, { x: 5, y: 4 },
        { x: 7, y: 2 }, { x: 7, y: 4 }, { x: 7, y: 5 },
        { x: 8, y: 3 }
      ],
      hazards: [
        { x: 11, y: 6 },
        { x: 2, y: 3 }
      ],
      shifters: [
        { ax: 10, ay: 3, bx: 9, by: 3, speed: 1.4, phase: 0 }
      ]
    },
    {
      id: 4,
      name: "Level 4: Reactor Core Mastery",
      hint: "Final Challenge • Guide the beam through all 4 cores (1 → 2 → 3 → 4) past twin gates & hazards!",
      timeLimit: 65,
      emitter: { x: 0, y: 3, dir: 0 },
      targets: [
        { x: 2, y: 5, order: 1 },
        { x: 6, y: 4, order: 2 },
        { x: 8, y: 1, order: 3 },
        { x: 8, y: 3, order: 4 }
      ],
      mirrors: [
        { x: 2, y: 3, rot: 0 },  // sol: 3
        { x: 2, y: 6, rot: 3 },  // sol: 1
        { x: 6, y: 6, rot: 2 },  // sol: 0
        { x: 6, y: 1, rot: 1 },  // sol: 2
        { x: 10, y: 1, rot: 0 }, // sol: 3
        { x: 10, y: 5, rot: 2 }, // sol: 0
        { x: 8, y: 5, rot: 3 }   // sol: 1
      ],
      walls: [
        { x: 4, y: 1 }, { x: 4, y: 3 }, { x: 4, y: 4 },
        { x: 8, y: 2 }, { x: 9, y: 3 }
      ],
      hazards: [
        { x: 2, y: 1 },
        { x: 0, y: 6 },
        { x: 11, y: 5 }
      ],
      shifters: [
        { ax: 5, ay: 5, bx: 5, by: 6, speed: 1.6, phase: 0 },
        { ax: 11, ay: 3, bx: 10, by: 3, speed: 1.6, phase: 0 }
      ]
    }
  ];

  // =========================================================================
  // SOUND SYNTHESIZER (Zero external files, Web Audio API)
  // =========================================================================
  const Sound = (() => {
    let ctx = null;
    let muted = false;

    function ensureCtx() {
      if (muted) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctx = new AudioCtx();
      }
      if (ctx && ctx.state === "suspended") ctx.resume();
      return ctx;
    }

    function playTone(freq, duration, type = "sine", vol = 0.08, slideTo = null) {
      const c = ensureCtx();
      if (!c) return;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + duration);
      }
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + duration);
    }

    return {
      isMuted: () => muted,
      toggleMute: () => {
        muted = !muted;
        return muted;
      },
      rotate: () => playTone(460, 0.07, "triangle", 0.07, 640),
      targetHit: (order) => playTone(520 + order * 110, 0.14, "sine", 0.09, 680 + order * 110),
      hazard: () => playTone(160, 0.22, "sawtooth", 0.09, 85),
      win: () => {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          setTimeout(() => playTone(f, 0.22, "triangle", 0.09), i * 85);
        });
      },
      lose: () => {
        [320, 250, 190].forEach((f, i) => {
          setTimeout(() => playTone(f, 0.22, "sawtooth", 0.07), i * 120);
        });
      }
    };
  })();

  // =========================================================================
  // DOM REFERENCES & GAME STATE
  // =========================================================================
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const hudTargets = document.getElementById("hudTargets");
  const hudMoves = document.getElementById("hudMoves");
  const hudTimer = document.getElementById("hudTimer");
  const timerBox = document.getElementById("timerBox");
  const hudScore = document.getElementById("hudScore");
  const levelTitle = document.getElementById("levelTitle");
  const levelHint = document.getElementById("levelHint");
  const levelPills = document.getElementById("levelPills");

  const overlay = document.getElementById("overlay");
  const modalBox = document.getElementById("modalBox");
  const modalBadge = document.getElementById("modalBadge");
  const modalTitle = document.getElementById("modalTitle");
  const modalDesc = document.getElementById("modalDesc");
  const modalMetrics = document.getElementById("modalMetrics");
  const modalActions = document.getElementById("modalActions");

  const btnRestart = document.getElementById("btnRestart");
  const btnMute = document.getElementById("btnMute");

  const state = {
    currentLevelIdx: 0,
    status: "playing", // 'playing' | 'won' | 'lost'
    totalScore: 0,
    clearedLevels: new Set(),
    moves: 0,
    elapsed: 0,
    timeLeft: 0,
    mirrors: [],
    targets: [],
    shifters: [],
    laserPoints: [],
    laserEndReason: "border", // 'border' | 'wall' | 'back' | 'shifter' | 'hazard'
    hoveredMirror: null,
    winHoldTime: 0,
    hazardCooldown: 0,
    hazardFlash: 0,
    prevActiveCount: 0,
    sparks: []
  };

  // =========================================================================
  // LEVEL LOADING & HUD SYNC
  // =========================================================================
  function buildLevelPills() {
    levelPills.innerHTML = "";
    LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement("button");
      btn.className = "level-pill";
      if (idx === state.currentLevelIdx) btn.classList.add("active");
      if (state.clearedLevels.has(lvl.id)) btn.classList.add("cleared");
      btn.textContent = `L${lvl.id}`;
      btn.title = lvl.name;
      btn.addEventListener("click", () => loadLevel(idx));
      levelPills.appendChild(btn);
    });
  }

  function loadLevel(idx) {
    state.currentLevelIdx = idx;
    const def = LEVELS[idx];
    state.status = "playing";
    state.moves = 0;
    state.elapsed = 0;
    state.timeLeft = def.timeLimit;
    state.winHoldTime = 0;
    state.hazardCooldown = 0;
    state.hazardFlash = 0;
    state.prevActiveCount = 0;
    state.sparks = [];

    state.mirrors = def.mirrors.map((m, i) => ({
      id: i,
      x: m.x,
      y: m.y,
      rot: m.rot,
      visualAngle: m.rot * (Math.PI / 2)
    }));

    state.targets = def.targets.map((t) => ({
      x: t.x,
      y: t.y,
      order: t.order,
      active: false,
      outOfOrder: false
    }));

    state.shifters = def.shifters.map((s) => ({
      ...s,
      cx: s.ax,
      cy: s.ay
    }));

    levelTitle.textContent = def.name;
    levelHint.textContent = def.hint;
    overlay.classList.add("hidden");
    buildLevelPills();
    updateLaser();
    syncHud();
  }

  function formatTime(sec) {
    const clamped = Math.max(0, Math.ceil(sec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function syncHud() {
    const def = LEVELS[state.currentLevelIdx];
    const activeCount = state.targets.filter((t) => t.active).length;
    hudTargets.textContent = `${activeCount} / ${state.targets.length}`;
    hudMoves.textContent = String(state.moves);
    hudScore.textContent = String(state.totalScore);

    timerBox.classList.remove("warning", "danger");
    if (def.timeLimit === 0) {
      hudTimer.textContent = "PRACTICE";
    } else {
      hudTimer.textContent = formatTime(state.timeLeft);
      if (state.timeLeft <= 10) timerBox.classList.add("danger");
      else if (state.timeLeft <= 20) timerBox.classList.add("warning");
    }
  }

  // =========================================================================
  // SHIFTER GEOMETRY & RAYCAST ENGINE
  // =========================================================================
  function updateShifters(t) {
    for (const s of state.shifters) {
      // Smooth sine wave biased slightly so open windows are generous and readable
      const raw = 0.5 - 0.5 * Math.cos(t * s.speed + s.phase);
      s.cx = s.ax + (s.bx - s.ax) * raw;
      s.cy = s.ay + (s.by - s.ay) * raw;
    }
  }

  // Intersect axis-aligned segment (x0,y0)->(x1,y1) in grid coords against shifter box
  function intersectSegmentShifter(x0, y0, x1, y1, s) {
    const half = 0.38;
    const scx = s.cx + 0.5;
    const scy = s.cy + 0.5;
    const minX = scx - half;
    const maxX = scx + half;
    const minY = scy - half;
    const maxY = scy + half;

    // Horizontal segment
    if (Math.abs(y1 - y0) < 1e-6) {
      if (y0 < minY || y0 > maxY) return null;
      const dx = x1 - x0;
      if (Math.abs(dx) < 1e-6) return null;
      const t1 = (minX - x0) / dx;
      const t2 = (maxX - x0) / dx;
      const tEnter = Math.min(t1, t2);
      const tExit = Math.max(t1, t2);
      if (tExit >= 0 && tEnter <= 1) {
        const tHit = Math.max(0, tEnter);
        return { t: tHit, x: x0 + dx * tHit, y: y0 };
      }
      return null;
    }

    // Vertical segment
    if (x0 < minX || x0 > maxX) return null;
    const dy = y1 - y0;
    if (Math.abs(dy) < 1e-6) return null;
    const t1 = (minY - y0) / dy;
    const t2 = (maxY - y0) / dy;
    const tEnter = Math.min(t1, t2);
    const tExit = Math.max(t1, t2);
    if (tExit >= 0 && tEnter <= 1) {
      const tHit = Math.max(0, tEnter);
      return { t: tHit, x: x0, y: y0 + dy * tHit };
    }
    return null;
  }

  function updateLaser() {
    const def = LEVELS[state.currentLevelIdx];
    for (const t of state.targets) {
      t.active = false;
      t.outOfOrder = false;
    }

    let cx = def.emitter.x;
    let cy = def.emitter.y;
    let dir = def.emitter.dir;

    const points = [{ x: (cx + 0.5) * TILE, y: (cy + 0.5) * TILE }];
    let endReason = "border";
    let nextExpected = 1;
    const visited = new Set();

    for (let step = 0; step < 96; step++) {
      const key = `${cx},${cy},${dir}`;
      if (visited.has(key)) break;
      visited.add(key);

      const d = DIRS[dir];
      const nx = cx + d.dx;
      const ny = cy + d.dy;

      // Check shifting gates along segment (cx+0.5, cy+0.5) -> (nx+0.5, ny+0.5)
      let earliestShifter = null;
      for (const s of state.shifters) {
        const hit = intersectSegmentShifter(cx + 0.5, cy + 0.5, nx + 0.5, ny + 0.5, s);
        if (hit && (!earliestShifter || hit.t < earliestShifter.t)) {
          earliestShifter = hit;
        }
      }
      if (earliestShifter) {
        points.push({ x: earliestShifter.x * TILE, y: earliestShifter.y * TILE });
        endReason = "shifter";
        break;
      }

      // Arena bounds check
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
        points.push({
          x: (cx + 0.5 + d.dx * 0.5) * TILE,
          y: (cy + 0.5 + d.dy * 0.5) * TILE
        });
        endReason = "border";
        break;
      }

      // Static wall check
      if (def.walls.some((w) => w.x === nx && w.y === ny)) {
        points.push({
          x: (nx + 0.5 - d.dx * 0.42) * TILE,
          y: (ny + 0.5 - d.dy * 0.42) * TILE
        });
        endReason = "wall";
        break;
      }

      // Hazard core check
      if (def.hazards.some((h) => h.x === nx && h.y === ny)) {
        points.push({ x: (nx + 0.5) * TILE, y: (ny + 0.5) * TILE });
        endReason = "hazard";
        break;
      }

      // Target node check (beam passes straight through crystal sensors)
      const target = state.targets.find((t) => t.x === nx && t.y === ny);
      if (target) {
        if (target.order === nextExpected) {
          target.active = true;
          nextExpected++;
        } else if (!target.active) {
          target.outOfOrder = true;
        }
      }

      // Mirror check
      const mirror = state.mirrors.find((m) => m.x === nx && m.y === ny);
      if (mirror) {
        points.push({ x: (nx + 0.5) * TILE, y: (ny + 0.5) * TILE });
        const nextDir = REFLECT[mirror.rot][dir];
        if (nextDir === -1) {
          endReason = "back";
          break;
        }
        dir = nextDir;
        cx = nx;
        cy = ny;
        continue;
      }

      cx = nx;
      cy = ny;
      points.push({ x: (cx + 0.5) * TILE, y: (cy + 0.5) * TILE });
    }

    state.laserPoints = points;
    state.laserEndReason = endReason;

    // Play target chime when a new target locks in
    const activeCount = state.targets.filter((t) => t.active).length;
    if (activeCount > state.prevActiveCount && state.status === "playing") {
      Sound.targetHit(activeCount);
    }
    state.prevActiveCount = activeCount;
  }

  // =========================================================================
  // WIN / LOSE HANDLERS
  // =========================================================================
  function triggerWin() {
    if (state.status !== "playing") return;
    state.status = "won";
    const def = LEVELS[state.currentLevelIdx];
    const isFinal = state.currentLevelIdx === LEVELS.length - 1;

    const basePoints = 500 + def.id * 150;
    const timeBonus = def.timeLimit > 0 ? Math.round(state.timeLeft * 12) : Math.max(50, 250 - Math.round(state.elapsed * 3));
    const moveBonus = Math.max(0, 200 - state.moves * 10);
    const levelScore = basePoints + timeBonus + moveBonus;

    if (!state.clearedLevels.has(def.id)) {
      state.totalScore += levelScore;
      state.clearedLevels.add(def.id);
    } else {
      state.totalScore += Math.round(levelScore * 0.25);
    }

    syncHud();
    buildLevelPills();
    Sound.win();

    modalBox.className = "modal win";
    modalBadge.textContent = isFinal ? "ALL 4 LEVELS COMPLETE" : `LEVEL ${def.id} CLEAR`;
    modalTitle.textContent = isFinal ? "Mirror Path Mastered!" : "Sequence Synchronized!";
    modalDesc.textContent = isFinal
      ? "Outstanding work! You guided the laser through every chamber and hazard."
      : `All ${state.targets.length} prism targets locked in exact order.`;

    modalMetrics.innerHTML = `
      <div class="metric-chip"><span>LEVEL SCORE</span><strong>+${levelScore}</strong></div>
      <div class="metric-chip"><span>MOVES</span><strong>${state.moves}</strong></div>
      <div class="metric-chip"><span>${def.timeLimit > 0 ? "TIME LEFT" : "TIME"}</span><strong>${formatTime(def.timeLimit > 0 ? state.timeLeft : state.elapsed)}</strong></div>
    `;

    modalActions.innerHTML = "";
    const replayBtn = document.createElement("button");
    replayBtn.className = "btn btn-secondary";
    replayBtn.textContent = "Replay Level";
    replayBtn.addEventListener("click", () => loadLevel(state.currentLevelIdx));
    modalActions.appendChild(replayBtn);

    if (!isFinal) {
      const nextBtn = document.createElement("button");
      nextBtn.className = "btn btn-primary";
      nextBtn.textContent = `Next: Level ${def.id + 1} →`;
      nextBtn.addEventListener("click", () => loadLevel(state.currentLevelIdx + 1));
      modalActions.appendChild(nextBtn);
    } else {
      const restartAllBtn = document.createElement("button");
      restartAllBtn.className = "btn btn-primary";
      restartAllBtn.textContent = "Play Again from L1";
      restartAllBtn.addEventListener("click", () => {
        state.totalScore = 0;
        state.clearedLevels.clear();
        loadLevel(0);
      });
      modalActions.appendChild(restartAllBtn);
    }

    overlay.classList.remove("hidden");
  }

  function triggerLose() {
    if (state.status !== "playing") return;
    state.status = "lost";
    syncHud();
    Sound.lose();

    modalBox.className = "modal lose";
    modalBadge.textContent = "TIME EXPIRED";
    modalTitle.textContent = "Reactor Unstable!";
    modalDesc.textContent = "The countdown reached zero before all targets were synchronized.";
    modalMetrics.innerHTML = `
      <div class="metric-chip"><span>TARGETS HIT</span><strong>${state.targets.filter((t) => t.active).length} / ${state.targets.length}</strong></div>
      <div class="metric-chip"><span>MOVES</span><strong>${state.moves}</strong></div>
    `;

    modalActions.innerHTML = "";
    const retryBtn = document.createElement("button");
    retryBtn.className = "btn btn-primary";
    retryBtn.textContent = "↻ Retry Level";
    retryBtn.addEventListener("click", () => loadLevel(state.currentLevelIdx));
    modalActions.appendChild(retryBtn);

    overlay.classList.remove("hidden");
  }

  // =========================================================================
  // INPUT HANDLING
  // =========================================================================
  function getGridCellFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;
    return {
      gx: Math.floor(px / TILE),
      gy: Math.floor(py / TILE)
    };
  }

  canvas.addEventListener("mousemove", (e) => {
    const { gx, gy } = getGridCellFromEvent(e);
    state.hoveredMirror = state.mirrors.find((m) => m.x === gx && m.y === gy) || null;
    canvas.style.cursor = state.hoveredMirror ? "pointer" : "default";
  });

  canvas.addEventListener("mouseleave", () => {
    state.hoveredMirror = null;
  });

  function handleMirrorClick(e, delta) {
    if (state.status !== "playing") return;
    const { gx, gy } = getGridCellFromEvent(e);
    const mirror = state.mirrors.find((m) => m.x === gx && m.y === gy);
    if (!mirror) return;

    mirror.rot = (mirror.rot + delta + 4) % 4;
    state.moves++;
    Sound.rotate();
    updateLaser();
    syncHud();
  }

  canvas.addEventListener("click", (e) => handleMirrorClick(e, 1));
  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    handleMirrorClick(e, -1);
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "r" || e.key === "R") {
      loadLevel(state.currentLevelIdx);
    }
  });

  btnRestart.addEventListener("click", () => loadLevel(state.currentLevelIdx));
  btnMute.addEventListener("click", () => {
    const muted = Sound.toggleMute();
    btnMute.textContent = muted ? "🔇" : "🔊";
  });

  // =========================================================================
  // RENDERING
  // =========================================================================
  function drawGrid() {
    ctx.fillStyle = "#080e1a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle tile grid
    ctx.strokeStyle = "rgba(38, 63, 108, 0.35)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(x * TILE, 0);
      ctx.lineTo(x * TILE, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * TILE);
      ctx.lineTo(canvas.width, y * TILE);
      ctx.stroke();
    }

    // Center dots
    ctx.fillStyle = "rgba(80, 120, 185, 0.22)";
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        ctx.fillRect((x + 0.5) * TILE - 1.5, (y + 0.5) * TILE - 1.5, 3, 3);
      }
    }
  }

  function drawWalls(walls) {
    for (const w of walls) {
      const px = w.x * TILE + 7;
      const py = w.y * TILE + 7;
      const sz = TILE - 14;

      ctx.fillStyle = "#162238";
      ctx.strokeStyle = "#2b436b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px, py, sz, sz, 8);
      ctx.fill();
      ctx.stroke();

      // Inner metallic bevel
      ctx.strokeStyle = "rgba(130, 175, 255, 0.14)";
      ctx.beginPath();
      ctx.moveTo(px + 10, py + 10);
      ctx.lineTo(px + sz - 10, py + sz - 10);
      ctx.moveTo(px + sz - 10, py + 10);
      ctx.lineTo(px + 10, py + sz - 10);
      ctx.stroke();
    }
  }

  function drawShifters() {
    for (const s of state.shifters) {
      // Draw rail track
      ctx.save();
      ctx.strokeStyle = "rgba(255, 184, 0, 0.28)";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo((s.ax + 0.5) * TILE, (s.ay + 0.5) * TILE);
      ctx.lineTo((s.bx + 0.5) * TILE, (s.by + 0.5) * TILE);
      ctx.stroke();
      ctx.restore();

      // Draw sliding armored gate
      const cx = (s.cx + 0.5) * TILE;
      const cy = (s.cy + 0.5) * TILE;
      const sz = TILE * 0.76;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = "#2a2013";
      ctx.strokeStyle = "#ffb800";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "rgba(255, 184, 0, 0.35)";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.roundRect(-sz / 2, -sz / 2, sz, sz, 9);
      ctx.fill();
      ctx.stroke();

      // Hazard stripes
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 184, 0, 0.45)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, -14);
      ctx.lineTo(14, 14);
      ctx.moveTo(14, -14);
      ctx.lineTo(-14, 14);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawHazards(hazards, now) {
    for (const h of hazards) {
      const cx = (h.x + 0.5) * TILE;
      const cy = (h.y + 0.5) * TILE;
      const pulse = 1 + 0.08 * Math.sin(now * 8);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pulse, pulse);

      ctx.shadowColor = "#ff3d68";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "rgba(255, 61, 104, 0.18)";
      ctx.strokeStyle = "#ff3d68";
      ctx.lineWidth = 2.5;

      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4 + now * 0.9;
        const r = i % 2 === 0 ? 24 : 13;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffdce4";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚡", 0, 1);
      ctx.restore();
    }
  }

  function drawEmitter(emitter, now) {
    const cx = (emitter.x + 0.5) * TILE;
    const cy = (emitter.y + 0.5) * TILE;
    const angle = emitter.dir * (Math.PI / 2);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Base housing
    ctx.fillStyle = "#12263f";
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 2.5;
    ctx.shadowColor = "rgba(0, 229, 255, 0.55)";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.roundRect(-24, -22, 42, 44, 10);
    ctx.fill();
    ctx.stroke();

    // Nozzle
    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(16, -8, 12, 16);

    // Pulsing core
    ctx.fillStyle = `rgba(0, 229, 255, ${0.65 + 0.35 * Math.sin(now * 5)})`;
    ctx.beginPath();
    ctx.arc(-2, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTargets(now) {
    for (const t of state.targets) {
      const cx = (t.x + 0.5) * TILE;
      const cy = (t.y + 0.5) * TILE;

      let ringColor = "#516e9e";
      let fillColor = "rgba(25, 42, 72, 0.65)";
      let glow = "transparent";

      if (t.active) {
        ringColor = "#00ff9d";
        fillColor = "rgba(0, 255, 157, 0.22)";
        glow = "#00ff9d";
      } else if (t.outOfOrder) {
        ringColor = "#ffb800";
        fillColor = "rgba(255, 184, 0, 0.2)";
        glow = "#ffb800";
      }

      ctx.save();
      ctx.translate(cx, cy);

      if (t.active || t.outOfOrder) {
        ctx.shadowColor = glow;
        ctx.shadowBlur = 18;
      }

      // Outer crystal ring
      ctx.strokeStyle = ringColor;
      ctx.fillStyle = fillColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating dashed ring when active
      if (t.active) {
        ctx.save();
        ctx.rotate(now * 1.8);
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = "#b8ffe3";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 29, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Sequence number
      ctx.shadowBlur = 0;
      ctx.fillStyle = t.active ? "#ffffff" : t.outOfOrder ? "#ffd56b" : "#b8ccf0";
      ctx.font = "800 18px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(t.order), 0, 1);

      if (t.outOfOrder) {
        ctx.fillStyle = "#ffb800";
        ctx.font = "700 10px Segoe UI, sans-serif";
        ctx.fillText("HIT EARLIER FIRST", 0, -31);
      }

      ctx.restore();
    }
  }

  function drawMirrors() {
    for (const m of state.mirrors) {
      const cx = (m.x + 0.5) * TILE;
      const cy = (m.y + 0.5) * TILE;
      const isHovered = state.hoveredMirror && state.hoveredMirror.id === m.id;

      ctx.save();
      ctx.translate(cx, cy);

      // Subtle pedestal & hover ring
      ctx.fillStyle = isHovered ? "rgba(0, 229, 255, 0.12)" : "rgba(18, 30, 52, 0.7)";
      ctx.strokeStyle = isHovered ? "rgba(0, 229, 255, 0.75)" : "rgba(62, 92, 145, 0.55)";
      ctx.lineWidth = isHovered ? 2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotate smoothly to visualAngle
      ctx.rotate(m.visualAngle);

      // Mirror dark armored backing (bottom-right of '/' at rot=0)
      ctx.fillStyle = "#1e2c45";
      ctx.strokeStyle = "#3a5178";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-24, 24);
      ctx.lineTo(24, -24);
      ctx.lineTo(29, -19);
      ctx.lineTo(-19, 29);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Shiny cyan reflective surface (top-left of '/' at rot=0)
      ctx.shadowColor = "#00e5ff";
      ctx.shadowBlur = isHovered ? 16 : 9;
      ctx.strokeStyle = "#8bf5ff";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-24, 24);
      ctx.lineTo(24, -24);
      ctx.stroke();

      // Tiny normal arrow on shiny side so direction is unmistakable
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(139, 245, 255, 0.75)";
      ctx.beginPath();
      ctx.arc(-8, -8, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawLaser(now) {
    const pts = state.laserPoints;
    if (pts.length < 2) return;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const allActive = state.targets.length > 0 && state.targets.every((t) => t.active);
    const outerColor = allActive ? "rgba(0, 255, 157, 0.25)" : "rgba(0, 229, 255, 0.22)";
    const midColor = allActive ? "#00ff9d" : "#00e5ff";

    // Outer bloom
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = 14;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Main beam
    ctx.shadowColor = midColor;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = midColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Inner bright core with animated directional dash
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 16]);
    ctx.lineDashOffset = -(now * 160);
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);

    // End impact spark
    const end = pts[pts.length - 1];
    ctx.fillStyle = state.laserEndReason === "hazard" ? "#ff3d68" : midColor;
    ctx.beginPath();
    ctx.arc(end.x, end.y, 5 + Math.sin(now * 20) * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawHazardFlash() {
    if (state.hazardFlash <= 0) return;
    ctx.save();
    ctx.fillStyle = `rgba(255, 61, 104, ${state.hazardFlash * 0.26})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = `rgba(255, 110, 140, ${Math.min(1, state.hazardFlash * 1.5)})`;
    ctx.font = "800 22px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚡ OVERLOAD HIT! -3s PENALTY", canvas.width / 2, 42);
    ctx.restore();
  }

  // =========================================================================
  // MAIN GAME LOOP
  // =========================================================================
  let lastTime = performance.now();

  function loop(nowMs) {
    const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
    lastTime = nowMs;
    const now = nowMs / 1000;

    if (state.status === "playing") {
      const def = LEVELS[state.currentLevelIdx];
      state.elapsed += dt;

      if (def.timeLimit > 0) {
        state.timeLeft -= dt;
        if (state.timeLeft <= 0) {
          state.timeLeft = 0;
          triggerLose();
        }
      }

      if (state.hazardCooldown > 0) state.hazardCooldown -= dt;
      if (state.hazardFlash > 0) state.hazardFlash = Math.max(0, state.hazardFlash - dt * 1.8);

      updateShifters(state.elapsed);
      updateLaser();

      // Hazard penalty check
      if (state.laserEndReason === "hazard" && state.hazardCooldown <= 0) {
        state.hazardCooldown = 1.6;
        state.hazardFlash = 1.0;
        Sound.hazard();
        if (def.timeLimit > 0) {
          state.timeLeft = Math.max(0, state.timeLeft - 3);
          if (state.timeLeft <= 0) triggerLose();
        }
      }

      // Check win condition (brief 0.18s lock-in so player sees full green laser)
      const allActive = state.targets.length > 0 && state.targets.every((t) => t.active);
      if (allActive) {
        state.winHoldTime += dt;
        if (state.winHoldTime >= 0.18) {
          triggerWin();
        }
      } else {
        state.winHoldTime = 0;
      }

      syncHud();
    }

    // Smoothly interpolate mirror visual angles (shortest angular path)
    for (const m of state.mirrors) {
      const targetAngle = m.rot * (Math.PI / 2);
      let diff = targetAngle - m.visualAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      m.visualAngle += diff * Math.min(1, dt * 18);
    }

    // Render scene
    const def = LEVELS[state.currentLevelIdx];
    drawGrid();
    drawWalls(def.walls);
    drawShifters();
    drawHazards(def.hazards, now);
    drawLaser(now);
    drawEmitter(def.emitter, now);
    drawTargets(now);
    drawMirrors();
    drawHazardFlash();

    requestAnimationFrame(loop);
  }

  // Boot Level 1
  loadLevel(0);
  requestAnimationFrame(loop);
})();
