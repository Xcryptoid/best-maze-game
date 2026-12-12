// The three depths of the conservatory: each is bigger, and the deeper two
// lock the sun-door behind a brass key and a vine gate.

export const LEVELS = [
  {
    name: "Level 1 · Morning Beds",
    shortName: "Morning Beds",
    cols: 15, rows: 11, seed: 12012026,
    pearls: 8, needsKey: false,
    hedge: "#0e6e5c", hedgeDark: "#084c3e", hedgeLight: "#2fae8a",
    path: "#f6e7c8", pathAlt: "#efdcb2", sky: "#bfe8d8",
  },
  {
    name: "Level 2 · Tidal Arcade",
    shortName: "Tidal Arcade",
    cols: 19, rows: 13, seed: 777001,
    pearls: 12, needsKey: true,
    hedge: "#0b5e73", hedgeDark: "#063f4f", hedgeLight: "#2b9db8",
    path: "#f3e3bd", pathAlt: "#ead3a4", sky: "#b7e2ee",
  },
  {
    name: "Level 3 · The Sun Dome",
    shortName: "The Sun Dome",
    cols: 23, rows: 15, seed: 424242,
    pearls: 16, needsKey: true,
    hedge: "#5b4a8a", hedgeDark: "#3c2f63", hedgeLight: "#8a76c4",
    path: "#f8ead0", pathAlt: "#f0dcba", sky: "#e6d9f5",
  },
];

export const SCORE_PER_PEARL = 100;
export const SCORE_PER_LEVEL = 500;
export const SCORE_TIME_BONUS_PER_SECOND = 2;
