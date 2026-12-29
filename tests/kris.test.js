import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, step, NO_INPUT } from '../src/sim.js';
import { contactBoxes, FIGHTERS } from '../src/fighters.js';
import { companions } from '../src/pack.js';
import { PX } from '../src/view.js';

function duel(distance, face = 1) {
  const m = createMatch([{kind:'kris'}, {kind:'john'}], {arena:'western'});
  const [f,o] = m.fighters;
  f.x = -distance / 2; o.x = distance / 2; f.face = face;
  return {m,f,o};
}
function play(m, keys, ticks, defense = {}) {
  for (let n=0; n<ticks; n++)
    step(m, [n ? NO_INPUT : {...NO_INPUT,...keys}, {...NO_INPUT,...defense}]);
}

test('Kris has two visible flanks through movement, defense, attacks and recovery',()=>{
  for (const face of [1,-1]) {
    const {f} = duel(4,face);
    const check = () => {
      const dogs = companions(f, 0, PX);
      assert.equal(dogs.length,2);
      assert.ok(dogs[0].x < dogs[1].x || f.state === 'ledge');
      for (const d of dogs) {
        assert.ok(Number.isInteger(d.pose) && d.pose >= 0 && d.pose < 16);
        assert.ok(Number.isFinite(d.x+d.y) && Math.abs(d.dir)===1);
      }
    };
    for (const state of ['free','stun','roll','dodge','shield','dazed','respawn','landing','ledge','helpless']) {
      Object.assign(f,{state, roll:face, ground:true, vx:0}); check();
      f.vx=5; check(); f.ground=false; f.vy=4; check(); f.vy=-4; check();
    }
    for (const [moveId,move] of Object.entries(FIGHTERS.kris.moves)) {
      Object.assign(f,{state:'attack',move,moveId,ground:!moveId.endsWith('air'),vx:0});
      for (f.t=0;f.t<=move.startup+move.active+move.recovery;f.t++) {
        check();
        if (move.shoot || f.t<=move.startup || f.t>move.startup+move.active) continue;
        const pets=companions(f, 0, PX);
        for(const [x,y] of contactBoxes(move,f.t)) {
          // A real dog must be at every hit location on every active tick.
          assert.ok(pets.some(p=>Math.abs(p.x-x*PX*face)<26 && -p.y<=y*PX && -p.y+60>=y*PX),moveId);
        }
      }
    }
  }
});

test('the pair stays on a moving platform even at its outer lip',()=>{
  const {f} = duel(4);
  f.floor = { x:2.3, half:0.94 };
  for (const dir of [-1,1]) {
    f.x=f.floor.x+dir*f.floor.half;
    const dogs=companions(f,10,PX);
    assert.ok(dogs[1].x-dogs[0].x>47);
    for(const d of dogs) assert.ok(Math.abs(f.x+d.x/PX-f.floor.x)<f.floor.half);
  }
});
test('pounce connects close and far in both directions, with a finite reach',()=>{
  for(const dir of [-1,1]) for(const dist of [0.2,1.98,2.35]) {
    const {m,o}=duel(dir*dist,dir);
    play(m,{attack:true,x:dir},26);
    assert.equal(o.damage,dist>2?0:13);
  }
});
test('charging holds dogs in anticipation until release',()=>{
  const {m,f,o}=duel(1.5);
  const input={...NO_INPUT,x:1,attack:true};
  for(let n=0;n<31;n++)step(m,[input,NO_INPUT]);
  assert.ok(f.charge>0); assert.equal(o.damage,0);
  const ready=companions(f,0,PX);
  assert.deepEqual(ready,companions(f,100,PX));
  play(m,{},15);
  assert.ok(o.damage>13);
});
test('Roundup catches front and back once per target and respects shields',()=>{
  const m=createMatch([{kind:'kris'},{kind:'phil'},{kind:'will'},{kind:'john'}],{arena:'western'});
  m.fighters.forEach((f,i)=>f.x=[0,-1.5,0.4,1.4][i]);
  for(let i=0;i<70;i++)step(m,[{...NO_INPUT,special:i===0,y:-1},NO_INPUT,NO_INPUT,{...NO_INPUT,shield:true}]);
  assert.deepEqual(m.fighters.map(f=>f.damage),[0,9,9,0]);
});
test('cardinal dives under a standing guard height and climbs back, with one flight allowed',()=>{
  const {m}=duel(10);
  const path=[];
  for(let i=0;i<90;i++){
    step(m,[{...NO_INPUT,special:i===0||i===49},NO_INPUT]);
    assert.ok(m.shots.length<=1);
    if(m.shots.length)path.push(m.shots[0].y);
  }
  assert.ok(path[0]>2 && Math.min(...path)<0.8 && path.at(-1)>2);
  assert.equal(m.shots.length,0);
  for(const dir of [-1,1]) for(const shield of [false,true]) {
    const {m,o}=duel(dir*5,dir);
    play(m,{special:true},65,{y:shield?0:-1,shield});
    assert.equal(o.damage,shield?0:7); assert.equal(m.shots.length,0);
  }
});
test('Double Bound provides vertical recovery and spends it',()=>{
  const {m,f}=duel(6);
  play(m,{special:true,y:1},38);
  assert.equal(f.state,'helpless'); assert.ok(f.y>3);
});
