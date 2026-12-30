// Keyboard halves and gamepads all turn into the same small set of buttons.
import { createJoyRouter } from './joycons.js';
const KEYS = {
  keys1: { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space'], attack: ['KeyF'], special: ['KeyG'], shield: ['KeyH', 'ShiftLeft'] },
  keys2: { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['ShiftRight', 'Numpad0', 'KeyM'], attack: ['Comma', 'Numpad1'], special: ['Period', 'Numpad2'], shield: ['Slash', 'Numpad3'] },
};
const held = new Set();
export function listen() {
  addEventListener('keydown', e => { held.add(e.code); if (/^(Arrow|Space|Slash)/.test(e.code) && !/BUTTON|SELECT/.test(e.target.tagName)) e.preventDefault(); });
  addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => held.clear());
}
function devices() {
  try { return navigator.getGamepads?.() || []; }
  catch { return []; } // A browser policy may block pads. Keyboard play still works.
}
const route = createJoyRouter();
let split = false;
export function setSideways(value) { split = value; }
export const pads = playing => route(devices(),split,playing);
function neutral() {
  return { x: 0, y: 0, jump: false, attack: false, special: false, shield: false };
}
export function read(source, list) {
  const map = KEYS[source];
  if (map) {
    const out = neutral();
    const on = k => map[k].some(c => held.has(c));
    out.x = on('right') - on('left'); out.y = on('up') - on('down');
    for (const b of ['jump', 'attack', 'special', 'shield']) out[b] = on(b);
    return out;
  }
  const pad = (list || pads()).find(p => 'pad'+p.index === source);
  return pad ? readPad(pad) : neutral();
}

export function readPad(pad) {
  const out = neutral();
  const b = i => !!pad.buttons[i]?.pressed, dead = v => Math.abs(v || 0) < 0.25 ? 0 : v;
  out.x = b(15) - b(14) || dead(pad.axes[0]); out.y = b(12) - b(13) || -dead(pad.axes[1]);
  out.attack = b(0); out.special = b(1); out.jump = b(2) || b(3); out.shield = b(4) || b(5) || b(6) || b(7);
  return out;
}
