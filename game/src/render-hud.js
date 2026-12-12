// The HUD rail and overlays: oversized timer, step counter and score, the
// fogged map that fills as you explore, and the start / win panels.

import { GAME_PHASES, exploredPercent, formatTime } from "./game-state.js";
import { cellKey } from "./maze-generator.js";
import { roundRect } from "./render-maze.js";

const RAIL_X = 880;
const RAIL_WIDTH = 376;
const INK = "#08302e";
const FONT = "'Trebuchet MS', 'Segoe UI', Verdana, sans-serif";

export function drawHeader(ctx, run) {
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd166";
  ctx.font = "900 44px " + FONT;
  ctx.fillText("☀ Tideglass Conservatory", 26, 40);
  ctx.fillStyle = "#d9f2e4";
  ctx.font = "700 21px " + FONT;
  ctx.fillText(run.level.name + "  ·  find the sun-door EXIT", 28, 72);
  ctx.restore();
}

export function drawHudRail(ctx, run, nowMs) {
  ctx.save();
  ctx.fillStyle = "rgba(244,251,246,0.96)";
  roundRect(ctx, RAIL_X, 92, RAIL_WIDTH, 604, 18);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  drawStatBox(ctx, RAIL_X + 16, 108, 168, "⏱ TIME", formatTime(run.elapsedMs), "#0e7c86");
  drawStatBox(ctx, RAIL_X + 196, 108, 164, "👣 STEPS", String(run.steps), "#b3540e");
  drawStatBox(ctx, RAIL_X + 16, 196, 168, "★ SCORE", String(run.score), "#7a4fa3");
  drawStatBox(ctx, RAIL_X + 196, 196, 164, "● PEARLS", run.pearlsCollected + " found", "#1b7f9e");

  drawFillingMap(ctx, run);
  drawKeyStatus(ctx, run);
  drawLegend(ctx, run);
  if (run.message && nowMs < run.messageUntilMs) drawMessageToast(ctx, run.message);
  ctx.restore();
}

function drawStatBox(ctx, x, y, width, label, value, accent) {
  ctx.save();
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, x, y, width, 76, 12);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = "900 17px " + FONT;
  ctx.textAlign = "center";
  ctx.fillText(label, x + width / 2, y + 20);
  ctx.fillStyle = INK;
  ctx.font = "900 38px " + FONT;
  ctx.fillText(value, x + width / 2, y + 56);
  ctx.restore();
}

