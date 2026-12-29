import {test} from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, step, NO_INPUT } from '../src/sim.js';
import { FIGHTERS, KINDS } from '../src/fighters.js';
import { packing } from '../src/geometry.js';
import { MOVES } from '../src/sprites.js';
import { stepFace, stepPage, pageOf, pages, PAGE } from '../src/roster.js';

test('each registered fighter has animation coverage and a four-move legend',()=>{
  for(const kind of KINDS) {
    const f=FIGHTERS[kind];
    assert.equal(f.specials.length,4);
    assert.deepEqual(Object.keys(MOVES[kind]).sort(),Object.keys(f.moves).sort());
  }
});
test('all roster sizes to 100 are connected via movement, including partial rows',()=>{
  for(let n=1;n<=100;n++) {
    const reached=new Set([0]);
    for (const i of reached) {
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const j=stepFace(i,dx,dy,n);
        assert.ok(j>=0&&j<n);
        reached.add(j);
      }
      for(const d of [-1,1]) {
        const j=stepPage(i,d,n);
        assert.ok(j>=0 && j<n);
        assert.equal(pageOf(j),(pageOf(i)+d+pages(n))%pages(n));
      }
    }
    assert.equal(reached.size,n);
    assert.equal(pages(n),Math.ceil(n/PAGE));
  }
});
test('Pure Math packs tangent circles with disjoint interiors',()=>{
  const cs=packing(), eps=1e-8;
  assert.ok(cs.length>10);
  for(const c of cs) {
    const bound=Math.hypot(c.x,c.y)+c.r;
    assert.ok(bound<=1+eps);
    let adjacent=Number(bound>=1-eps);
    for(const d of cs) if(c!==d) {
      const gap=Math.hypot(c.x-d.x,c.y-d.y)-c.r-d.r;
      assert.ok(gap>=-eps);
      if(gap<eps) adjacent++;
    }
    assert.ok(adjacent>=3);
  }
});
function cast(distance,keys={},defense={},ticks=85) {
  const m=createMatch([{kind:'phil'},{kind:'john'}],{arena:'western'});
  const [f,o]=m.fighters; f.x=-distance/2; o.x=distance/2;
  const inputs=[{...NO_INPUT,...keys,special:true},{...NO_INPUT,...defense}];
  let first, peak=0;
  for(let i=0;i<ticks;i++){
    step(m,inputs);
    inputs[0]=NO_INPUT;
    if(!first && m.shots.length)first={...m.shots[0]};
    peak=Math.max(peak,f.y);
  }
  return {first,peak,f,o,m};
}
test('short espresso leaves the cup, falls and disappears',()=>{
  const hit=cast(3.5,{}, {y:-1});
  assert.equal(hit.first.type,'espresso');assert.ok(hit.first.y>1.6);
  assert.equal(hit.o.damage,8);assert.equal(hit.m.shots.length,0);
  assert.equal(cast(6).o.damage,0);
});
test('a standing rival can be hit by Pure Math, a crouching one avoids it',()=>{
  const hit=cast(6,{x:1});
  assert.equal(hit.first.type,'packing');assert.ok(hit.first.y>1.8);
  assert.equal(hit.o.damage,10);
  assert.equal(cast(6,{x:1},{y:-1}).o.damage,0);
  assert.equal(cast(6,{x:1},{shield:true}).o.damage,0);
  assert.equal(cast(-6,{x:-1}).o.damage,10);
});
test('Tile Press covers both sides and Steam Lift gives vertical recovery',()=>{
  for(const sign of [-1,1])assert.equal(cast(sign*1.3,{y:-1}).o.damage,12);
  assert.equal(cast(2.2,{y:-1}).o.damage,0);
  assert.ok(cast(3,{y:1}).peak>3);
});
