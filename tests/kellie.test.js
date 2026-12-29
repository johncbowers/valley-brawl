import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, NO_INPUT, step } from '../src/sim.js';
import { FIGHTERS } from '../src/fighters.js';
import { PX } from '../src/arenas.js';
import { whipCurve } from '../src/field.js';

function move(distance,keys={},defense={},ticks=65) {
  const m=createMatch([{kind:'kellie'},{kind:'thomas'}],{arena:'western'});
  const [f,o]=m.fighters, shots=[];
  f.x=-distance/2; o.x=distance/2;
  f.face=Math.sign(distance); o.face=-f.face;
  let peak=0, impact;
  for(let n=0;n<ticks;n++){
    step(m,[n ? NO_INPUT : {...NO_INPUT,special:true,...keys},{...NO_INPUT,...defense}]);
    if(m.shots.length) shots.push({...m.shots[0]});
    if(o.damage && !impact) impact=f.t;
    peak=Math.max(peak,f.y);
  }
  return {m,f,o,peak,shots,impact};
}

test('Kellie can crack the tip once, from either side, with a weaker inside hit',()=>{
  for (const dir of [1,-1]) {
    const tip=move(3.18*dir),inner=move(2*dir);
    assert.equal(inner.o.damage,6);
    assert.equal(tip.o.damage,12);
    assert.equal(tip.impact,FIGHTERS.kellie.moves.nspecial.startup+1);
    assert.equal(move(3.84*dir).o.damage,0);
    assert.equal(move(3.18*dir,{}, {shield:true}).o.damage,0);
    assert.equal(move(3.18*dir,{}, {y:-1}).o.damage,0);
  }
});
test('the leather reaches the tip hitbox on every active tick and freezes on contact',()=>{
  const move=FIGHTERS.kellie.moves.nspecial;
  for(let t=move.startup+1;t<=move.startup+move.active;t++){
    const f={move,t}, [bx,by]=move.boxes.at(-1);
    assert.deepEqual(whipCurve(f).slice(-2),[bx*PX,-by*PX]);
    assert.deepEqual(whipCurve(f),whipCurve({...f,hitstop:3}));
  }
});
test('spinning trowel climbs, falls and only damages once',()=>{
  const miss=move(9.8,{x:1});
  assert.ok(miss.shots.length>24);
  assert.equal(miss.shots[0].type,'trowel');
  assert.ok(miss.shots[0].vy>0 && miss.shots.at(-1).vy<0);
  assert.equal(miss.o.damage,0);
  assert.equal(miss.m.shots.length,0);
  for (const dir of [1,-1]) {
    const hit=move(dir*5,{x:dir});
    assert.equal(hit.o.damage,7);
    assert.equal(hit.m.shots.length,0);
    assert.equal(move(dir*5,{x:dir},{shield:true}).o.damage,0);
  }
});
test('Test Pit digs in front, Rope Ascent returns from below',()=>{
  assert.equal(move(1.4,{y:-1}).o.damage,11);
  assert.equal(move(2.4,{y:-1}).o.damage,0);
  const recovery=move(5,{y:1},{},37);
  assert.ok(recovery.peak>3.3);
  assert.equal(recovery.f.state,'helpless');
});
