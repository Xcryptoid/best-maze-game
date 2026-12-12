// Tideglass Conservatory — main loop: smooth keeper movement, the timed and
// counted run, key-and-gate rules, and level flow across three mazes.

import {
  GAME_PHASES, createRun, startLevel, restartRun, revealAroundPlayer,
  collectAtPlayerCell, completeLevel, showMessage,
} from "./game-state.js";
import { DIRECTIONS, isGateEdge } from "./maze-generator.js";
import { findCorridorPath } from "./pathfinding.js";
import { SoundEffects } from "./sound-effects.js";
import { drawMazeBoard } from "./render-maze.js";
import { drawHeader, drawHudRail, drawPhaseOverlay } from "./render-hud.js";
import {
  attachKeyboardControls, attachMouseControls, attachButtonControls, reflectSoundButton,
} from "./input-controls.js";
import { requestedShot, stageScreenshot } from "./screenshot-staging.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const run = createRun();
const sounds = new SoundEffects();
const shotMode = requestedShot();
const staged = shotMode ? stageScreenshot(run, shotMode) : false;
if (!staged) startLevel(run, 0);

const STEP_MS = 135;
let lastFrameMs = performance.now();

function queueStepTo(x, y, directionName) {
  if (run.moveQueue.length < 240) run.moveQueue.push({ x, y, directionName });
}

function tryStepDirection(directionName) {
  if (run.phase !== GAME_PHASES.PLAYING) return;
  const tail = run.moveQueue.length > 0
    ? run.moveQueue[run.moveQueue.length - 1]
    : (run.moving ? run.moving.to : run.player);
  const step = DIRECTIONS.find((d) => d.name === directionName);
  const nx = tail.x + step.dx, ny = tail.y + step.dy;
  if (nx < 0 || ny < 0 || nx >= run.maze.cols || ny >= run.maze.rows) return;
  if (run.maze.at(tail.x, tail.y).walls[step.wall]) {
    if (!run.moving && run.moveQueue.length === 0) {
      run.bumpShakeMs = performance.now() + 160;
      sounds.playWallBump();
    }
    return;
  }
  if (!run.gateOpen && run.maze.gate && isGateEdge(run.maze.gate, tail.x, tail.y, nx, ny) && !run.hasKey) {
    showMessage(run, "🔒 Locked vine gate — find the brass KEY");
    sounds.playLockedRattle();
    return;
  }
  run.hintPath = null;
  queueStepTo(nx, ny, directionName);
}

function walkToCell(cellX, cellY) {
  if (run.phase !== GAME_PHASES.PLAYING) { confirmAction(); return; }
  const from = run.moving ? run.moving.to : run.player;
  const path = findCorridorPath(run.maze, from, { x: cellX, y: cellY }, run.gateOpen || run.hasKey);
  if (!path || path.length < 2) {
    if (cellX === run.maze.exit.x && cellY === run.maze.exit.y && !run.gateOpen && !run.hasKey) {
      showMessage(run, "🔒 The sun-door is locked — find the brass KEY");
      sounds.playLockedRattle();
    }
    return;
  }
  run.moveQueue = [];
  run.hintPath = null;
  for (let i = 1; i < path.length; i++) {
    const dx = path[i].x - path[i - 1].x, dy = path[i].y - path[i - 1].y;
    const name = dx === 1 ? "east" : dx === -1 ? "west" : dy === 1 ? "south" : "north";
    queueStepTo(path[i].x, path[i].y, name);
  }
}

function showHintPath() {
  if (run.phase !== GAME_PHASES.PLAYING) return;
  const target = run.level.needsKey && !run.hasKey && !run.gateOpen ? run.maze.key : run.maze.exit;
  const path = findCorridorPath(run.maze, run.player, target, run.gateOpen || run.hasKey);
  if (path) {
    run.hintPath = path;
    run.hintUntilMs = performance.now() + 4000;
    showMessage(run, target === run.maze.key ? "✦ Hint: route to the brass KEY" : "✦ Hint: route to the EXIT");
  }
}

function confirmAction() {
  sounds.ensureContext();
  if (run.phase === GAME_PHASES.START) {
    restartRun(run);
    sounds.startAmbientPad();
  } else if (run.phase === GAME_PHASES.LEVEL_COMPLETE) {
    startLevel(run, run.levelIndex + 1);
    run.phase = GAME_PHASES.PLAYING;
  } else if (run.phase === GAME_PHASES.WON) {
    restartRun(run);
  } else if (run.phase === GAME_PHASES.PAUSED) {
    run.phase = GAME_PHASES.PLAYING;
  }
}

