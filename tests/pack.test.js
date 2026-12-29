import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMatch, step, NO_INPUT} from '../src/sim.js';
import {PX, STAGE} from '../src/arenas.js';
import {contactBoxes} from '../src/fighters.js';
import {companions} from '../src/pack.js';

const team = (arena='western') => createMatch([{kind:'kris'},{kind:'kris'}],{arena});
const tick = (m,keys={}) => step(m,[{...NO_INPUT,...keys},NO_INPUT]);
const range = xs => Math.max(...xs)-Math.min(...xs);

test('dogs roam separately, respond to nearby rivals and advance only on ticks',()=>{
  const m=team(), [f,foe]=m.fighters, frames=[];
  for(let j=0;j<270;j++) {
    tick(m);
    const pair=companions(f,j,PX);
    assert.deepEqual(pair,companions(f,4000,PX));
    assert.notEqual(f.dogs[0],foe.dogs[0]);
    assert.ok(pair[1].x-pair[0].x>43);
    frames.push(pair);
  }
  for(let i=0;i<2;i++) {
    assert.ok(range(frames.map(frame=>frame[i].x))>17);
    const steps = new Set(frames.map(pair=>pair[i].pose));
    for(const walk of [16,17,18,19]) assert.ok(steps.has(walk));
    assert.ok(new Set(frames.map(frame=>frame[i].pose)).size>=5);
  }
  assert.ok(range(frames.map(([a,b])=>b.x+a.x))>20);
  foe.x=f.x+2;
  for(let j=0;j<70;j++)tick(m);
  assert.deepEqual(f.dogs.map(d=>d.dir),[1,1]);
});
test('reversals, double jump, roll and landing cannot strand a pet',()=>{
  const m=team(), f=m.fighters[0];
  f.x=0;
  let split=false;
  for(let i=0;i<170;i++) {
    tick(m,{x:i<24?1:i<56?-1:i<80||i===140?1:0,jump:i===23||i===53,shield:i>=136&&i<147});
    const [a,b]=f.dogs;
    assert.ok(a.x<b.x);
    for(const d of f.dogs) {
      assert.ok(Math.abs(d.x-f.x)<1.2);
      assert.ok(Math.abs(d.y-f.y)<0.4);
    }
    if(!f.ground && Math.abs(a.y-b.y)>0.08)split=true;
  }
  assert.ok(split && f.ground);
});
test('independent strides stay inside both edges of moving balconies and lifts',()=>{
  for(const arena of ['quad','massanutten','castle','court']) {
    const m=team(arena), f=m.fighters[0];
    f.floor=m.platforms[0];
    f.x=f.floor.x+f.floor.half-0.04;
    f.y=f.floor.y;
    for(let j=0;j<1250;j++) {
      tick(m);
      if(!f.ground)continue;
      for(const d of f.dogs) assert.ok(Math.abs(d.x-(f.floor?.x??0))<=(f.floor?.half??STAGE.half),arena);
    }
  }
});
test('every command takes control on its first active tick after roaming or reversing',()=>{
  for(const dir of [1,-1]) for(const pause of [1,38,90,149]) {
    for(const [id,keys] of Object.entries({
      jab:{}, side:{x:dir}, up:{y:1}, down:{y:-1}, nair:{}, fair:{x:dir},
      uair:{y:1}, dair:{y:-1}, sspecial:{x:dir}, uspecial:{y:1}, dspecial:{y:-1}
    })) {
      const m=team(),f=m.fighters[0];
      f.x=0;
      m.fighters[1].x = -dir * 4.6;
      for(let j=0;j<pause;j++)tick(m);
      for(let j=0;j<6;j++)tick(m,{x:-dir});
      if(id.endsWith('air')) tick(m,{jump:true});
      tick(m,{...keys,[id.endsWith('special')?'special':'attack']:true});
      assert.equal(f.moveId,id);
      const v=f.move;
      for(let j=1;j<=v.startup+v.active;j++) {
        tick(m);
        assert.equal(f.t,j,id);
        if(j<=v.startup)continue;
        const dogs=companions(f,j,PX);
        for(const [x,y] of contactBoxes(v,j)) {
          assert.ok(dogs.some(p=>Math.abs(p.x-x*PX*f.face)<26 && -p.y<=y*PX && -p.y+60>=y*PX),id);
        }
      }
    }
  }
});
test('interruption, KO and respawn reset both dogs with their owner',()=>{
  const m=team(),[f,other]=m.fighters;
  f.x=0; other.x=0.8;
  step(m,[{...NO_INPUT,attack:true,x:1},{...NO_INPUT,attack:true}]);
  for(let i=0;i<6;i++)tick(m);
  assert.equal(f.state,'stun');
  assert.ok(f.dogs.every(d=>!d.start));
  f.x=15; f.hitstop=0; tick(m);
  assert.equal(f.dogs,null);
  for(let i=0;i<71;i++) tick(m);
  assert.equal(f.state,'respawn');
  assert.equal(f.dogs.length,2);
  assert.ok(f.dogs.every(d=>Math.abs(f.x-d.x)<0.5));
});

test('inward jabs leave the waiting dog room at either lip through hitstop',()=>{
  for (const side of [-1,1]) {
    const m=team(), [f,foe]=m.fighters;
    f.x=side*(STAGE.half-0.01); f.face=-side;
    foe.x=f.x-side*1;
    for(let j=0;j<45;j++) tick(m);
    tick(m,{attack:true});
    const v=f.move;
    for(let j=0;j<=v.startup;j++) tick(m);
    assert.ok(f.hitstop && foe.damage===v.dmg);
    const pair=companions(f,0,PX);
    assert.ok(pair[1].x-pair[0].x>22);
    const waiting=pair[side<0?0:1];
    assert.ok(Math.abs(f.x+waiting.x/PX)<STAGE.half);
    assert.equal(waiting.dir,side);
    while(f.hitstop>1){
      tick(m);
      assert.deepEqual(companions(f,0,PX),pair);
    }
  }
});
