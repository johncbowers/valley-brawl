// Key poses, blended quickly. Angles in radians: negative x swings a limb forward, +z lifts the left arm, -z the right.
import { JOINTS } from './body.js';

const STANCE = { y: -0.07, spine: [0.12, 0, 0], chest: [0.08, -0.25, 0], head: [-0.1, 0.25, 0], armL: [-0.75, 0, 0.28], foreL: [-1.65, 0, 0], armR: [-0.35, 0, -0.3], foreR: [-1.85, 0, 0], legL: [-0.5, 0, 0.12], shinL: [0.62, 0, 0], footL: [-0.12, 0, 0], legR: [0.12, 0, -0.14], shinR: [0.5, 0, 0], footR: [-0.4, 0, 0] };
const P = (o, base = STANCE) => ({ ...base, ...o });
const GUARD = { armL: [-1.1, 0, 0.1], foreL: [-1.9, 0, 0] };
const FALL = P({ y: 0, armL: [-0.6, 0, 1.2], armR: [-0.6, 0, -1.2], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0], legL: [-0.7, 0, 0.1], shinL: [0.9, 0, 0], legR: [0.1, 0, -0.1], shinR: [0.6, 0, 0] });

const PUNCH = [P({ chest: [0.05, 0.5, 0], armR: [0.6, 0, -0.4], foreR: [-2.1, 0, 0] }), P({ hips: [0.05, 0.3, 0], chest: [0.1, 0.6, 0], armR: [-1.55, 0, 0.1], foreR: [-0.05, 0, 0], ...GUARD })];
const RISE = [P({ y: -0.24, spine: [0.4, 0, 0], armR: [0.5, 0, -0.3], foreR: [-1.2, 0, 0], legL: [-1, 0, 0.1], shinL: [1.2, 0, 0], legR: [-0.3, 0, -0.1], shinR: [1.1, 0, 0] }), P({ y: 0.04, spine: [-0.2, 0, 0], chest: [-0.15, 0.4, 0], head: [-0.5, 0, 0], armR: [-3.0, 0, -0.05], foreR: [-0.15, 0, 0], armL: [0.3, 0, 0.5], legL: [-0.1, 0, 0.1], shinL: [0.1, 0, 0] })];
const LOWKICK = [P({ y: -0.35, spine: [0.45, 0, 0], legL: [-1.7, 0, 0.2], shinL: [2, 0, 0], legR: [-0.8, 0, -0.1], shinR: [1.9, 0, 0] }), P({ y: -0.42, spine: [0.1, 0, 0], armL: [0.6, 0, 0.8], armR: [0.6, 0, -0.8], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0], legL: [-1.45, 0, 0], shinL: [0.05, 0, 0], legR: [-1.0, 0, -0.1], shinR: [2.1, 0, 0] })];
const STAR = [P({ y: 0, legL: [-1.5, 0, 0], shinL: [1.8, 0, 0], legR: [-1.4, 0, 0], shinR: [1.8, 0, 0] }), P({ y: 0, armL: [-0.2, 0, 1.6], armR: [-0.2, 0, -1.6], foreL: [0, 0, 0], foreR: [0, 0, 0], legL: [-0.2, 0, 0.85], legR: [-0.2, 0, -0.85], shinL: [0, 0, 0], shinR: [0, 0, 0] })];
const KICK = [P({ y: 0, hips: [0, -0.4, 0], legR: [-1.5, 0, 0], shinR: [2, 0, 0] }), P({ y: 0, hips: [-0.3, 0.6, 0], spine: [-0.25, 0, 0], legR: [-1.6, 0, -0.1], shinR: [0, 0, 0], footR: [0.3, 0, 0], armL: [0.3, 0, 0.7], armR: [0.5, 0, -0.7], legL: [0.3, 0, 0.1], shinL: [0.4, 0, 0] })];
const STOMP = [P({ y: 0.05, legL: [-1.7, 0, 0.1], shinL: [2, 0, 0], legR: [-1.7, 0, -0.1], shinR: [2, 0, 0], armL: [-2.6, 0, 0.4], armR: [-2.6, 0, -0.4] }), P({ y: 0, legL: [-0.1, 0, 0.04], shinL: [0, 0, 0], footL: [0.6, 0, 0], legR: [-0.1, 0, -0.04], shinR: [0, 0, 0], footR: [0.6, 0, 0], armL: [-2.2, 0, 1], armR: [-2.2, 0, -1] })];
const FLIPKICK = [P({ y: 0, legL: [-1.4, 0, 0], shinL: [1.9, 0, 0] }), P({ y: 0.1, hips: [-1.1, 0, 0], legL: [-1.9, 0, 0], shinL: [0, 0, 0], legR: [0.4, 0, 0], armL: [0.8, 0, 0.6], armR: [0.8, 0, -0.6] })];
const THROW = [P({ chest: [-0.1, -0.7, 0], armR: [-2.7, 0, -0.5], foreR: [-1.2, 0, 0] }), P({ hips: [0.1, 0.3, 0], chest: [0.25, 0.6, 0], armR: [-1.1, 0, 0.2], foreR: [-0.1, 0, 0] })];
const PUSH = [P({ y: -0.12, spine: [0.3, 0, 0], armL: [-0.6, 0, 0.1], armR: [-0.6, 0, -0.1] }), P({ y: -0.14, spine: [0.4, 0, 0], chest: [0.1, 0, 0], head: [-0.5, 0, 0], armL: [-1.7, 0, 0.05], armR: [-1.7, 0, -0.05], foreL: [-0.35, 0, 0], foreR: [-0.35, 0, 0], run: 1 })];
const RIDE = [P({ y: -0.2, spine: [0.4, 0, 0] }), P({ y: 0.1, spine: [0.7, 0, 0], chest: [0.3, 0, 0], head: [-0.8, 0, 0], armL: [-1.3, 0, 0.15], armR: [-1.3, 0, -0.15], foreL: [-0.4, 0, 0], foreR: [-0.4, 0, 0], legL: [-1.2, 0, 0.2], shinL: [1.5, 0, 0], legR: [-0.7, 0, -0.2], shinR: [1.4, 0, 0] })];

