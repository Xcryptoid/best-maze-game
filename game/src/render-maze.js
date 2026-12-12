// Drawing the conservatory board: sand paths, textured hedge walls, the
// glowing sun-door exit, vine gate, brass key, dew-pearls and the keeper.

export const BOARD = { x: 24, y: 92, width: 832, height: 604 };

export function boardGeometry(maze) {
  const cell = Math.floor(Math.min(BOARD.width / maze.cols, BOARD.height / maze.rows));
  const width = cell * maze.cols;
  const height = cell * maze.rows;
  return {
    cell, width, height,
    originX: BOARD.x + Math.floor((BOARD.width - width) / 2),
    originY: BOARD.y + Math.floor((BOARD.height - height) / 2),
  };
}

export function cellCenter(geometry, x, y) {
  return {
    px: geometry.originX + (x + 0.5) * geometry.cell,
    py: geometry.originY + (y + 0.5) * geometry.cell,
  };
}

function speckleHash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634211) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967296;
}

export function drawMazeBoard(ctx, run, nowMs) {
  const { maze, level } = run;
  const g = boardGeometry(maze);
  drawBoardBackdrop(ctx, level);
  drawSandPaths(ctx, run, g);
  drawHintTrail(ctx, run, g, nowMs);
  drawDewPearls(ctx, run, g, nowMs);
  drawBrassKey(ctx, run, g, nowMs);
  drawStartMarker(ctx, run, g);
  drawHedgeWalls(ctx, run, g);
  drawSunDoorExit(ctx, run, g, nowMs);
  drawVineGate(ctx, run, g, nowMs);
  drawKeeper(ctx, run, g, nowMs);
  return g;
}

