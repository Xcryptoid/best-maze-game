// Run state: which level, where the keeper stands, what the map has seen,
// and the timed, counted score the HUD reports.

import { LEVELS, SCORE_PER_PEARL, SCORE_PER_LEVEL } from "./levels.js";
import { generateMaze, cellKey } from "./maze-generator.js";

export const GAME_PHASES = {
  START: "start",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_COMPLETE: "level-complete",
  WON: "won",
};

export function createRun() {
  return {
    phase: GAME_PHASES.START,
    levelIndex: 0,
    level: LEVELS[0],
    maze: generateMaze(LEVELS[0]),
    player: { x: 0, y: 0, drawX: 0, drawY: 0, facing: "east" },
    moveQueue: [],
    moving: null,
    explored: new Set(),
    hasKey: false,
    gateOpen: false,
    pearlsCollected: 0,
    steps: 0,
    score: 0,
    elapsedMs: 0,
    levelElapsedMs: 0,
    levelSteps: 0,
    hintPath: null,
    hintUntilMs: 0,
    message: "",
    messageUntilMs: 0,
    bumpShakeMs: 0,
    finishedLevels: [],
  };
}

export function startLevel(run, levelIndex) {
  run.levelIndex = levelIndex;
  run.level = LEVELS[levelIndex];
  run.maze = generateMaze(run.level);
  run.player = {
    x: run.maze.start.x, y: run.maze.start.y,
    drawX: run.maze.start.x, drawY: run.maze.start.y, facing: "east",
  };
  run.moveQueue = [];
  run.moving = null;
  run.explored = new Set();
  run.hasKey = false;
  run.gateOpen = !run.level.needsKey;
  run.levelElapsedMs = 0;
  run.levelSteps = 0;
  run.hintPath = null;
  revealAroundPlayer(run);
}

export function restartRun(run) {
  run.score = 0;
  run.steps = 0;
  run.elapsedMs = 0;
  run.pearlsCollected = 0;
  run.finishedLevels = [];
  startLevel(run, 0);
  run.phase = GAME_PHASES.PLAYING;
}

// The map fills as you go: cells within sight of the keeper are inked in.
export function revealAroundPlayer(run) {
  const radius = 2;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > radius + 1) continue;
      const x = run.player.x + dx, y = run.player.y + dy;
      if (x >= 0 && y >= 0 && x < run.maze.cols && y < run.maze.rows) {
        run.explored.add(cellKey(x, y));
      }
    }
  }
}

export function exploredPercent(run) {
  return Math.round((run.explored.size / (run.maze.cols * run.maze.rows)) * 100);
}

export function collectAtPlayerCell(run, sounds) {
  const { x, y } = run.player;
  for (const pearl of run.maze.pearls) {
    if (!pearl.taken && pearl.x === x && pearl.y === y) {
      pearl.taken = true;
      run.pearlsCollected++;
      run.score += SCORE_PER_PEARL;
      showMessage(run, "Dew-pearl +100");
      sounds.playPearlChime();
    }
  }
  if (run.maze.key && !run.hasKey && run.maze.key.x === x && run.maze.key.y === y) {
    run.hasKey = true;
    showMessage(run, "Brass key! The vine gate will open.");
    sounds.playKeyJingle();
  }
}

export function completeLevel(run, sounds) {
  const timeBonus = Math.max(0, 300 - Math.floor(run.levelElapsedMs / 1000)) * 2;
  run.score += SCORE_PER_LEVEL + timeBonus;
  run.finishedLevels.push({
    name: run.level.shortName,
    timeMs: run.levelElapsedMs,
    steps: run.levelSteps,
  });
  if (run.levelIndex >= LEVELS.length - 1) {
    run.phase = GAME_PHASES.WON;
    sounds.playWinArpeggio();
  } else {
    run.phase = GAME_PHASES.LEVEL_COMPLETE;
    sounds.playLevelFanfare();
  }
}

export function showMessage(run, text) {
  run.message = text;
  run.messageUntilMs = performance.now() + 2600;
}

export function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes + ":" + String(seconds).padStart(2, "0");
}
