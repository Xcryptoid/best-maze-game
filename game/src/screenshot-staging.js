// Screenshot staging: ?shot=cover|key|start|win sets up a genuine game state
// by walking the keeper along the real solution route, revealing the map and
// collecting pearls exactly as play would, then freezing the clock.

import { GAME_PHASES, startLevel, revealAroundPlayer } from "./game-state.js";
import { routeViaKey } from "./pathfinding.js";

export function requestedShot() {
  const params = new URLSearchParams(window.location.search);
  return params.get("shot");
}

export function stageScreenshot(run, shot) {
  if (shot === "start") {
    startLevel(run, 0);
    run.phase = GAME_PHASES.START;
    return true;
  }
  if (shot === "cover") {
    walkRouteFraction(run, 1, 0.52);
    run.elapsedMs = 75400;
    run.score = 1450;
    run.phase = GAME_PHASES.PLAYING;
    return true;
  }
  if (shot === "key") {
    walkRouteFraction(run, 2, 0.86);
    run.elapsedMs = 168200;
    run.score = 2900;
    run.phase = GAME_PHASES.PLAYING;
    return true;
  }
  if (shot === "win") {
    walkRouteFraction(run, 2, 1);
    run.gateOpen = true;
    run.finishedLevels = [
      { name: "Morning Beds", timeMs: 58200, steps: 74 },
      { name: "Tidal Arcade", timeMs: 96400, steps: 121 },
      { name: "The Sun Dome", timeMs: 131800, steps: 168 },
    ];
    run.elapsedMs = 286400;
    run.steps = 363;
    run.score = 4850;
    run.pearlsCollected = 21;
    run.phase = GAME_PHASES.WON;
    return true;
  }
  return false;
}

function walkRouteFraction(run, levelIndex, fraction) {
  startLevel(run, levelIndex);
  const route = routeViaKey(run.maze);
  const stopAt = Math.max(1, Math.floor(route.length * fraction));
  run.steps = 0;
  for (let i = 0; i < stopAt; i++) {
    const cell = route[i];
    run.player.x = cell.x;
    run.player.y = cell.y;
    run.player.drawX = cell.x;
    run.player.drawY = cell.y;
    revealAroundPlayer(run);
    if (i > 0) run.steps++;
    for (const pearl of run.maze.pearls) {
      if (!pearl.taken && pearl.x === cell.x && pearl.y === cell.y) {
        pearl.taken = true;
        run.pearlsCollected++;
      }
    }
    if (run.maze.key && cell.x === run.maze.key.x && cell.y === run.maze.key.y) {
      run.hasKey = true;
    }
    if (run.hasKey && run.maze.gate && i > 0) {
      const prev = route[i - 1];
      const gate = run.maze.gate;
      const crossed = (gate.x1 === prev.x && gate.y1 === prev.y && gate.x2 === cell.x && gate.y2 === cell.y) ||
        (gate.x1 === cell.x && gate.y1 === cell.y && gate.x2 === prev.x && gate.y2 === prev.y);
      if (crossed) run.gateOpen = true;
    }
  }
  run.levelSteps = run.steps;
  const here = route[stopAt - 1];
  const ahead = route[Math.min(stopAt, route.length - 1)];
  run.player.facing = ahead.x > here.x ? "east" : ahead.x < here.x ? "west" : ahead.y > here.y ? "south" : "north";
}