function drawBoardBackdrop(ctx, level) {
  ctx.save();
  ctx.fillStyle = level.sky;
  roundRect(ctx, BOARD.x - 8, BOARD.y - 8, BOARD.width + 16, BOARD.height + 16, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(8,48,46,0.35)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawSandPaths(ctx, run, g) {
  const { maze, level } = run;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? level.path : level.pathAlt;
      ctx.fillRect(g.originX + x * g.cell, g.originY + y * g.cell, g.cell, g.cell);
      if (speckleHash(x, y, 7) > 0.72) {
        ctx.fillStyle = "rgba(176,132,62,0.35)";
        const cx = g.originX + (x + 0.25 + speckleHash(x, y, 8) * 0.5) * g.cell;
        const cy = g.originY + (y + 0.25 + speckleHash(x, y, 9) * 0.5) * g.cell;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1.6, g.cell * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawHedgeWalls(ctx, run, g) {
  const { maze, level } = run;
  const thickness = Math.max(7, g.cell * 0.24);
  ctx.lineCap = "round";
  for (const pass of ["dark", "main", "shine"]) {
    ctx.strokeStyle = pass === "dark" ? level.hedgeDark : pass === "main" ? level.hedge : level.hedgeLight;
    ctx.lineWidth = pass === "dark" ? thickness + 4 : pass === "main" ? thickness : thickness * 0.38;
    ctx.beginPath();
    for (let y = 0; y < maze.rows; y++) {
      for (let x = 0; x < maze.cols; x++) {
        const cell = maze.at(x, y);
        const left = g.originX + x * g.cell, top = g.originY + y * g.cell;
        if (cell.walls.n) { ctx.moveTo(left, top); ctx.lineTo(left + g.cell, top); }
        if (cell.walls.w) { ctx.moveTo(left, top); ctx.lineTo(left, top + g.cell); }
        if (y === maze.rows - 1 && cell.walls.s) { ctx.moveTo(left, top + g.cell); ctx.lineTo(left + g.cell, top + g.cell); }
        if (x === maze.cols - 1 && cell.walls.e) { ctx.moveTo(left + g.cell, top); ctx.lineTo(left + g.cell, top + g.cell); }
      }
    }
    ctx.stroke();
  }
  // Leaf speckles along the hedges so walls read as planted, not flat lines.
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const cell = maze.at(x, y);
      if (!cell.walls.n && !cell.walls.w) continue;
      const cx = g.originX + (x + speckleHash(x, y, 3)) * g.cell;
      const cy = g.originY + y * g.cell + (speckleHash(x, y, 4) - 0.5) * thickness;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1.8, g.cell * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSunDoorExit(ctx, run, g, nowMs) {
  const { maze } = run;
  const { px, py } = cellCenter(g, maze.exit.x, maze.exit.y);
  const pulse = 1 + Math.sin(nowMs / 320) * 0.08;
  ctx.save();
  const glow = ctx.createRadialGradient(px, py, 2, px, py, g.cell * 1.15 * pulse);
  glow.addColorStop(0, "rgba(255,214,90,0.95)");
  glow.addColorStop(0.55, "rgba(255,166,0,0.45)");
  glow.addColorStop(1, "rgba(255,166,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(px, py, g.cell * 1.15 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Arched sun-door.
  const w = g.cell * 0.72, h = g.cell * 0.92;
  ctx.fillStyle = "#ff9f1c";
  ctx.strokeStyle = "#7a3b00";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px - w / 2, py + h / 2);
  ctx.lineTo(px - w / 2, py - h * 0.12);
  ctx.arc(px, py - h * 0.12, w / 2, Math.PI, 0);
  ctx.lineTo(px + w / 2, py + h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.arc(px, py - h * 0.05, g.cell * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "900 " + Math.max(13, g.cell * 0.34) + "px 'Trebuchet MS', Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "rgba(255,243,196,0.9)";
  ctx.lineWidth = 4;
  ctx.strokeText("EXIT", px, py + h * 0.34);
  ctx.fillStyle = "#5c2e00";
  ctx.fillText("EXIT", px, py + h * 0.34);
  ctx.restore();
  if (run.level.needsKey && !run.gateOpen) drawSunDoorLockBadge(ctx, px, py, g);
}

// A padlock badge pinned to the sun-door while it is locked, so the key
// requirement reads on the door itself and not only in the HUD text.
function drawSunDoorLockBadge(ctx, px, py, g) {
  const bx = px + g.cell * 0.34;
  const by = py - g.cell * 0.34;
  const r = Math.max(11, g.cell * 0.3);
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#7a3b00";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c98a12";
  ctx.strokeStyle = "#6d4700";
  ctx.lineWidth = 2;
  roundRect(ctx, bx - r * 0.52, by - r * 0.08, r * 1.04, r * 0.82, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(bx, by - r * 0.08, r * 0.36, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = "#6d4700";
  ctx.beginPath();
  ctx.arc(bx, by + r * 0.3, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawVineGate(ctx, run, g, nowMs) {
  const gate = run.maze.gate;
  if (!gate || run.gateOpen) return;
  const a = cellCenter(g, gate.x1, gate.y1);
  const b = cellCenter(g, gate.x2, gate.y2);
  const mx = (a.px + b.px) / 2, my = (a.py + b.py) / 2;
  const vertical = gate.x1 !== gate.x2;
  ctx.save();
  ctx.strokeStyle = "#2e7d32";
  ctx.lineWidth = Math.max(6, g.cell * 0.2);
  ctx.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    if (vertical) {
      ctx.moveTo(mx + i * g.cell * 0.16, my - g.cell * 0.52);
      ctx.quadraticCurveTo(mx - i * g.cell * 0.2, my, mx + i * g.cell * 0.16, my + g.cell * 0.52);
    } else {
      ctx.moveTo(mx - g.cell * 0.52, my + i * g.cell * 0.16);
      ctx.quadraticCurveTo(mx, my - i * g.cell * 0.2, mx + g.cell * 0.52, my + i * g.cell * 0.16);
    }
    ctx.stroke();
  }
  ctx.fillStyle = "#43a047";
  for (let i = 0; i < 7; i++) {
    const t = i / 6 - 0.5;
    const lx = vertical ? mx + Math.sin(i * 2.4) * g.cell * 0.18 : mx + t * g.cell;
    const ly = vertical ? my + t * g.cell : my + Math.cos(i * 2.4) * g.cell * 0.18;
    ctx.beginPath();
    ctx.ellipse(lx, ly, g.cell * 0.13, g.cell * 0.07, i, 0, Math.PI * 2);
    ctx.fill();
  }
  // Brass padlock in the middle of the vines.
  ctx.fillStyle = "#c98a12";
  ctx.strokeStyle = "#6d4700";
  ctx.lineWidth = 2.5;
  roundRect(ctx, mx - g.cell * 0.2, my - g.cell * 0.08, g.cell * 0.4, g.cell * 0.36, 5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx, my - g.cell * 0.08, g.cell * 0.14, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = "#6d4700";
  ctx.beginPath();
  ctx.arc(mx, my + g.cell * 0.1, g.cell * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBrassKey(ctx, run, g, nowMs) {
  const key = run.maze.key;
  if (!key || run.hasKey) return;
  const { px, py } = cellCenter(g, key.x, key.y);
  const bob = Math.sin(nowMs / 300) * g.cell * 0.05;
  ctx.save();
  ctx.translate(px, py + bob);
  ctx.rotate(-0.6);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, g.cell * 0.62);
  glow.addColorStop(0, "rgba(255,209,102,0.85)");
  glow.addColorStop(1, "rgba(255,209,102,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, g.cell * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b97a08";
  ctx.lineWidth = Math.max(4, g.cell * 0.13);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(-g.cell * 0.18, 0, g.cell * 0.17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(g.cell * 0.34, 0);
  ctx.moveTo(g.cell * 0.24, 0);
  ctx.lineTo(g.cell * 0.24, g.cell * 0.16);
  ctx.moveTo(g.cell * 0.34, 0);
  ctx.lineTo(g.cell * 0.34, g.cell * 0.2);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = "#6d4700";
  ctx.font = "900 " + Math.max(11, g.cell * 0.3) + "px 'Trebuchet MS', Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("KEY", px, py + g.cell * 0.52);
  ctx.restore();
}

function drawDewPearls(ctx, run, g, nowMs) {
  for (const pearl of run.maze.pearls) {
    if (pearl.taken) continue;
    const { px, py } = cellCenter(g, pearl.x, pearl.y);
    const twinkle = 0.85 + Math.sin(nowMs / 260 + pearl.x * 1.7 + pearl.y) * 0.15;
    ctx.save();
    const glow = ctx.createRadialGradient(px, py, 1, px, py, g.cell * 0.42);
    glow.addColorStop(0, "rgba(140,230,255,0.9)");
    glow.addColorStop(1, "rgba(140,230,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, g.cell * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e8fbff";
    ctx.strokeStyle = "#1b7f9e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, g.cell * 0.17 * twinkle, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px - g.cell * 0.05, py - g.cell * 0.06, g.cell * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawStartMarker(ctx, run, g) {
  const { px, py } = cellCenter(g, run.maze.start.x, run.maze.start.y);
  ctx.save();
  ctx.strokeStyle = "rgba(8,76,62,0.55)";
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(px, py, g.cell * 0.36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawHintTrail(ctx, run, g, nowMs) {
  if (!run.hintPath || nowMs > run.hintUntilMs) return;
  ctx.save();
  ctx.fillStyle = "rgba(255,120,60,0.9)";
  run.hintPath.forEach((cell, index) => {
    if (index === 0) return;
    const { px, py } = cellCenter(g, cell.x, cell.y);
    ctx.beginPath();
    ctx.arc(px, py, Math.max(3, g.cell * 0.11), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawKeeper(ctx, run, g, nowMs) {
  const px = g.originX + (run.player.drawX + 0.5) * g.cell;
  const py = g.originY + (run.player.drawY + 0.5) * g.cell;
  const r = g.cell * 0.36;
  const bob = run.moving ? Math.abs(Math.sin(nowMs / 90)) * g.cell * 0.05 : 0;
  ctx.save();
  ctx.fillStyle = "rgba(60,40,10,0.28)";
  ctx.beginPath();
  ctx.ellipse(px, py + r * 0.95, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  const lanternGlow = ctx.createRadialGradient(px, py - bob, 2, px, py - bob, g.cell * 0.95);
  lanternGlow.addColorStop(0, "rgba(255,220,130,0.55)");
  lanternGlow.addColorStop(1, "rgba(255,220,130,0)");
  ctx.fillStyle = lanternGlow;
  ctx.beginPath();
  ctx.arc(px, py - bob, g.cell * 0.95, 0, Math.PI * 2);
  ctx.fill();
  // Amber coat body.
  ctx.fillStyle = "#f59e0b";
  ctx.strokeStyle = "#7a3b00";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(px, py - bob, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Teal scarf.
  ctx.fillStyle = "#0e7c86";
  ctx.beginPath();
  ctx.ellipse(px, py - bob + r * 0.42, r * 0.78, r * 0.34, 0, 0, Math.PI);
  ctx.fill();
  // Face.
  ctx.fillStyle = "#ffe3b3";
  ctx.beginPath();
  ctx.arc(px, py - bob - r * 0.12, r * 0.58, 0, Math.PI * 2);
  ctx.fill();
  const look = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] }[run.player.facing] || [1, 0];
  ctx.fillStyle = "#263238";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(px + side * r * 0.24 + look[0] * r * 0.12, py - bob - r * 0.16 + look[1] * r * 0.12, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#8d4b12";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(px + look[0] * r * 0.1, py - bob + r * 0.08, r * 0.24, 0.25, Math.PI - 0.25);
  ctx.stroke();
  // Leaf-green keeper hat.
  ctx.fillStyle = "#1b8a5a";
  ctx.strokeStyle = "#0b4d31";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(px, py - bob - r * 0.62, r * 0.92, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px, py - bob - r * 0.66, r * 0.52, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Held lantern.
  const lx = px + r * 1.02, ly = py - bob + r * 0.35;
  ctx.fillStyle = "#ffe89a";
  ctx.strokeStyle = "#7a3b00";
  ctx.lineWidth = 2.5;
  roundRect(ctx, lx - r * 0.24, ly - r * 0.3, r * 0.48, r * 0.6, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}
