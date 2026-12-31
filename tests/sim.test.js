import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, step, launchSpeed, STAGE } from '../src/sim.js';
import { createCpu } from '../src/cpu.js';
import { FIGHTERS } from '../src/fighters.js';

const seeded = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const place = (f, x, y = 0) => Object.assign(f, { x, y, ground: y === 0, floor: null, vx: 0, vy: 0 });
const duel = (a = 'john', b = 'thomas') => { const m = createMatch([{ kind: a }, { kind: b }]); place(m.fighters[0], -0.5); place(m.fighters[1], 0.5); m.fighters[0].face = 1; m.fighters[1].face = -1; return m; };
const run = (m, n, a = {}, b = {}) => { const all = []; for (let i = 0; i < n; i++) all.push(...step(m, [typeof a === 'function' ? a(i) : a, typeof b === 'function' ? b(i) : b].map(v => ({ x: 0, y: 0, ...v })))); return all; };
const tap = (keys) => i => i === 0 ? keys : {};

test('a jab adds damage and a side attack sends a hurt rival further', () => {
  const m = duel();
  run(m, 30, tap({ attack: true }));
  assert.equal(m.fighters[1].damage, 4);
  const h = FIGHTERS.john.moves.side;
  assert.ok(launchSpeed({ damage: 120, spec: FIGHTERS.thomas }, h) > launchSpeed({ damage: 0, spec: FIGHTERS.thomas }, h) * 2);
});

test('a side attack at centre stage knocks out late, not early', () => {
  const koAt = damage => { const m = duel(); m.fighters[1].damage = damage; run(m, 200, tap({ x: 1, attack: true })); return m.fighters[1].falls; };
  assert.equal(koAt(20), 0);
  assert.equal(koAt(170), 1);
});

test('holding attack charges it', () => {
  const quick = duel(), held = duel();
  run(quick, 90, tap({ x: 1, attack: true }));
  run(held, 90, i => i < 60 ? { x: i ? 0 : 1, attack: true } : {});
  assert.ok(held.fighters[1].damage > quick.fighters[1].damage);
});

test('a shield blocks damage and breaks if held too long', () => {
  const m = duel();
  run(m, 10, {}, { shield: true });
  run(m, 40, tap({ x: 1, attack: true }), { shield: true });
  assert.equal(m.fighters[1].damage, 0);
  assert.ok(run(m, 400, {}, { shield: true }).some(e => e.type === 'break'));
});

test('every fighter can get back from below the ledge with an up special', () => {
  for (const kind of Object.keys(FIGHTERS)) {
    const m = createMatch([{ kind }, { kind }]);
    place(m.fighters[0], -STAGE.half - 2.2, -2.5); m.fighters[0].ground = false; m.fighters[0].jumps = 0;
    run(m, 100, i => i === 0 ? { x: 1, y: 1, special: true } : { x: 1 });
    assert.equal(m.fighters[0].falls, 0, kind);
    assert.ok(m.fighters[0].y >= -1.8, kind + ' reached the ledge');
  }
});

test('nobody passes through the terrace wall', () => {
  const m = duel();
  place(m.fighters[0], STAGE.half + 0.5, -3); m.fighters[0].ground = false; m.fighters[0].ledgeWait = 999;
  for (let i = 0; i < 20; i++) { run(m, 1, { x: -1 }); if (m.fighters[0].state !== 'gone') assert.ok(m.fighters[0].x >= STAGE.half); }
});

test('the flung cap comes back and only one is out at a time', () => {
  const m = duel('thomas', 'john'); place(m.fighters[1], 5);
  run(m, 20, tap({ x: 1, special: true }));
  assert.equal(m.shots.length, 1);
  run(m, 12); run(m, 2, tap({ x: 1, special: true }));
  assert.equal(m.shots.length, 1);
  run(m, 150);
  assert.equal(m.shots.length, 0);
});

test('an icosahedron bursts and its blast reaches a rival it never touched', () => {
  const m = duel('john', 'thomas'); let hitAt = null; place(m.fighters[0], -4); place(m.fighters[1], 5);
  for (let i = 0; i < 90; i++) { const e = run(m, 1, i ? {} : { special: true }).find(v => v.type === 'shatter'); if (e) hitAt = e.x; }
  assert.ok(hitAt > -2 && hitAt < 5, 'burst on the ground');
  const n = duel('john', 'thomas'); place(n.fighters[0], -4); place(n.fighters[1], hitAt + 1.1);
  run(n, 90, tap({ special: true })); assert.ok(n.fighters[1].damage > 0);
});

test('a power chord hits at range and weakens with distance', () => {
  const at = d => { const m = duel('thomas', 'john'); place(m.fighters[0], -4.8); place(m.fighters[1], -4.8 + d); run(m, 80, tap({ special: true })); return m.fighters[1].damage; };
  assert.ok(at(2) > at(5) && at(5) > 0); assert.equal(at(9.5), 0);
});