const MOVES = {
  john: {
    jab: PUNCH, up: RISE, down: LOWKICK, nair: STAR, fair: PUNCH, uair: RISE, dair: STOMP, nspecial: THROW, sspecial: PUSH,
    // The big one: a full elbow swing, patch first.
    side: [P({ hips: [0, -0.5, 0], chest: [-0.1, -0.9, 0], armR: [0.3, 0, -1.2], foreR: [-2.3, 0, 0], legL: [-0.8, 0, 0.1] }), P({ hips: [0.1, 0.6, 0], spine: [0.2, 0.3, 0], chest: [0.1, 0.8, 0], armR: [-1.6, 0, -0.5], foreR: [-2.5, 0, 0], armL: [0.4, 0, 0.6], legL: [-0.9, 0, 0.1], shinL: [0.8, 0, 0], legR: [0.6, 0, -0.1], shinR: [0.1, 0, 0] })],
    uspecial: [RISE[0], P({ y: 0.05, armL: [-2.8, 0, 0.6], armR: [-2.8, 0, -0.6], foreL: [-0.2, 0, 0], foreR: [-0.2, 0, 0], head: [-0.5, 0, 0], legL: [-0.6, 0, 0.1], shinL: [1, 0, 0], legR: [0.2, 0, 0], shinR: [0.4, 0, 0] })],
    dspecial: [P({ y: 0.05, spine: [-0.3, 0, 0], armR: [-2.9, 0, -0.2], foreR: [-2.4, 0, 0], armL: [-1, 0, 0.9] }), P({ y: 0.1, hips: [1.15, 0, 0], armR: [-1.6, 0, -0.1], foreR: [-2.5, 0, 0], armL: [0.6, 0, 1], legL: [0.2, 0, 0.2], shinL: [0.6, 0, 0], legR: [0, 0, -0.2], shinR: [1, 0, 0] })],
  },
  thomas: {
    jab: PUNCH, up: FLIPKICK, down: LOWKICK, nair: STAR, side: KICK, fair: KICK, uair: FLIPKICK, dair: STOMP, nspecial: THROW, sspecial: RIDE, uspecial: RIDE,
    dspecial: [P({ y: -0.02 }), P({ y: 0, spine: [0, 0, 0], chest: [0, 0.2, 0], head: [0.28, 0.35, 0], armR: [-2.0, 0, 0.42], foreR: [-2.15, 0, 0], armL: [0.1, 0, 0.12], foreL: [-0.4, 0, 0], legL: [-0.1, 0, 0.08], shinL: [0.1, 0, 0], legR: [0.05, 0, -0.1], shinR: [0.05, 0, 0] })],
    riposte: KICK,
  },
};
const WIN = {
  john: P({ y: 0, spine: [-0.05, 0, 0], chest: [-0.05, 0.15, 0], head: [0, 0, 0], armR: [-2.9, 0, -0.35], foreR: [-0.35, 0, 0], armL: [0.35, 0, 0.55], foreL: [-1.5, 0, -0.6], legL: [-0.05, 0, 0.12], shinL: [0.05, 0, 0], legR: [0, 0, -0.1], shinR: [0, 0, 0], footL: [0, 0, 0], footR: [0, 0, 0] }),
  thomas: P({ y: 0, spine: [-0.06, 0, 0], chest: [-0.04, 0, 0], head: [-0.05, 0.1, 0], armR: [-0.75, 0, 0.35], foreR: [-1.75, 0.0, 0.5], armL: [-0.72, 0, -0.35], foreL: [-1.6, 0, -0.5], legL: [-0.02, 0, 0.13], shinL: [0, 0, 0], legR: [0, 0, -0.13], shinR: [0, 0, 0], footL: [0, 0, 0], footR: [0, 0, 0] }),
};
const REST = { y: 0, spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], armL: [0.04, 0, 0.13], foreL: [-0.28, 0, 0], armR: [0.04, 0, -0.13], foreR: [-0.28, 0, 0], legL: [0, 0, 0.05], shinL: [0.02, 0, 0], legR: [0, 0, -0.05], shinR: [0.02, 0, 0], footL: [0, 0, 0], footR: [0, 0, 0] };

