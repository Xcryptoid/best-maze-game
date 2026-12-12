// Deterministic seeded randomness: the same seed always grows the same maze,
// so screenshots are reproducible and a shared seed is a shared challenge.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function randomInt(random, bound) {
  return Math.floor(random() * bound);
}

export function shuffledCopy(random, items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(random, i + 1);
    const held = copy[i];
    copy[i] = copy[j];
    copy[j] = held;
  }
  return copy;
}

export function pickRandomCell(random, cells) {
  return cells[randomInt(random, cells.length)];
}