test('everyone gets exactly one extra jump in the air', () => {
  for (const kind of Object.keys(FIGHTERS)) { const m = duel(kind, kind); let jumps = 0; for (let i = 0; i < 40; i++) jumps += run(m, 1, { jump: i % 10 === 0 }).filter(e => e.type === 'jump' && e.slot === 0).length; assert.equal(jumps, 2); }
});

test('the wayfarers counter turns a hit around', () => {
  const m = duel('john', 'thomas');
  run(m, 80, tap({ x: 1, attack: true }), tap({ y: -1, special: true }));
  assert.equal(m.fighters[1].damage, 0);
  assert.ok(m.fighters[0].damage > 0);
});

test('platforms can be dropped through', () => {
  const m = createMatch([{ kind: 'john' }, { kind: 'thomas' }]);
  assert.equal(m.fighters[0].y, STAGE.layouts[0][0][1]);
  run(m, 60, { y: -1 });
  assert.equal(m.fighters[0].y, 0);
});

test('balconies carry a standing fighter, and the bell rings before they rearrange', () => {
  const m = createMatch([{ kind: 'john' }, { kind: 'thomas' }]), f = m.fighters[0]; let bell = 0, far = 0;
  for (let i = 0; i < 1300; i++) {
    if (run(m, 1).some(e => e.type === 'bell')) bell = m.frame;
    assert.equal(f.y, m.platforms[0].y); assert.ok(f.ground && Math.abs(f.x - m.platforms[0].x) < 0.05);
    if (!far && Math.abs(f.x + 3.1) > 0.5) far = m.frame;
  }
  assert.ok(bell && far > bell);
});

test('computer matches of two and four finish, and hits decide them', () => {
  const lengths = [], wins = { john: 0, thomas: 0 };
  for (let seed = 1; seed <= 24; seed++) {
    const picks = seed % 4 === 0 ? ['john', 'thomas', 'john', 'thomas'] : seed % 2 ? ['john', 'thomas'] : ['thomas', 'john'];
    const m = createMatch(picks.map(kind => ({ kind })));
    const brains = picks.map((_, i) => createCpu('Medium', seeded(seed * 100 + i)));
    while (!m.over && m.frame < 60 * 60 * 8) {
      step(m, m.fighters.map((f, i) => brains[i](m, f)));
      for (const f of m.fighters) assert.ok(Number.isFinite(f.x + f.y + f.vx + f.vy));
    }
    assert.ok(m.over, 'seed ' + seed + ' finished');
    lengths.push(m.frame / 60);
    if (m.winner !== null) wins[m.fighters[m.winner].kind]++;
    assert.ok(m.fighters.reduce((n, f) => n + f.kos, 0) > 0);
  }
  console.log('match seconds', lengths.map(Math.round).join(' '), 'wins', wins);
});

test('Sloth Express travels away and back and hits a rival only once', () => {
  for (const dir of [1,-1]) {
    const m = duel('will','maddy'), [will,opponent] = m.fighters;
    place(will, -2*dir);
    place(opponent, 1*dir);
    run(m, 1, tap({ x:dir, special:true }));
    const distances = [];
    for (let i=0; i<62; i++) {
      run(m, 1);
      assert.ok(m.shots.length<=1);
      if (!m.shots.length) continue;
      const [s] = m.shots;
      assert.equal(s.type,'sloth');
      distances.push((s.x-will.x)*dir);
    }
    assert.equal(distances.length,will.spec.moves.sspecial.active);
    assert.ok(Math.max(...distances)>4);
    assert.equal(distances[0],distances.at(-1));
    assert.equal(opponent.damage,9);
    assert.equal(m.shots.length,0);
  }
});

test('interrupting Will returns the plush to his pack', () => {
  const m=duel('will','john');
  place(m.fighters[1],4);
  run(m,17,tap({x:1,special:true}));
  assert.equal(m.shots[0].type,'sloth');
  place(m.fighters[1],0.4);
  run(m,7,{},tap({attack:true}));
  assert.ok(m.fighters[0].damage>0);
  assert.equal(m.shots.length,0);
});

test('Cigar Break grows and hits only once', () => {
  const m=duel('chris','will');
  place(m.fighters[1],2.5);
  run(m,20,tap({special:true}));
  const [s]=m.shots, start=s.r;
  assert.equal(s.type,'smoke');
  run(m,40);
  assert.ok(s.r>start);
  assert.equal(m.fighters[1].damage,6);
});

test('the camera flash and flashlight hit at their own ranges', () => {
  for (const [kind,damage,reach] of [['will',7,1.4],['maddy',5,2.2]]) {
    const m=duel(kind,'john');
    place(m.fighters[1],reach-0.5);
    run(m,30,tap({special:true}));
    assert.equal(m.fighters[1].damage,damage);
    assert.equal(m.shots.length,0);
  }
});
