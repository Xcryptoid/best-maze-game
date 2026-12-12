// Keyboard and mouse controls: WASD / arrows step the keeper, clicking a
// corridor pathfinds a walk there, and the buttons mirror the hotkeys.

import { boardGeometry } from "./render-maze.js";

const KEY_DIRECTIONS = {
  ArrowUp: "north", KeyW: "north",
  ArrowDown: "south", KeyS: "south",
  ArrowLeft: "west", KeyA: "west",
  ArrowRight: "east", KeyD: "east",
};

export function attachKeyboardControls(handlers) {
  window.addEventListener("keydown", (event) => {
    const direction = KEY_DIRECTIONS[event.code];
    if (direction) {
      event.preventDefault();
      handlers.onStepDirection(direction);
      return;
    }
    if (event.code === "Enter" || event.code === "Space") {
      event.preventDefault();
      handlers.onConfirm();
    } else if (event.code === "KeyP" || event.code === "Escape") handlers.onTogglePause();
    else if (event.code === "KeyR") handlers.onRestart();
    else if (event.code === "KeyM") handlers.onToggleSound();
    else if (event.code === "KeyH") handlers.onHint();
  });
}

export function attachMouseControls(canvas, run, handlers) {
  canvas.addEventListener("click", (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    const g = boardGeometry(run.maze);
    const cellX = Math.floor((px - g.originX) / g.cell);
    const cellY = Math.floor((py - g.originY) / g.cell);
    if (cellX >= 0 && cellY >= 0 && cellX < run.maze.cols && cellY < run.maze.rows) {
      handlers.onClickCell(cellX, cellY);
    } else {
      handlers.onConfirm();
    }
  });
}

export function attachButtonControls(handlers) {
  const bind = (id, fn) => document.getElementById(id).addEventListener("click", fn);
  bind("btn-start", handlers.onConfirm);
  bind("btn-pause", handlers.onTogglePause);
  bind("btn-restart", handlers.onRestart);
  bind("btn-sound", handlers.onToggleSound);
  bind("btn-hint", handlers.onHint);
}

export function reflectSoundButton(muted) {
  document.getElementById("btn-sound").textContent = muted ? "🔇 Sound off" : "🔊 Sound on";
}
