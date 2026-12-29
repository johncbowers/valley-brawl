// Computer opponents press the same buttons a person does.
import { STAGE } from './sim.js';

export const LEVELS = { Easy: { think: 26, aim: 0.45, guard: 0.05 }, Medium: { think: 14, aim: 0.72, guard: 0.25 }, Hard: { think: 7, aim: 0.95, guard: 0.5 } };

export function createCpu(level = 'Medium', random = Math.random) {
  const skill = LEVELS[level];
  let wait = 0, plan = {}, release = 0;
  return function think(m, me) {
    const out = { x: 0, y: 0, jump: false, attack: false, special: false, shield: false };
    if (me.state === 'gone') return out;
    const inward = -Math.sign(me.x) || 1;
    if (me.state === 'ledge') { if (me.t > 14 + skill.think) out.y = 1; return out; }
    // Getting home beats everything else.
    if (!me.ground && Math.abs(me.x) > STAGE.half - 0.1) {
      out.x = inward;
      if (me.state === 'free' && me.vy < 0) {
        if (me.jumps > 0 && me.y < 0.6) out.jump = m.frame % 4 === 0;
        else if (me.y < -0.9 && me.jumps <= 0) { out.y = 1; out.special = m.frame % 4 === 0; }
      }
      return out;
    }
    const foes = m.fighters.filter(f => f !== me && f.stocks > 0 && f.state !== 'gone' && f.state !== 'respawn');
    if (!foes.length) return out;
    const foe = foes.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
    const dx = foe.x - me.x, dy = foe.y - me.y, dir = Math.sign(dx) || 1, dist = Math.abs(dx);
    if (release > 0) { release--; return { ...out, ...plan, attack: false, special: false, jump: false }; }
    if (--wait > 0) return { ...out, ...plan };
    wait = Math.round(skill.think * (0.6 + random() * 0.8));
    plan = {};
    const tap = keys => { plan = {}; release = 3; return { ...out, ...keys }; };
    const threatened = foe.state === 'attack' && dist < 2 && Math.abs(dy) < 1.6;
    if (threatened && me.ground && random() < skill.guard) { plan = { shield: true }; wait = 16; return { ...out, ...plan }; }
    const sure = random() < skill.aim;
    if (sure && dist < 1.5 && Math.abs(dy) < 1.1) {
      const r = random();
      if (!me.ground) return tap({ x: r < 0.6 ? dir : 0, attack: true });
      if (foe.damage > 80 && r < 0.6) return tap({ x: dir, attack: true });
      if (r < 0.35) return tap({ attack: true });
      if (r < 0.6) return tap({ x: dir, attack: true });
      if (r < 0.75) return tap({ y: -1, attack: true });
      return tap({ y: 1, attack: true });
    }
    if (sure && dist < 1.1 && dy > 0.8 && dy < 3) return tap(random() < 0.5 && me.ground ? { jump: true } : { y: 1, attack: true });
    if (sure && !me.ground && dist < 0.8 && dy < -0.8 && Math.abs(me.x) < STAGE.half - 1) return tap({ y: -1, attack: true });
    if (sure && dist > 3.5 && Math.abs(dy) < 1.2) {
      const r = random();
      if (r < 0.3) return tap({ special: true });
      if (r < 0.42 && Math.abs(me.x + dir * 5) < STAGE.half) return tap({ x: dir, special: true });
    }
    if (dy > 1.3 && me.ground && random() < 0.6) return tap({ x: dir * 0.6, jump: true });
    // Follow, but don't walk off the terrace after someone.
    const ahead = me.x + dir * 0.9;
    plan = Math.abs(ahead) > STAGE.half ? {} : dy < -1 && me.floor && me.ground ? { y: -1 } : dist > 0.9 ? { x: dir } : {};
    return { ...out, ...plan };
  };
}
