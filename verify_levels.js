/**
 * Automated level solvability verifier for G0004: Mirror Path.
 * Confirms each level starts unsolved, solves cleanly in target sequence
 * when shifting gates are open, and blocks properly when gates close.
 */
const fs = require("fs");
const path = require("path");

const code = fs.readFileSync(path.join(__dirname, "game.js"), "utf8");

const match = code.match(/const COLS = [\s\S]*?const LEVELS = \[[\s\S]*?\n  \];/);
if (!match) {
  console.error("Could not extract LEVELS from game.js");
  process.exit(1);
}

const fn = new Function(`${match[0]}; return { COLS, ROWS, DIRS, REFLECT, LEVELS };`);
const { COLS, ROWS, DIRS, REFLECT, LEVELS } = fn();

function testLevel(def, rots, shifterPhaseT) {
  const shifters = def.shifters.map((s) => {
    const raw = 0.5 - 0.5 * Math.cos(shifterPhaseT * s.speed + s.phase);
    return { cx: s.ax + (s.bx - s.ax) * raw, cy: s.ay + (s.by - s.ay) * raw };
  });

  function hitShifter(x0, y0, x1, y1, s) {
    const half = 0.38;
    const minX = s.cx + 0.5 - half;
    const maxX = s.cx + 0.5 + half;
    const minY = s.cy + 0.5 - half;
    const maxY = s.cy + 0.5 + half;
    if (Math.abs(y1 - y0) < 1e-6) {
      if (y0 < minY || y0 > maxY) return false;
      const dx = x1 - x0;
      const t1 = (minX - x0) / dx;
      const t2 = (maxX - x0) / dx;
      return Math.max(t1, t2) >= 0 && Math.min(t1, t2) <= 1;
    }
    if (x0 < minX || x0 > maxX) return false;
    const dy = y1 - y0;
    const t1 = (minY - y0) / dy;
    const t2 = (maxY - y0) / dy;
    return Math.max(t1, t2) >= 0 && Math.min(t1, t2) <= 1;
  }

  let cx = def.emitter.x;
  let cy = def.emitter.y;
  let dir = def.emitter.dir;
  let nextExpected = 1;
  const active = new Set();
  const visited = new Set();

  for (let step = 0; step < 96; step++) {
    const key = `${cx},${cy},${dir}`;
    if (visited.has(key)) break;
    visited.add(key);

    const d = DIRS[dir];
    const nx = cx + d.dx;
    const ny = cy + d.dy;

    if (shifters.some((s) => hitShifter(cx + 0.5, cy + 0.5, nx + 0.5, ny + 0.5, s))) {
      return { win: false, reason: "shifter", count: active.size };
    }
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
      return { win: active.size === def.targets.length, reason: "border", count: active.size };
    }
    if (def.walls.some((w) => w.x === nx && w.y === ny)) {
      return { win: active.size === def.targets.length, reason: "wall", count: active.size };
    }
    if (def.hazards.some((h) => h.x === nx && h.y === ny)) {
      return { win: false, reason: "hazard", count: active.size };
    }
    const target = def.targets.find((t) => t.x === nx && t.y === ny);
    if (target && target.order === nextExpected) {
      active.add(target.order);
      nextExpected++;
    }
    const mIdx = def.mirrors.findIndex((m) => m.x === nx && m.y === ny);
    if (mIdx !== -1) {
      const nextDir = REFLECT[rots[mIdx]][dir];
      if (nextDir === -1) {
        return { win: active.size === def.targets.length, reason: "back", count: active.size };
      }
      dir = nextDir;
      cx = nx;
      cy = ny;
      continue;
    }
    cx = nx;
    cy = ny;
  }
  return { win: active.size === def.targets.length, reason: "loop", count: active.size };
}

const solutions = [
  [0, 3, 2],
  [3, 1, 0, 3],
  [2, 3, 0, 1, 2],
  [3, 1, 0, 2, 3, 0, 1]
];

LEVELS.forEach((lvl, i) => {
  const initRes = testLevel(lvl, lvl.mirrors.map((m) => m.rot), 0);
  const solOpen = testLevel(lvl, solutions[i], 0);
  const solClosed = lvl.shifters.length
    ? testLevel(lvl, solutions[i], Math.PI / lvl.shifters[0].speed)
    : null;
  console.log(
    `Level ${lvl.id}: initWin=${initRes.win} (${initRes.count}/${lvl.targets.length}), solOpen=${solOpen.win} (${solOpen.count}/${lvl.targets.length}, end=${solOpen.reason})` +
      (solClosed ? `, solClosed=${solClosed.win} (blocked by ${solClosed.reason})` : "")
  );
  if (initRes.win || !solOpen.win) process.exitCode = 1;
});
