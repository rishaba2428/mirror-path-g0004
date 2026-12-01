(() => {
  "use strict";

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
  const REFLECT = [
    [3, 2, -1, -1],
    [-1, 0, 3, -1],
    [-1, -1, 1, 0],
    [1, -1, -1, 2]
  ];

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const hudMoves = document.getElementById("hudMoves");

  const emitter = { x: 1, y: 6, dir: 0 };

  const state = {
    moves: 0,
    hoveredMirror: null,
    laserPoints: [],
    laserEndReason: "border",
    mirrors: [
      { id: 0, x: 9, y: 6, rot: 2, visualAngle: Math.PI },
      { id: 1, x: 9, y: 1, rot: 0, visualAngle: 0 },
      { id: 2, x: 3, y: 1, rot: 1, visualAngle: Math.PI / 2 }
    ]
  };

  function updateLaser() {
    let cx = emitter.x;
    let cy = emitter.y;
    let dir = emitter.dir;

    const points = [{ x: (cx + 0.5) * TILE, y: (cy + 0.5) * TILE }];
    let endReason = "border";
    const visited = new Set();

    for (let step = 0; step < 96; step++) {
      const key = `${cx},${cy},${dir}`;
      if (visited.has(key)) break;
      visited.add(key);

      const d = DIRS[dir];
      const nx = cx + d.dx;
      const ny = cy + d.dy;

      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
        points.push({
          x: (cx + 0.5 + d.dx * 0.5) * TILE,
          y: (cy + 0.5 + d.dy * 0.5) * TILE
        });
        endReason = "border";
        break;
      }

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
  }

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

  function rotateMirror(mirror, delta) {
    mirror.rot = (mirror.rot + delta + 4) % 4;
    mirror.visualAngle = mirror.rot * (Math.PI / 2);
    state.moves++;
    if (hudMoves) hudMoves.textContent = String(state.moves);
    updateLaser();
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
    const { gx, gy } = getGridCellFromEvent(e);
    const mirror = state.mirrors.find((m) => m.x === gx && m.y === gy);
    if (mirror) rotateMirror(mirror, delta);
  }

  canvas.addEventListener("click", (e) => handleMirrorClick(e, 1));
  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    handleMirrorClick(e, -1);
  });

  function drawGrid() {
    ctx.fillStyle = "#080e1a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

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

    ctx.fillStyle = "rgba(80, 120, 185, 0.22)";
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        ctx.fillRect((x + 0.5) * TILE - 1.5, (y + 0.5) * TILE - 1.5, 3, 3);
      }
    }
  }

  function drawLaser(now) {
    const pts = state.laserPoints;
    if (pts.length < 2) return;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const outerColor = "rgba(0, 229, 255, 0.22)";
    const midColor = "#00e5ff";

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
    ctx.fillStyle = midColor;
    ctx.beginPath();
    ctx.arc(end.x, end.y, 5 + Math.sin(now * 20) * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawEmitter(em, now) {
    const cx = (em.x + 0.5) * TILE;
    const cy = (em.y + 0.5) * TILE;
    const angle = em.dir * (Math.PI / 2);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.fillStyle = "#12263f";
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 2.5;
    ctx.shadowColor = "rgba(0, 229, 255, 0.55)";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.roundRect(-24, -22, 42, 44, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(16, -8, 12, 16);

    ctx.fillStyle = `rgba(0, 229, 255, ${0.65 + 0.35 * Math.sin(now * 5)})`;
    ctx.beginPath();
    ctx.arc(-2, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMirrors() {
    for (const m of state.mirrors) {
      const cx = (m.x + 0.5) * TILE;
      const cy = (m.y + 0.5) * TILE;
      const isHovered = state.hoveredMirror && state.hoveredMirror.id === m.id;

      ctx.save();
      ctx.translate(cx, cy);

      ctx.fillStyle = isHovered ? "rgba(0, 229, 255, 0.12)" : "rgba(18, 30, 52, 0.7)";
      ctx.strokeStyle = isHovered ? "rgba(0, 229, 255, 0.75)" : "rgba(62, 92, 145, 0.55)";
      ctx.lineWidth = isHovered ? 2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(m.visualAngle);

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

      ctx.shadowColor = "#00e5ff";
      ctx.shadowBlur = isHovered ? 16 : 9;
      ctx.strokeStyle = "#8bf5ff";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-24, 24);
      ctx.lineTo(24, -24);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(139, 245, 255, 0.75)";
      ctx.beginPath();
      ctx.arc(-8, -8, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function loop(nowMs) {
    const now = nowMs / 1000;
    drawGrid();
    drawLaser(now);
    drawEmitter(emitter, now);
    drawMirrors();
    requestAnimationFrame(loop);
  }

  updateLaser();
  requestAnimationFrame(loop);
})();