export function targetPose(f, time) {
  const breath = Math.sin(time * 2.6 + f.slot * 2);
  let pose = STANCE, speed = 16, tilt = 0, spin = 0;
  const stride = (k, lean) => {
    const a = f.x * 3.1 * f.face, s = Math.sin(a), c = Math.cos(a);
    return P({ y: -0.05 + Math.abs(c) * 0.05, spine: [lean, 0, 0], chest: [0.06, s * 0.35, 0], head: [-lean, 0, 0], armL: [s * 1.1 * k, 0, 0.2], armR: [-s * 1.1 * k, 0, -0.2], foreL: [-1.5, 0, 0], foreR: [-1.5, 0, 0], legL: [-s * 1.0 * k - 0.15, 0, 0.03], shinL: [0.35 + Math.max(0, c) * 1.4 * k, 0, 0], footL: [0, 0, 0], legR: [s * 1.0 * k - 0.15, 0, -0.03], shinR: [0.35 + Math.max(0, -c) * 1.4 * k, 0, 0], footR: [0, 0, 0] });
  };
  if (f.state === 'attack') {
    const v = f.move, [wind, hit] = MOVES[f.kind][f.moveId], end = v.startup + v.active;
    if (f.t <= v.startup) { pose = wind; speed = 26; }
    else if (f.t <= end + v.recovery * 0.35) { pose = hit; speed = 55; if (hit.run) pose = { ...stride(0.9, 0.35), armL: hit.armL, armR: hit.armR, foreL: hit.foreL, foreR: hit.foreR }; }
    else speed = 13;
    if (f.t > v.startup && f.t <= end) {
      if (f.moveId === 'nair') spin = (f.t - v.startup) / v.active * Math.PI * 2;
      if (v.rise) spin = (f.t - v.startup) / v.active * Math.PI * 4;
    }
    if (f.charge && f.t < v.startup) tilt = Math.sin(time * 70) * 0.012;
  } else if (f.state === 'stun') {
    pose = P({ y: 0, spine: [-0.4, 0, 0], head: [-0.5, 0, 0], armL: [-1.4, 0, 0.9], armR: [-1.4, 0, -0.9], foreL: [-0.4, 0, 0], foreR: [-0.4, 0, 0], legL: [-1.1, 0, 0.2], shinL: [0.8, 0, 0], legR: [-0.6, 0, -0.2], shinR: [0.9, 0, 0] });
    speed = 40; if (!f.ground && f.launched > 10) tilt = -f.stun * 0.17;
  } else if (f.state === 'shield') pose = P({ y: -0.2, spine: [0.3, 0, 0], armL: [-1.5, 0, -0.35], armR: [-1.5, 0, 0.35], foreL: [-1.9, 0, 0], foreR: [-1.9, 0, 0], legL: [-0.8, 0, 0.15], shinL: [1.1, 0, 0], legR: [-0.2, 0, -0.15], shinR: [1, 0, 0] });
  else if (f.state === 'roll' || f.state === 'landing') { pose = P({ y: -0.36, spine: [0.7, 0, 0], legL: [-1.6, 0, 0.1], shinL: [2, 0, 0], legR: [-1.1, 0, -0.1], shinR: [2, 0, 0] }); speed = 30; if (f.state === 'roll') tilt = Math.min(1, f.t / 20) * Math.PI * 2 * f.roll * f.face; }
  else if (f.state === 'dodge') { pose = P({ y: 0, spine: [-0.3, 0, 0.4], legL: [-1.2, 0, 0], shinL: [1.6, 0, 0], legR: [-0.8, 0, 0], shinR: [1.6, 0, 0] }); }
  else if (f.state === 'dazed') { pose = P({ y: -0.12, spine: [0.45, 0, Math.sin(time * 5) * 0.15], head: [0.4, 0, Math.sin(time * 5 + 1) * 0.3], armL: [0.1, 0, 0.2], armR: [0.1, 0, -0.2], foreL: [-0.2, 0, 0], foreR: [-0.2, 0, 0] }); }
  else if (f.state === 'ledge') { pose = P({ y: 0, spine: [0, 0, 0], armL: [-2.95, 0, 0.12], armR: [-2.95, 0, -0.12], foreL: [-0.15, 0, 0], foreR: [-0.15, 0, 0], head: [-0.4, 0, 0], legL: [-0.4, 0, 0], shinL: [0.8, 0, 0], legR: [0, 0, 0], shinR: [0.4, 0, 0] }); speed = 40; }
  else if (f.state === 'helpless') pose = FALL;
  else if (!f.ground && f.state === 'free') pose = f.vy > 1 ? P({ y: 0.02, armL: [-1.6, 0, 0.5], armR: [-0.2, 0, -0.6], legL: [-1.3, 0, 0], shinL: [1.6, 0, 0], legR: [0.3, 0, 0], shinR: [0.6, 0, 0], footR: [0.4, 0, 0] }) : FALL;
  else if (f.crouch) pose = P({ y: -0.36, spine: [0.5, 0, 0], legL: [-1.6, 0, 0.15], shinL: [2, 0, 0], legR: [-0.9, 0, -0.15], shinR: [1.9, 0, 0] });
  else if (Math.abs(f.vx) > 0.8) { pose = stride(Math.min(1, Math.abs(f.vx) / 6), 0.22); speed = 24; }
  else pose = P({ y: STANCE.y + breath * 0.008, chest: [0.08 + breath * 0.02, -0.25, 0], armL: [-0.75 + breath * 0.04, 0, 0.28] });
  return { pose, speed, tilt, spin };
}
export const restPose = (kind, time, slot = 0) => ({ ...REST, chest: [Math.sin(time * 2 + slot) * 0.015, 0, 0] });
export const winPose = kind => WIN[kind];

export function applyPose(model, pose, speed, dt) {
  const k = 1 - Math.exp(-speed * dt), now = model.pose || (model.pose = { y: 0 });
  now.y += ((pose.y || 0) - now.y) * k;
  model.bones.hips.position.y = 0.94 + now.y;
  for (const j of JOINTS) {
    const to = pose[j] || [0, 0, 0], at = now[j] || (now[j] = [0, 0, 0]);
    for (let i = 0; i < 3; i++) at[i] += (to[i] - at[i]) * k;
    model.bones[j].rotation.set(...at);
  }
}