// The map that fills as you go: unexplored cells stay fog-dark, explored
// corridors are inked in sand with hedge walls, keeper and exit marked.
function drawFillingMap(ctx, run) {
  const { maze, level } = run;
  const mapX = RAIL_X + 16, mapY = 312, mapW = RAIL_WIDTH - 32, mapH = 196;
  ctx.save();
  ctx.fillStyle = INK;
  ctx.font = "900 19px " + FONT;
  ctx.textAlign = "left";
  ctx.fillText("MAP fills as you explore", mapX, mapY - 8);
  ctx.textAlign = "right";
  ctx.fillStyle = "#0e7c86";
  ctx.font = "900 17px " + FONT;
  ctx.fillText(exploredPercent(run) + "% explored", mapX + mapW, mapY - 8);

  ctx.fillStyle = "#12262b";
  roundRect(ctx, mapX, mapY, mapW, mapH, 10);
  ctx.fill();
  const cell = Math.min(mapW / maze.cols, mapH / maze.rows);
  const ox = mapX + (mapW - cell * maze.cols) / 2;
  const oy = mapY + (mapH - cell * maze.rows) / 2;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!run.explored.has(cellKey(x, y))) continue;
      ctx.fillStyle = level.path;
      ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
    }
  }
  ctx.strokeStyle = level.hedgeDark;
  ctx.lineWidth = Math.max(2, cell * 0.22);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!run.explored.has(cellKey(x, y))) continue;
      const cellWalls = maze.at(x, y).walls;
      const left = ox + x * cell, top = oy + y * cell;
      if (cellWalls.n) { ctx.moveTo(left, top); ctx.lineTo(left + cell, top); }
      if (cellWalls.w) { ctx.moveTo(left, top); ctx.lineTo(left, top + cell); }
      if (cellWalls.s) { ctx.moveTo(left, top + cell); ctx.lineTo(left + cell, top + cell); }
      if (cellWalls.e) { ctx.moveTo(left + cell, top); ctx.lineTo(left + cell, top + cell); }
    }
  }
  ctx.stroke();
  // Exit is always marked on the map; the keeper is the amber dot.
  const exitPx = ox + (maze.exit.x + 0.5) * cell;
  const exitPy = oy + (maze.exit.y + 0.5) * cell;
  ctx.fillStyle = "#ff9f1c";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(exitPx, exitPy, Math.max(5, cell * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#5c2e00";
  ctx.font = "900 " + Math.max(9, cell * 0.55) + "px " + FONT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("★", exitPx, exitPy + 1);
  const playerPx = ox + (run.player.drawX + 0.5) * cell;
  const playerPy = oy + (run.player.drawY + 0.5) * cell;
  ctx.fillStyle = "#f59e0b";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(playerPx, playerPy, Math.max(4.5, cell * 0.36), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawKeyStatus(ctx, run) {
  ctx.save();
  ctx.textAlign = "left";
  ctx.font = "800 19px " + FONT;
  const y = 538;
  if (!run.level.needsKey) {
    ctx.fillStyle = "#1b8a5a";
    ctx.fillText("☀ Sun-door open — just reach it!", RAIL_X + 16, y);
  } else if (run.gateOpen) {
    ctx.fillStyle = "#1b8a5a";
    ctx.fillText("Vine gate open — go for the EXIT!", RAIL_X + 16, y);
  } else if (run.hasKey) {
    ctx.fillStyle = "#b97a08";
    ctx.fillText("Brass key held — unlock the gate", RAIL_X + 16, y);
  } else {
    ctx.fillStyle = "#b3540e";
    ctx.fillText("Gate locked — find the brass KEY", RAIL_X + 16, y);
  }
  ctx.restore();
}

function drawLegend(ctx, run) {
  ctx.save();
  ctx.fillStyle = "#33544f";
  ctx.font = "700 16.5px " + FONT;
  ctx.textAlign = "left";
  const lines = [
    "WASD / arrows move · click a path to walk",
    "● pearls +100 · H hint · P pause · R restart",
  ];
  lines.forEach((line, i) => ctx.fillText(line, RAIL_X + 16, 566 + i * 24));
  ctx.restore();
}

function drawMessageToast(ctx, message) {
  ctx.save();
  ctx.fillStyle = INK;
  roundRect(ctx, RAIL_X + 16, 282, RAIL_WIDTH - 32, 26, 13);
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.font = "800 16px " + FONT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(message, RAIL_X + RAIL_WIDTH / 2, 296);
  ctx.restore();
}

export function drawPhaseOverlay(ctx, run) {
  if (run.phase === GAME_PHASES.PLAYING) return;
  ctx.save();
  ctx.fillStyle = "rgba(6,40,38,0.55)";
  ctx.fillRect(16, 84, 848, 620);
  const panelX = 120, panelY = 150, panelW = 640, panelH = 470;
  ctx.fillStyle = "rgba(255,250,235,0.98)";
  roundRect(ctx, panelX, panelY, panelW, panelH, 22);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = INK;

  if (run.phase === GAME_PHASES.START) drawStartPanel(ctx, panelX, panelY, panelW);
  else if (run.phase === GAME_PHASES.PAUSED) drawPausedPanel(ctx, panelX, panelY, panelW, run);
  else if (run.phase === GAME_PHASES.LEVEL_COMPLETE) drawLevelCompletePanel(ctx, panelX, panelY, panelW, run);
  else if (run.phase === GAME_PHASES.WON) drawWinPanel(ctx, panelX, panelY, panelW, run);
  ctx.restore();
}

function drawStartPanel(ctx, x, y, width) {
  const cx = x + width / 2;
  ctx.fillStyle = "#0e6e5c";
  ctx.font = "900 46px " + FONT;
  ctx.fillText("☀ Tideglass Conservatory", cx, y + 62);
  ctx.fillStyle = INK;
  ctx.font = "700 22px " + FONT;
  const lines = [
    "You are the keeper of a sunlit tidal glasshouse.",
    "Cross 3 hedge mazes to each glowing sun-door EXIT.",
    "",
    "⌨  WASD / arrow keys — move the keeper",
    "🖱  Click any path — walk there automatically",
    "🗝  Grab the brass KEY to open the vine gate",
    "●  Dew-pearls are worth +100 — detours pay",
    "🗺  Your MAP fills in as you explore",
    "⏱  Every run is timed and every step counted",
    "",
    "Press ENTER or click ▶ Start",
  ];
  lines.forEach((line, i) => {
    ctx.font = i === lines.length - 1 ? "900 26px " + FONT : "700 22px " + FONT;
    ctx.fillStyle = i === lines.length - 1 ? "#b3540e" : INK;
    ctx.fillText(line, cx, y + 118 + i * 33);
  });
}

function drawPausedPanel(ctx, x, y, width, run) {
  const cx = x + width / 2;
  ctx.font = "900 52px " + FONT;
  ctx.fillText("⏸ Paused", cx, y + 110);
  ctx.font = "700 24px " + FONT;
  ctx.fillText(run.level.name, cx, y + 170);
  ctx.fillText("Time " + formatTime(run.elapsedMs) + "  ·  Steps " + run.steps + "  ·  Score " + run.score, cx, y + 216);
  ctx.font = "900 26px " + FONT;
  ctx.fillStyle = "#b3540e";
  ctx.fillText("Press P or click ⏸ Pause to keep going", cx, y + 300);
}

function drawLevelCompletePanel(ctx, x, y, width, run) {
  const cx = x + width / 2;
  const done = run.finishedLevels[run.finishedLevels.length - 1];
  ctx.fillStyle = "#0e6e5c";
  ctx.font = "900 48px " + FONT;
  ctx.fillText("☀ Sun-door reached!", cx, y + 84);
  ctx.fillStyle = INK;
  ctx.font = "700 26px " + FONT;
  ctx.fillText(done.name + " complete", cx, y + 140);
  ctx.font = "900 34px " + FONT;
  ctx.fillText("⏱ " + formatTime(done.timeMs) + "    👣 " + done.steps + " steps", cx, y + 204);
  ctx.font = "700 24px " + FONT;
  ctx.fillText("Score " + run.score + "  ·  Pearls " + run.pearlsCollected, cx, y + 258);
  ctx.fillText("Next: a bigger maze, and the vine gate is locked…", cx, y + 312);
  ctx.font = "900 28px " + FONT;
  ctx.fillStyle = "#b3540e";
  ctx.fillText("Press ENTER for the next level", cx, y + 384);
}

function drawWinPanel(ctx, x, y, width, run) {
  const cx = x + width / 2;
  ctx.fillStyle = "#b97a08";
  ctx.font = "900 54px " + FONT;
  ctx.fillText("🏆 Conservatory Saved!", cx, y + 76);
  ctx.fillStyle = INK;
  ctx.font = "700 23px " + FONT;
  ctx.fillText("All 3 sun-doors reached. The glasshouse blooms again.", cx, y + 122);
  run.finishedLevels.forEach((done, i) => {
    ctx.font = "700 24px " + FONT;
    ctx.fillText(done.name + " — ⏱ " + formatTime(done.timeMs) + " · 👣 " + done.steps + " steps", cx, y + 176 + i * 38);
  });
  ctx.font = "900 38px " + FONT;
  ctx.fillText("TOTAL  ⏱ " + formatTime(run.elapsedMs) + "   👣 " + run.steps + " steps", cx, y + 322);
  ctx.fillStyle = "#7a4fa3";
  ctx.fillText("★ FINAL SCORE " + run.score, cx, y + 372);
  ctx.font = "900 26px " + FONT;
  ctx.fillStyle = "#b3540e";
  ctx.fillText("Press ENTER to play again", cx, y + 428);
}
