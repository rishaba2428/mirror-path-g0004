(() => {
  "use strict";

  const COLS = 12;
  const ROWS = 8;
  const TILE = 80; // 960 x 640 canvas

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const emitter = { x: 1, y: 6, dir: 0 };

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

  function loop(nowMs) {
    const now = nowMs / 1000;
    drawGrid();
    drawEmitter(emitter, now);
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
