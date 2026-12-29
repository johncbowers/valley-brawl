// Fighter stats and moves. Distances in metres, speeds in m/s, times in 60ths of a second.
// A hitbox is [forward, up, radius] from the feet. Launch speed = (base + growth * damage/100) * 100/weight.
const hit = (startup, active, recovery, dmg, angle, base, growth, boxes, extra = {}) =>
  ({ startup, active, recovery, dmg, angle, base, growth, boxes, ...extra });

export const FIGHTERS = {
  john: {
    name: 'John', title: 'The Professor', weight: 104, run: 6.4, air: 5.6, jump: 11.6, gravity: 29, fall: 14,
    specials: ['Chalk Toss', 'Rolling Lectern', 'Paper Updraft', 'Elbow Patch Drop'],
    moves: {
      jab: hit(4, 3, 9, 4, 60, 4, 2.5, [[0.75, 1.25, 0.38]]),
      side: hit(13, 4, 20, 14, 38, 7, 9, [[0.95, 1.2, 0.52]], { charge: true, lunge: 3 }),
      up: hit(9, 5, 18, 11, 86, 7.5, 9.5, [[0.25, 2.0, 0.6]], { charge: true }),
      down: hit(8, 4, 17, 10, 28, 6, 7.5, [[0.75, 0.3, 0.45], [-0.6, 0.3, 0.4]], { charge: true, spread: true }),
      nair: hit(5, 9, 9, 8, 50, 5, 6, [[0.1, 0.95, 0.75]], { spread: true }),
      fair: hit(9, 4, 14, 11, 42, 6, 8, [[0.75, 1.1, 0.5]]),
      uair: hit(6, 5, 13, 9, 84, 6, 8, [[0.1, 1.95, 0.55]]),
      dair: hit(13, 5, 17, 12, -78, 6, 7, [[0.1, -0.1, 0.5]]),
      nspecial: hit(14, 1, 16, 0, 0, 0, 0, [], { shoot: 'chalk', limit: 2 }),
      sspecial: hit(14, 26, 22, 11, 48, 7, 7, [[0.85, 0.8, 0.6]], { dash: 10.5, prop: 'lectern', once: true }),
      uspecial: hit(6, 18, 6, 2, 80, 4, 1, [[0, 1.0, 0.95]], { rise: 15, multi: 5, prop: 'papers', helpless: true }),
      dspecial: hit(12, 60, 18, 13, 62, 6.5, 8, [[0.2, 0.45, 0.62]], { drop: true }),
    },
  },
  thomas: {
    name: 'Thomas', title: 'All Black Everything', weight: 98, run: 7.5, air: 6.4, jump: 12.2, gravity: 31, fall: 15,
    specials: ['Flung Cap', 'Wheel Spin', 'Hill Climb', 'Over the Wayfarers'],
    moves: {
      jab: hit(3, 3, 8, 3, 60, 4, 2.2, [[0.72, 1.2, 0.36]]),
      side: hit(11, 4, 18, 13, 36, 7, 9, [[1.05, 1.15, 0.48]], { charge: true, lunge: 4 }),
      up: hit(7, 5, 17, 10, 84, 7, 9, [[0.3, 1.9, 0.58]], { charge: true }),
      down: hit(6, 6, 15, 9, 24, 6, 7, [[0.7, 0.25, 0.45], [-0.7, 0.25, 0.45]], { charge: true, spread: true }),
      nair: hit(4, 10, 8, 7, 48, 5, 5.5, [[0.1, 0.9, 0.75]], { spread: true }),
      fair: hit(7, 4, 13, 10, 40, 6, 8, [[0.85, 0.95, 0.48]]),
      uair: hit(5, 5, 12, 8, 82, 6, 7.6, [[0.05, 1.95, 0.55]]),
      dair: hit(11, 6, 16, 10, -74, 6, 6.6, [[0.15, -0.1, 0.48]]),
      nspecial: hit(12, 1, 15, 0, 0, 0, 0, [], { shoot: 'cap', limit: 1 }),
      sspecial: hit(10, 26, 18, 2, 55, 5, 1.2, [[0.6, 0.65, 0.68]], { dash: 11.5, prop: 'wheel', multi: 6, finish: { dmg: 5, angle: 45, base: 7, growth: 6 } }),
      uspecial: hit(5, 20, 6, 2, 82, 4, 1, [[0.1, 1.0, 0.9]], { rise: 15.6, multi: 5, prop: 'wheel', helpless: true }),
      dspecial: hit(5, 26, 22, 0, 0, 0, 0, [], { counter: true }),
      riposte: hit(3, 5, 20, 9, 42, 8, 7.5, [[0.8, 1.1, 0.75]]),
    },
  },
};
