// Maze generation: a recursive backtracker carves a perfect maze, a few extra
// loops are knocked through so wrong turns can recover, then the exit, the
// brass key, the vine gate and the dew-pearls are placed on real corridors.

import { makeSeededRandom, randomInt, shuffledCopy } from "./seeded-random.js";

export const DIRECTIONS = [
  { name: "north", dx: 0, dy: -1, wall: "n", opposite: "s" },
  { name: "east", dx: 1, dy: 0, wall: "e", opposite: "w" },
  { name: "south", dx: 0, dy: 1, wall: "s", opposite: "n" },
  { name: "west", dx: -1, dy: 0, wall: "w", opposite: "e" },
];

export function cellKey(x, y) {
  return x + "," + y;
}

export function generateMaze(level) {
  const random = makeSeededRandom(level.seed);
  const { cols, rows } = level;
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, visited: false });
    }
  }
  const at = (x, y) => cells[y * cols + x];
  carvePerfectMaze(random, at, cols, rows);
  knockThroughLoops(random, at, cols, rows, Math.floor(cols * rows / 14));

  const start = { x: 0, y: rows - 1 };
  const exit = { x: cols - 1, y: 0 };
  const distances = corridorDistances(at, cols, rows, start);
  const gate = level.needsKey ? chooseVineGate(at, cols, rows, start, exit, distances) : null;
  const key = level.needsKey ? chooseKeyCell(random, at, cols, rows, start, exit, gate, distances) : null;
  const pearls = scatterDewPearls(random, cols, rows, start, exit, key, gate, level.pearls, distances);
  return { cols, rows, cells, at, start, exit, key, gate, pearls, seed: level.seed };
}

function carvePerfectMaze(random, at, cols, rows) {
  const stack = [at(0, rows - 1)];
  stack[0].visited = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRECTIONS.filter((d) => {
      const nx = current.x + d.dx, ny = current.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !at(nx, ny).visited;
    });
    if (options.length === 0) { stack.pop(); continue; }
    const step = options[randomInt(random, options.length)];
    const next = at(current.x + step.dx, current.y + step.dy);
    current.walls[step.wall] = false;
    next.walls[step.opposite] = false;
    next.visited = true;
    stack.push(next);
  }
}

function knockThroughLoops(random, at, cols, rows, count) {
  for (let i = 0; i < count; i++) {
    const x = randomInt(random, cols), y = randomInt(random, rows);
    const step = DIRECTIONS[randomInt(random, DIRECTIONS.length)];
    const nx = x + step.dx, ny = y + step.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    at(x, y).walls[step.wall] = false;
    at(nx, ny).walls[step.opposite] = false;
  }
}

export function openNeighbours(maze, x, y, gateOpen) {
  const cell = maze.at(x, y);
  const result = [];
  for (const d of DIRECTIONS) {
    if (cell.walls[d.wall]) continue;
    const nx = x + d.dx, ny = y + d.dy;
    if (!gateOpen && maze.gate && isGateEdge(maze.gate, x, y, nx, ny)) continue;
    result.push({ x: nx, y: ny, direction: d.name });
  }
  return result;
}

export function isGateEdge(gate, x1, y1, x2, y2) {
  return (gate.x1 === x1 && gate.y1 === y1 && gate.x2 === x2 && gate.y2 === y2) ||
         (gate.x1 === x2 && gate.y1 === y2 && gate.x2 === x1 && gate.y2 === y1);
}

function corridorDistances(at, cols, rows, from) {
  const dist = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [from];
  while (queue.length > 0) {
    const cur = queue.shift();
    const cell = at(cur.x, cur.y);
    for (const d of DIRECTIONS) {
      if (cell.walls[d.wall]) continue;
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      const key = cellKey(nx, ny);
      if (!dist.has(key)) { dist.set(key, dist.get(cellKey(cur.x, cur.y)) + 1); queue.push({ x: nx, y: ny }); }
    }
  }
  return dist;
}

// The vine gate sits on the final approach to the sun-door, so the key is
// always worth the detour and the locked door reads clearly in a screenshot.
function chooseVineGate(at, cols, rows, start, exit, distances) {
  const exitCell = at(exit.x, exit.y);
  let best = null;
  for (const d of DIRECTIONS) {
    if (exitCell.walls[d.wall]) continue;
    const nx = exit.x + d.dx, ny = exit.y + d.dy;
    const dist = distances.get(cellKey(nx, ny)) ?? 0;
    if (!best || dist > best.dist) best = { x1: nx, y1: ny, x2: exit.x, y2: exit.y, dist };
  }
  return best;
}

function chooseKeyCell(random, at, cols, rows, start, exit, gate, distances) {
  // A dead end far from both start and exit: a real detour, never on the way.
  const deadEnds = [];
  const farCells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if ((x === start.x && y === start.y) || (x === exit.x && y === exit.y)) continue;
      const open = DIRECTIONS.filter((d) => !at(x, y).walls[d.wall]).length;
      const dist = distances.get(cellKey(x, y)) ?? 0;
      if (open === 1 && dist > 6) deadEnds.push({ x, y, dist });
      if (dist > 8) farCells.push({ x, y, dist });
    }
  }
  const pool = (deadEnds.length > 0 ? deadEnds : farCells).sort((a, b) => b.dist - a.dist);
  const shortlist = pool.slice(0, Math.max(1, Math.floor(pool.length / 2)));
  const chosen = shortlist[randomInt(random, shortlist.length)] || { x: 0, y: 0 };
  return { x: chosen.x, y: chosen.y };
}

function scatterDewPearls(random, cols, rows, start, exit, key, gate, count, distances) {
  const taken = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y)]);
  if (key) taken.add(cellKey(key.x, key.y));
  const candidates = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!taken.has(cellKey(x, y))) candidates.push({ x, y, dist: distances.get(cellKey(x, y)) ?? 0 });
    }
  }
  const spread = shuffledCopy(random, candidates)
    .sort((a, b) => (a.dist % 5) - (b.dist % 5));
  const pearls = [];
  for (const cell of spread) {
    if (pearls.length >= count) break;
    if (pearls.some((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) < 3)) continue;
    pearls.push({ x: cell.x, y: cell.y, taken: false });
  }
  return pearls;
}
