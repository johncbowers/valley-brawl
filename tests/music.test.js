import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRotation, createScore } from '../src/music.js';
import { ARENAS } from '../src/arenas.js';

const family = [{kind:'john'}, {kind:'kris'}];
const thomas = {kind:'thomas',by:'cpu'};

test('Thomas cue counts eligible matches once each, including CPU and duplicate seats',()=>{
  const next = createRotation();
  for(let i=0;i<10;i++){
    for(const arena of Object.keys(ARENAS)) assert.notEqual(next(family,arena),'counterpoint');
    const picks = i%2 ? [thomas,thomas] : [...family,thomas];
    assert.equal(next(picks,'western')==='counterpoint',i%3===0);
  }
});

test('rematches alternate tracks and the first choice suits the arena',()=>{
  for(const arena of Object.keys(ARENAS)){
    const next=createRotation(), first=next(family,arena);
    assert.equal(first,['quad','massanutten','western'].includes(arena)?'switchback':'afterglow');
    assert.notEqual(next(family,arena),first);
    assert.equal(next(family,arena),first);
  }
});

test('decoding cannot start stale music, bypass pause, or restart a countdown',async()=>{
  const pending=[], starts=[];
  const ctx={
    currentTime:0,
    createGain:()=>({gain:{setTargetAtTime(){}},connect(){}}),
    decodeAudioData:()=>new Promise(resolve=>pending.push(()=>resolve({duration:10}))),
    createBufferSource:()=>({
      connect:g=>g, stop(){}, start:(t,offset)=>starts.push([t,offset]),
    }),
  };
  const score=createScore({rivals:'QQ==',afterglow:'Qg=='});
  score.select('rivals'); score.attach(ctx,{});
  score.select('afterglow',true);
  pending.shift()(); pending.shift()(); await Promise.resolve();
  assert.deepEqual(starts,[]);
  score.pause(true); score.go();
  assert.deepEqual(starts,[]);
  score.pause(false); score.go();
  assert.deepEqual(starts,[[0,0]]);
  ctx.currentTime=21.5; score.pause(true);
  ctx.currentTime=29; score.pause(false);
  assert.deepEqual(starts.at(-1),[29,1.5]);
  score.hide(true); score.pause(false);
  assert.equal(starts.length,2);
  score.select(null); score.hide(false);
  assert.equal(starts.length,2);
});
