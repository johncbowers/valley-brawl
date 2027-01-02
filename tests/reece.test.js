import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,step,NO_INPUT,platformsAt} from '../src/sim.js';
import {ARENAS} from '../src/arenas.js';
import {KINDS} from '../src/fighters.js';
import {effects} from '../src/move-card.js';
function duel(arena='western',x=1.8){
  const m=createMatch([{kind:'reece'},{kind:'john'}],{arena});
  m.fighters.forEach((f,i)=>Object.assign(f,{x:i?x:0,y:0,floor:null,ground:true}));
  return m;
}
const special=(m,x=0,y=-1)=>step(m,[{...NO_INPUT,x,y,special:true}]);
function run(m,n,buttons={}) {
  for(let i=0;i<n;i++) step(m,[NO_INPUT,{...NO_INPUT,...buttons}]);
}
test('Each fighter has four short card explanations',()=>{
  for(const k of KINDS) {
    assert.equal(effects[k].length,4);
    assert.ok(effects[k].every(s=>s.length>0 && s.length<=28),k);
  }
});
for(const arena of Object.keys(ARENAS)) test('Tour reveals and expires without moving platforms on '+arena,()=>{
  const m=duel(arena);
  special(m);run(m,42);
  assert.ok(!m.tour);
  step(m,[]);
  assert.ok(m.events.some(e=>e.type==='basilica'));
  const start=m.frame;
  for(let i=0;i<360;i++){
    assert.equal(m.tour.frame,start);
    assert.deepEqual(m.platforms.map(({x,y,half})=>({x,y,half})),platformsAt(m.frame,arena));
    step(m,[]);
  }
  assert.equal(m.tour,null);
});
test('Tour wave hits once on both sides, misses high jumps and respects shields',()=>{
  for(const x of [-2,2]){
    const m=duel('western',x);
    special(m);run(m,68);
    assert.equal(m.fighters[1].damage,12);
    assert.ok(m.fighters[1].vy>0);
    const guard=duel('western',x);
    special(guard);run(guard,68,{shield:true});
    assert.equal(guard.fighters[1].damage,0);
    const jump=duel('western',x);
    special(jump);run(jump,26);run(jump,42,{jump:true});
    assert.equal(jump.fighters[1].damage,0);
  }
});
test('Interrupting the tour prevents the reveal',()=>{
  const m=duel('western',1);
  special(m);run(m,60,{attack:true});
  assert.ok(m.fighters[0].damage>0);
  assert.ok(!m.tour);
});
test('Note hangs in place, then flies. Cocktail splashes the floor. Note Stack rises.',()=>{
  const m=duel('western',4);
  special(m,0,0);run(m,25);const x=m.shots[0].x;
  run(m,8);assert.equal(m.shots[0].x,x);
  run(m,30);assert.equal(m.fighters[1].damage,6);
  const b=duel('western',4.99);
  special(b,1,0);run(b,60);assert.equal(b.fighters[1].damage,9);
  const u=duel(); special(u,0,1);run(u,22);assert.ok(u.fighters[0].y>2);
});
