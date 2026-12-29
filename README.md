# Valley Brawlers

A 2D platform brawler with 16-bit style pixel art, set in Harrisonburg.

Status: the fight rules (`src/sim.js`, `src/fighters.js`, `src/cpu.js`) run and are tested. The new pixel art (`src/pixels.js`, `src/sprites.js`, `src/quad2d.js`) is a look test and is not yet connected to them. `npm run build` still builds the earlier 3D version, which is being replaced.

- `npm test`: fight rules
- `node tests/sprites.mjs`: draws every animation frame into `artifacts/`
- `node tests/mock.mjs && python3 tests/gif.py`: the staged look clip (needs Pillow)
