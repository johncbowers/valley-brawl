// Keyboard halves and gamepads all turn into the same small set of buttons.
import { createJoyRouter } from './joycons.js';
import { createJoyLink } from './joyhid.js';
const KEYS = {
  keys1: { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space'], attack: ['KeyF'], special: ['KeyG'], shield: ['KeyH', 'ShiftLeft'] },
  keys2: { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['ShiftRight', 'Numpad0', 'KeyM'], attack: ['Comma', 'Numpad1'], special: ['Period', 'Numpad2'], shield: ['Slash', 'Numpad3'] },
};
const held = new Set();
export function listen() {
  addEventListener('keydown', e => { held.add(e.code); if (/^(Arrow|Space|Slash)/.test(e.code) && !/BUTTON|SELECT|INPUT/.test(e.target.tagName)) e.preventDefault(); });
  addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => held.clear());
}
let hid;
try { hid=globalThis.navigator?.hid; } catch {} // Embedded pages may deny HID.
export const joyLink=createJoyLink(hid);
if(joyLink.available) globalThis.addEventListener('pagehide',joyLink.stop);
export let gamepadIssue='';
function devices() {
  try {
    gamepadIssue=typeof navigator.getGamepads==='function' ? '' : 'Gamepad access unavailable.';
    return navigator.getGamepads?.() || [];
  } catch {
    gamepadIssue='Gamepad access blocked. Open the game in its own tab.';
    return [];
  }
}
// Percent of each normalized Joy-Con axis. Movement starts above 25% in
// the simulation and menu/roll inputs need 60%, so keep the setting between.
export const JOY_ZONE = {min:25, max:60, step:5, initial:50};
const preference = 'valley-brawlers-joy-zone-';
const zones = {};
function validZone(percent) {
  return percent >= JOY_ZONE.min && percent <= JOY_ZONE.max && percent % JOY_ZONE.step === 0;
}
for (const hand of ['L','R','P']) {
  zones[hand] = JOY_ZONE.initial;
  try {
    const saved = Number(localStorage.getItem(preference+hand));
    if (validZone(saved)) zones[hand] = saved;
  } catch {} // Local files may not have access to browser storage.
}
export const joyZone = hand => zones[hand];
export function setJoyZone(hand,percent) {
  if (!Object.hasOwn(zones,hand) || !validZone(percent)) return;
  zones[hand] = percent;
  try { localStorage.setItem(preference+hand,String(percent)); } catch {}
}

const route = createJoyRouter();
let split = false;
export function setSideways(value) { split = value; }
export const pads = playing => route(devices(),split,playing,joyLink.pads());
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
    if(held.has(source==='keys1'?'KeyT':'KeyN')) out.taunt=true;
    return out;
  }
  const pad = (list || pads()).find(p => 'pad'+p.index === source);
  return pad ? readPad(pad) : neutral();
}

export function readPad(pad) {
  const out = neutral();
  const b = i => !!pad.buttons[i]?.pressed;
  // Axes are rotated into play orientation already. Keep full analog travel
  // outside the dead zone and let the digital D-pad bypass it.
  const axis = v => pad.joy ? (Math.abs(v) > joyZone(pad.joy)/100 ? v : 0)
    : (Math.abs(v || 0) < 0.25 ? 0 : v);
  out.x = b(15) - b(14) || axis(pad.axes[0]);
  out.y = b(12) - b(13) || axis(-pad.axes[1]);
  if(b(10)) out.taunt=true;
  out.attack = b(0); out.special = b(1); out.jump = b(2) || b(3); out.shield = b(4) || b(5) || b(6) || b(7);
  // Capture the intended side independently of speed, even on slow walks.
  if (pad.joy && (out.special || out.attack)) out.aim = {x:Math.sign(out.x), y:out.y};
  return out;
}
