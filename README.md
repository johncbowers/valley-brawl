# Valley Brawlers

Open **Valley Brawlers.html** to play offline on the JMU Quad. Use **Swap** at each slot to choose John, Thomas, Chris, Will or Maddy. Up to four players can use two keyboard layouts, gamepads and computer opponents. The Controls screen lists every special.

Try **Side + Special** for Thomas's returning cap, Chris's Detroit Coney Rush or Will's Sloth Express. Maddy uses the same input for Cone Zone. For the first keyboard player, hold A or D and press G.

## Build and review

- Run `npm ci` and `npm run build` to rebuild the single HTML file.
- `npm test` runs combat and computer match tests. `npm run smoke` exercises a match in Chrome.
- `node tests/roster.mjs` runs repeatable keyboard sequences in Chrome. Set `CAPTURE=1` to save every second tick of the cap, jumps and sloth sequences.
- `node tests/sprites.mjs` requires ImageMagick 7. It checks the guards against the source, checks every cell for missing or clipped art and saves both facings plus enlarged detail sheets under `artifacts/`.

## Art and game code

- `src/sim.js` runs at 60 ticks per second. `src/fighters.js` defines move data. Drawing positions and cell dimensions have no effect on the hitboxes.
- `art/guard` holds separate 128 × 128 directional stances. `art/actions` holds frame-by-frame PNGs for each fighter and direction, with extra capless sheets for Thomas. Each grid is eight columns of 176 × 168 cells with foot origin (88, 144). Read across, then down, in `allPoses(kind)` order from `src/sprites.js`. The first four slots correspond to idle. Capped idles use the separate guard assets directly.
- `art/select` contains Chris, Will and Maddy. John and Thomas keep the original portraits in `src/art.js`. The original WebP files and their extractor remain in `art/`. The [art notes](art/prompts.md) describe the sources and prompts.
- `src/atlas.js` lists the PNGs embedded by `build.mjs`. The game decodes them before selection. The stage, camera and menus live in `src/quad2d.js`, `src/view.js` and `src/main.js`.
- Press Start 2P uses the SIL Open Font License 1.1. The license is included in the game file.
