import {test} from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, step, NO_INPUT } from '../src/sim.js';
import { contactBoxes, FIGHTERS, KINDS } from '../src/fighters.js';
import { poseFor, MOVES } from '../src/sprites.js';
import { stepFace, stepPage } from '../src/roster.js';

function setup(kind,dir=1,dist=7.9) {
  const m=createMatch([{kind},{kind:'john'}],{arena:'western'});
  const [f,o]=m.fighters;
  f.x=-3.45*dir; o.x=f.x+dir*dist;
  f.face=dir; o.face=-dir;
  const run=(n,keys={},other={})=>{
    for(let t=0;t<n;t++) step(m,[t?NO_INPUT:{...NO_INPUT,...keys},{...NO_INPUT,...other}]);
  };
  const special=(n,x=0,y=0)=>run(n,{x,y,special:true});
  return {m,f,o,run,special,shot:type=>m.shots.find(s=>s.type===type)};
}

test('All four colleagues can be selected on the same page as Kris and Kellie',()=>{
  const start=stepPage(0,1,KINDS.length);
  const at=(dx,dy)=>KINDS[stepFace(stepFace(start,0,dy,KINDS.length),dx,0,KINDS.length)];
  assert.equal(at(-1,0),'michael');
  assert.equal(at(0,1),'alvin');
  assert.equal(at(1,1),'isaac');
  assert.equal(at(-1,1),'kevin');
});

for(const d of [1,-1]){
  test('Michael sends the same dish back and can pull with an empty cursor '+d,()=>{
    const a=setup('michael',d);
    a.special(29);
    const plate=a.shot('egg');
    assert.ok(plate && plate.vx*d>0);
    a.special(12,-d);
    assert.equal(a.m.shots.length,1);
    assert.equal(a.shot('egg'),plate);
    assert.ok(plate.passed && plate.vx*d<0 && plate.dmg===12);
    const b=setup('michael',d,3.1);
    b.special(20,d);
    assert.equal(b.o.damage,5);
    assert.ok(b.o.vx*d<0);
  });

  test('Alvin reels in a low return and loses the tether when interrupted '+d,()=>{
    const a=setup('alvin',d);
    a.special(28,d);
    const pad=a.shot('gamepad');
    assert.ok(pad.vx*d<0 && pad.y<1.3 && pad.dmg>7);
    a.o.x=a.f.x+2.2*d;
    a.run(13);
    assert.equal(a.o.damage,11);
    assert.equal(a.shot('gamepad'),undefined);
    const b=setup('alvin',d);
    b.special(14,d);
    assert.ok(b.shot('gamepad'));
    Object.assign(b.f,{state:'stun',stun:8,move:null,moveId:null});
    b.run(1);
    assert.equal(b.m.shots.length,0);
  });

  test('Isaac lowers the visor before each power and moves the room edge outward '+d,()=>{
    for(const [name,x,y] of [['nspecial',0,0],['sspecial',d,0],['uspecial',0,1],['dspecial',0,-1]]){
      const {f,run,special}=setup('isaac',d);
      special(1,x,y);
      const poses=new Set();
      for(let j=0;j<f.move.startup;j++) {poses.add(poseFor(f,0));run(1);}
      assert.deepEqual([...poses],MOVES.isaac[name].w);
      run(1);
      assert.ok(MOVES.isaac[name].h.includes(poseFor(f,0)));
    }
    const v=FIGHTERS.isaac.moves.dspecial;
    assert.ok(contactBoxes(v,v.startup+1)[1][0]<.4);
    assert.equal(contactBoxes(v,v.startup+v.active)[1][0],2.55);
    const a=setup('isaac',d,2.8);
    a.special(20,0,-1);
    assert.equal(a.o.damage,0);
    a.run(22);
    assert.equal(a.o.damage,11);
  });

  test('Kevin fires once from the deployed disk, then recalls it '+d,()=>{
    const a=setup('kevin',d);
    a.special(40,d);
    const bot=a.shot('bot');
    assert.ok(bot && (bot.x-a.f.x)*d>3);
    a.special(14);
    const beam=a.shot('laser');
    assert.ok(beam && (beam.x-bot.x)*d>0 && (beam.x-bot.x)*d<1.2);
    assert.equal(beam.y,bot.y+.15);
    const fired=bot.fired;
    a.run(20);
    assert.equal(bot.fired,fired);
    assert.equal(a.o.damage,7);
    a.run(50);
    assert.equal(a.m.shots.length,0);
  });
}

test('Alvin banks a token off the floor once, upgrading the hit',()=>{
  const {special,shot,run}=setup('alvin');
  special(15);
  const coin=shot('token'); assert.ok(coin && coin.vy<0);
  run(16);
  assert.ok(coin.bounced && coin.vy>0 && coin.dmg===9);
  run(45); assert.equal(shot('token'),undefined);
});

test('Kevin can let the bot fire automatically. A ring-out cancels it',()=>{
  const a=setup('kevin');
  a.special(65,1);
  assert.ok(a.shot('bot') && a.shot('laser'));
  a.f.x=15; a.run(1);
  assert.equal(a.m.shots.length,0);
});
