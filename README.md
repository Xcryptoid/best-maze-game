# Tideglass Conservatory

[![Competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Rank](https://make.fun/badge/best-maze-game-20261212-1200/Xcryptoid/best-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Reward](https://make.fun/badge/best-maze-game-20261212-1200/Xcryptoid/best-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A sunlit maze game set in a tidal glasshouse. You are the keeper: cross three
growing hedge mazes — Morning Beds, Tidal Arcade and The Sun Dome — and reach
each glowing sun-door EXIT. The deeper mazes lock the way out behind a vine
gate, so detour for the brass key, gather dew-pearls for score, and watch
your map fill in as you explore. Every run is timed and every step counted.

## How to play

- **WASD / arrow keys** — move the keeper through the corridors
- **Mouse click** on any path — pathfind and walk there automatically
- **Brass key** — opens the locked vine gate guarding the sun-door
- **Dew-pearls** — worth +100 score each; wrong turns can still pay
- **Map** — fogged at first, it inks in explored corridors as you go
- **H / ✦ Hint** — briefly shows the route to the key or the exit
- **P** pause · **R** restart · **M** mute · **Enter** confirm / next level

Buttons under the HUD mirror the hotkeys. Sound effects and the ambient
glasshouse pad are synthesized with WebAudio — there are no audio files.

## Run it

Serve the `game/` folder with any static HTTP server and open `index.html`
in desktop Chrome, or simply open `game/index.html` from disk. The game is
plain HTML, CSS and JavaScript modules with no library and no network use:
every asset is drawn on canvas at runtime.

Mazes are procedurally generated from fixed seeds (recursive backtracker with
extra loops), so each level is the same challenge on every visit.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory (`/output`, or `MAKEFUN_OUTPUT_DIR`
outside the grader) and writes `dossier.json` using `buildDossier` from
`vendor/makefun-game.ts`, the make.fun kit library copied unchanged.

## Layout

- `game/index.html` + `game/styles.css` — page shell and buttons
- `game/src/maze-generator.js` — seeded maze carving, key/gate/pearl placement
- `game/src/pathfinding.js` — BFS corridor routes for click-to-move and hints
- `game/src/game-state.js` — run state, timer, steps, score, explored map
- `game/src/render-maze.js` — hedges, sun-door, vine gate, keeper sprite
- `game/src/render-hud.js` — timer/step/score rail, filling map, overlays
- `game/src/input-controls.js` — keyboard, mouse and button controls
- `game/src/sound-effects.js` — WebAudio-synthesized effects and ambient pad
- `game/src/screenshot-staging.js` — `?shot=` states used for the screenshots
- `game/src/main.js` — movement, rules and the main loop

MIT licensed — see `LICENSE`.
