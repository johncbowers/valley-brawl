# Valley Brawlers

A 2D platform brawler in 16-bit pixel art, set around Harrisonburg. John vs. Thomas on the JMU Quad.

Play: open `Valley Brawlers.html` in a browser. It is one offline file. One to four players: two on the keyboard, gamepads, or the computer.

- `npm install`, then `node build.mjs` rebuilds the game file.
- `npm test` checks the rules and plays computer matches; `node tests/browser.mjs` plays the built game in Chrome; `node tests/sprites.mjs` draws every pose to `artifacts/`.
- `src/sim.js` is the rules (60 steps a second, no drawing); `src/fighters.js` the move data; `src/sprites.js` the fighters' drawings; `src/quad2d.js` the stage; `src/view.js` the camera, effects and drawing; `src/main.js` menus and the game loop.
- `art/` holds the pictures of John and Thomas that John supplied. `python3 art/extract.py` turns them into `src/art.js`.

Font: Press Start 2P (SIL Open Font License 1.1, included in the built file).
