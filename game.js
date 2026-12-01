(() => {
  "use strict";

  const COLS = 12;
  const ROWS = 8;
  const TILE = 80; // 960 x 640 canvas

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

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

  function loop() {
    drawGrid();
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
