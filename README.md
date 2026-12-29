# Valley Brawlers

Open **Valley Brawlers.html** directly for offline local play. The first match is John versus an Easy Thomas on the Quad. Press Enter to fight immediately.

- Use WASD or the arrow keys over the faces to see each portrait, fighting tip and outfit. The highlighted choice is already selected. Random rolls a fighter immediately. Use F to cycle active seats or 1–4 to edit one directly. An empty seat joins as CPU when activated.
- Set each seat to WASD, Arrows, a connected pad, CPU or Empty. Each keyboard layout belongs to one player. The two keyboard halves can choose independently. Use WASD to edit a selected computer and 1 to return to P1.
- Set a computer to Beginner, Easy, Medium or Hard. Beginner leaves long openings. All levels use the same hitboxes and damage. Use Controls for moves and the live controller check. See [Switch controllers on Mac](Controllers.md).
- R opens the arena grid. Use movement keys, then Enter to select or Esc to cancel. Press Enter in setup to fight. Pause with Esc. Rematch keeps the fighters, levels and arena.
- Old Town has two stationary porches. Western Slope is a clear lane for duels. Try riding the Massanutten chairlifts or the Court Square pendulum. The Quad bell signals moving balconies. At Kids Castle, the creek alternates direction with each flood. Jump to safety, brace by holding Down on the floor, or shield. Water alone cannot deal damage or carry you over the edge.

Try **Side + Special** for Thomas's returning cap, Chris's Detroit Coney Rush or Will's Sloth Express. Maddy uses the same input for Cone Zone. For the first keyboard player, hold A or D and press G.

## Build and review

- Run `node tests/arenas.mjs` for keyboard, camera, level, stage and simulated gamepad tests in Chrome. `node tests/tour.mjs` runs a seeded CPU tournament and compares opening pressure. Neither test measures human enjoyment.
- Run `npm ci` and `npm run build` to rebuild the single HTML file.
- `npm test` runs combat and computer match tests. `npm run smoke` exercises a match in Chrome.
- `node tests/roster.mjs` runs repeatable keyboard sequences in Chrome. Set `CAPTURE=1` to save every second tick of the cap, jumps and sloth sequences.
- `node tests/sprites.mjs` requires ImageMagick 7. It checks the guards against the source, checks every cell for missing or clipped art and saves both facings plus enlarged detail sheets under `artifacts/`.

## Art and game code

- `src/sim.js` runs at 60 ticks per second. `src/fighters.js` defines move data. Drawing positions and cell dimensions have no effect on the hitboxes.
- `art/guard` holds separate 128 × 128 directional stances. `art/actions` holds frame-by-frame PNGs for each fighter and direction, with extra capless sheets for Thomas. Each grid is eight columns of 176 × 168 cells with foot origin (88, 144). Read across, then down, in `allPoses(kind)` order from `src/sprites.js`. The first four slots correspond to idle. Capped idles use the separate guard assets directly.
- `art/select` contains Chris, Will and Maddy. John and Thomas keep the original portraits in `src/art.js`. The original WebP files and their extractor remain in `art/`. The [art notes](art/prompts.md) describe the sources and prompts.
- `src/atlas.js` lists the PNGs embedded by `build.mjs`. The game decodes them before selection. The stage, camera and menus live in `src/quad2d.js`, `src/view.js` and `src/main.js`.
- [Arena art notes and prompts](art/arenas/prompts.md) cover the five new backgrounds. Layouts and collision paths live in `src/arenas.js`, foreground art in `src/landscape.js`, and the selection screen in `src/lobby.js`.
- Press Start 2P uses the SIL Open Font License 1.1. The license is included in the game file.
