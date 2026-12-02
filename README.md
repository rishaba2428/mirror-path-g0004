# G0004: Mirror Path

Single-screen 2D HTML5 Canvas/JS laser reflection puzzle game with 4 progressive levels. Rotate 45° backed mirrors to guide a continuous laser beam through numbered crystal targets in exact sequence (`1 → 2 → 3 → ...`).

## Quick Start

1. Open `index.html` directly in any modern web browser (no build step or server required).
2. Optional automated level verification (Node.js):
   ```bash
   node -c game.js
   node verify_levels.js
   ```

## Controls

| Input | Action |
| --- | --- |
| **Left Click** (on mirror) | Rotate 90° clockwise |
| **Right Click** (on mirror) | Rotate 90° counter-clockwise |
| **`R`** or **↻ Restart** | Restart current level |
| **`L1`–`L4` pills** | Switch directly between levels |
| **🔊 / 🔇** | Toggle procedural Web Audio sound effects |

## Levels

1. **Level 1 — Calibration Chamber (Practice / Unlimited Time)**
   - Low-hazard training room with 3 mirrors and 2 targets (`1 → 2`).
2. **Level 2 — Shifting Corridor (45s Countdown)**
   - Introduces sliding security gates (`shifters`) on rail tracks and 3 targets (`1 → 2 → 3`).
3. **Level 3 — Prism Vault (55s Countdown)**
   - Multi-fork sequence routing (`1 → 2 → 3`), moving vault gate, and Overload Hazard Cores (`-3s` penalty).
4. **Level 4 — Reactor Core Mastery (65s Countdown)**
   - 4 targets (`1 → 2 → 3 → 4`), 7 mirrors, twin synchronized sliding gates, and 3 Overload hazards.

## Architecture Overview

- **`index.html`** — Single-screen layout, top HUD (`TARGETS`, `MOVES`, `TIME`, `SCORE`), level pills, and win/lose modal.
- **`style.css`** — Responsive dark sci-fi laboratory theme, warning/danger timer animations, and modal styling.
- **`game.js`** —
  - `12 × 8` tile grid (`TILE = 80px`, `960 × 640` canvas).
  - `REFLECT[rot][dir]` `4 × 4` lookup table for `O(1)` 90° reflection (`-1` when hitting the armored mirror backing).
  - `updateLaser()` grid raycaster with `visited` state Set and step cap (`96`) to prevent infinite reflection loops.
  - `intersectSegmentShifter()` exact AABB-vs-segment collision against cosine-oscillating gates.
  - `Sound` procedural Web Audio API synthesizer (`OscillatorNode` + `GainNode`, zero external audio assets).
- **`verify_levels.js`** — Automated Node.js solver check verifying all 4 levels start unsolved, solve cleanly in target sequence, and clip properly against closed gates.
