import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,NO_INPUT,step} from '../src/sim.js';
function duel(x=3,kind='mike'){
  const m=createMatch([{kind},{kind:'john'}],{arena:'western'});
  const [a,b]=m.fighters;a.x=0;b.x=x;
  return {m,a,b,run(n,k={},o={}) {
    for(let i=0;i<n;i++)step(m,[{...NO_INPUT,...k},{...NO_INPUT,...o}]);
  }};
}
for(const dir of [1,-1]){
  test('Reply All splits on contact and pays once '+dir,()=>{
    const {m,a,b,run}=duel(3*dir);a.face=dir;
    run(27,{special:true});
    assert.equal(b.damage,7);assert.equal(a.inbox,4);
    assert.equal(m.shots.filter(s=>s.fragment).length,2);
    run(40);assert.equal(b.damage,7);
  });
  test('Blocked mail earns nothing '+dir,()=>{
    const {a,b,run}=duel(3*dir);a.face=dir;
    run(50,{special:true},{shield:true});
    assert.equal(b.damage,0);assert.equal(a.inbox,5);
  });
  test('Parallel Processing extends a jab without stacking '+dir,()=>{
    const {a,b,run}=duel(1.96*dir);a.face=dir;
    run(36,{special:true,y:-1});assert.equal(a.workers,2);
    run(15,{attack:true});assert.equal(a.workers,0);
    assert.equal(b.damage,4);assert.equal(a.inbox,4);
  });
}
test('Five successful casts arm the next special only',()=>{
  const {m,a,b,run}=duel();
  for(let i=0;i<5;i++){
    Object.assign(b,{x:3,y:0,ground:true,state:'free',vx:0,vy:0});
    run(1,{special:true});run(58);
    assert.equal(a.inbox,4-i);
  }
  run(1,{attack:true});run(20);assert.equal(a.inbox,0);
  run(16,{special:true});assert.equal(a.inbox,5);
  assert.equal(m.shots.length,3);
});
test('Inbox Zero changes every directional special',()=>{
  for(const [x,y] of [[0,-1],[1,0],[0,1]]){
    const {a,run}=duel(4);a.inbox=0;
    run(15,{x,y,special:true});assert.ok(a.move.boost);
    if(y<0) assert.equal(a.workers,4);
    if(y>0) assert.ok(a.vy>13);
    if(x) assert.equal(a.vx,16);
    assert.equal(a.inbox,5);
  }
});
for(const action of ['jump','shield']) test('Pinned tour survives '+action+' with its original timing and origin',()=>{
  const {m,a,b,run}=duel(-2,'reece');
  run(1,{special:true,y:-1});run(20);assert.ok(!a.pin);
  run(1,{[action]:true});assert.ok(a.pin);
  assert.equal(a.state,action==='jump'?'free':'shield');
  run(21,{x:1,[action]:true});assert.ok(!m.tour);
  run(1);assert.equal(m.tour.x,0);assert.equal(m.tour.frame,44);
  run(20);assert.equal(b.damage,12);assert.ok(!a.pin);
});
