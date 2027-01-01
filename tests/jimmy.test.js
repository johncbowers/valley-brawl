import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,step,NO_INPUT} from '../src/sim.js';
function duel(dir=1) {
  const m=createMatch([{kind:'jimmy'},{kind:'john'}],{arena:'western'});
  m.fighters.forEach((f,i)=>Object.assign(f,{x:(i?2:-2)*dir,face:i?-dir:dir}));
  return m;
}
for(const d of [-1,1]){
  test('Checks and Balances reverses Icosa Toss before it bursts '+d,()=>{
    const m=duel(d);
    let flipped=false;
    for(let i=0;i<60;i++) {
      step(m,[{...NO_INPUT,y:-1,special:i===13},{...NO_INPUT,special:i===0}]);
      if(m.shots[0]?.owner===0){
        flipped=true;
        assert.equal(Math.sign(m.shots[0].vx),d);
      }
    }
    assert.ok(flipped);
    assert.equal(m.fighters[0].damage,0);
    assert.equal(m.fighters[1].damage,7);
    assert.equal(m.fighters[0].dealt,7);
  });
  test('Federalist Papers sends three independently tracked shots '+d,()=>{
    const m=duel(d);
    const shots=new Set();
    for(let i=0;i<68;i++){
      step(m,[{...NO_INPUT,special:i===0}]);
      m.shots.forEach(s=>shots.add(s));
    }
    assert.equal(shots.size,3);
    assert.ok(m.fighters[1].damage>0);
  });
  test('Executive Order strikes once, We the People lifts Jimmy '+d,()=>{
    const m=duel(d);
    for(let i=0;i<57;i++)step(m,[{...NO_INPUT,x:i===0?d:0,special:i===0}]);
    assert.equal(m.fighters[1].damage,12);
    const a=duel(d);
    for(let i=0;i<30;i++)step(a,[{...NO_INPUT,y:1,special:i===0}]);
    assert.ok(a.fighters[0].y>3);
  });
}

test('A glancing page hit cannot leave a grounded rival drifting upward',()=>{
  const m=createMatch([{kind:'jimmy'},{kind:'kevin'}],{arena:'western'});
  const f=m.fighters[1];
  m.shots.push({type:'paper',owner:0,x:f.x,y:1,dir:1,vx:0,vy:0,r:.2,t:0,life:8,
    dmg:2,base:1.4,growth:0,angle:40,struck:new Map()});
  for(let i=0;i<75;i++) step(m,[NO_INPUT,{...NO_INPUT,y:1}]);
  assert.equal(f.damage,2);
  assert.equal(f.ground,true);
  assert.equal(f.y,0);
});