function togglePause() {
  if (run.phase === GAME_PHASES.PLAYING) run.phase = GAME_PHASES.PAUSED;
  else if (run.phase === GAME_PHASES.PAUSED) run.phase = GAME_PHASES.PLAYING;
}

function arriveAtCell(cell) {
  run.player.x = cell.x;
  run.player.y = cell.y;
  run.steps++;
  run.levelSteps++;
  revealAroundPlayer(run);
  collectAtPlayerCell(run, sounds);
  sounds.playFootstep();
  if (cell.x === run.maze.exit.x && cell.y === run.maze.exit.y) {
    if (run.gateOpen) {
      run.moveQueue = [];
      completeLevel(run, sounds);
    } else {
      showMessage(run, "🔒 Sun-door locked — open the vine gate first");
      sounds.playLockedRattle();
    }
  }
}

function updateMovement(nowMs) {
  if (run.phase !== GAME_PHASES.PLAYING) return;
  if (!run.moving && run.moveQueue.length > 0) {
    const next = run.moveQueue.shift();
    if (!run.gateOpen && run.maze.gate && isGateEdge(run.maze.gate, run.player.x, run.player.y, next.x, next.y)) {
      run.gateOpen = true;
      showMessage(run, "🔓 Vine gate unlocked!");
      sounds.playGateCreak();
    }
    run.player.facing = next.directionName;
    run.moving = {
      from: { x: run.player.x, y: run.player.y },
      to: next,
      startedMs: nowMs,
    };
  }
  if (run.moving) {
    const t = Math.min(1, (nowMs - run.moving.startedMs) / STEP_MS);
    const eased = t * t * (3 - 2 * t);
    run.player.drawX = run.moving.from.x + (run.moving.to.x - run.moving.from.x) * eased;
    run.player.drawY = run.moving.from.y + (run.moving.to.y - run.moving.from.y) * eased;
    if (t >= 1) {
      const arrived = run.moving.to;
      run.moving = null;
      run.player.drawX = arrived.x;
      run.player.drawY = arrived.y;
      arriveAtCell(arrived);
    }
  }
}

function drawScene(nowMs) {
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#0f5a52");
  sky.addColorStop(1, "#08302e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGlasshouseArches(ctx, nowMs);
  drawHeader(ctx, run);
  ctx.save();
  if (nowMs < run.bumpShakeMs) ctx.translate(Math.sin(nowMs / 18) * 3, 0);
  drawMazeBoard(ctx, run, nowMs);
  ctx.restore();
  drawHudRail(ctx, run, nowMs);
  drawPhaseOverlay(ctx, run);
}

function drawGlasshouseArches(ctx, nowMs) {
  ctx.save();
  ctx.strokeStyle = "rgba(190,240,220,0.16)";
  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    const cx = 110 + i * 215;
    ctx.beginPath();
    ctx.arc(cx, 760, 300, Math.PI, 0);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,236,170,0.55)";
  for (let i = 0; i < 26; i++) {
    const x = 640 + ((i * 173) % 620);
    const y = 18 + ((i * 61) % 60) + Math.sin(nowMs / 900 + i) * 3;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function frame(nowMs) {
  const dtMs = Math.min(100, nowMs - lastFrameMs);
  lastFrameMs = nowMs;
  if (run.phase === GAME_PHASES.PLAYING && !staged) {
    run.elapsedMs += dtMs;
    run.levelElapsedMs += dtMs;
  }
  updateMovement(nowMs);
  drawScene(nowMs);
  requestAnimationFrame(frame);
}

attachKeyboardControls({
  onStepDirection: tryStepDirection,
  onConfirm: confirmAction,
  onTogglePause: togglePause,
  onRestart: () => { sounds.ensureContext(); restartRun(run); },
  onToggleSound: () => reflectSoundButton(sounds.toggleMuted()),
  onHint: showHintPath,
});
attachMouseControls(canvas, run, { onClickCell: walkToCell, onConfirm: confirmAction });
attachButtonControls({
  onConfirm: confirmAction,
  onTogglePause: togglePause,
  onRestart: () => { sounds.ensureContext(); restartRun(run); },
  onToggleSound: () => reflectSoundButton(sounds.toggleMuted()),
  onHint: showHintPath,
});

requestAnimationFrame(frame);
