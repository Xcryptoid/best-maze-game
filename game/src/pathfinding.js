// Breadth-first corridor pathfinding: powers click-to-move, the hint trail,
// and the screenshot staging that walks the keeper along a real route.

import { openNeighbours, cellKey } from "./maze-generator.js";

export function findCorridorPath(maze, from, to, gateOpen) {
  if (from.x === to.x && from.y === to.y) return [{ x: from.x, y: from.y }];
  const cameFrom = new Map([[cellKey(from.x, from.y), null]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const next of openNeighbours(maze, cur.x, cur.y, gateOpen)) {
      const key = cellKey(next.x, next.y);
      if (cameFrom.has(key)) continue;
      cameFrom.set(key, cur);
      if (next.x === to.x && next.y === to.y) {
        const path = [next];
        let step = cur;
        while (step) { path.unshift(step); step = cameFrom.get(cellKey(step.x, step.y)); }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

export function solutionRoute(maze, gateOpen) {
  return findCorridorPath(maze, maze.start, maze.exit, gateOpen);
}

export function routeViaKey(maze) {
  if (!maze.key) return solutionRoute(maze, true);
  const toKey = findCorridorPath(maze, maze.start, maze.key, false) || [];
  const toExit = findCorridorPath(maze, maze.key, maze.exit, true) || [];
  return toKey.concat(toExit.slice(1));
}
