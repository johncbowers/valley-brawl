// Deterministic playtest. Human reaction and fun still require people.
import { createMatch, step } from '../src/sim.js';
import { ARENAS } from '../src/arenas.js';
import { FIGHTERS } from '../src/fighters.js';
import { createCpu, LEVELS } from '../src/cpu.js';
import assert from 'node:assert/strict';

const roster = Object.keys(FIGHTERS);
const seeded = n => () => (n = (Math.imul(n, 1664525)+1013904223)>>>0) / 4294967296;
function simulate(arena,kinds,levels,seed,stocks,seconds) {
  const m=createMatch(kinds.map(kind=>({kind})), {arena,stocks});
  const brains=levels.map((l,i)=>l && createCpu(l,seeded(seed*101+i*607)));
  const moves=kinds.map(()=>({})), hits=kinds.map(()=>0);
  while (!m.over && m.frame<seconds*60) {
    const events=step(m,m.fighters.map((f,i)=>brains[i]?.(m,f)));
    for(const event of events) if(event.type==='hit') hits[event.slot]++;
    for(const f of m.fighters) {
      assert.ok(Number.isFinite(f.x+f.y+f.vx+f.vy));
      if(f.state==='attack' && f.t===0 && !f.hitstop) {
        const count=moves[f.slot]; count[f.moveId]=(count[f.moveId]||0)+1;
      }
    }
  }
  return {m,moves,hits};
}
const totals=()=>Object.fromEntries(roster.map(k=>[k,{games:0,wins:0,attacks:0,specials:0,ns:0,ss:0,us:0,ds:0}]));
const records=totals(), timedOut=[];
let count=0;
for (const arena of Object.keys(ARENAS)) {
  const times=[];
  for(const level of Object.keys(LEVELS)) {
    for (const [i,k] of roster.entries()) for (const l of roster.slice(i+1)) {
      const pair = ++count % 2 ? [k,l] : [l,k];
      const {m,moves}=simulate(arena,pair,[level,level],count,1,360);
      if (!m.over) timedOut.push([arena,level,pair.join('/'),count,m.fighters.map(f=>[f.x,f.y,f.damage].map(v=>v.toFixed(1)))]);
      times.push(Math.round(m.frame/60));
      for (const [idx,kind] of pair.entries()) {
        const rec=records[kind]; rec.games++; rec.wins+=+(m.winner===idx);
        for(const [move,n] of Object.entries(moves[idx])) {
          rec.attacks+=n;
          if(move.endsWith('special')) {rec.specials+=n;rec[move.slice(0,2)]+=n;}
        }
      }
    }
    const four = simulate(arena,Array.from({length:4},(_,i)=>roster[(count+i)%roster.length]),Array(4).fill(level),count+500,1,480);
    if(!four.m.over) timedOut.push([arena,level,'four',count+500]);
  }
  console.log(arena,'mean seconds',Math.round(times.reduce((a,b)=>a+b,0)/times.length),'longest',Math.max(...times));
}
console.table(records);
console.log('Timeouts',JSON.stringify(timedOut).slice(0,1600));
// Pair identical fighters on the same open floor. Compare damage pressure
// against a stationary player over the first fifteen seconds of each round.
const pressure={};
for(const level of Object.keys(LEVELS)) {
  let damage=0, trials=0;
  for(let n=1;n<=12;n++) for(const kind of roster) {
    const {m}=simulate('western',[kind,'john'],[level,null],n,3,15);
    damage+=m.fighters[0].dealt; trials++;
  }
  pressure[level]=Math.round(damage/trials);
}
console.log('Mean damage vs stationary John, first 15s',pressure);
assert.ok(pressure.Beginner<pressure.Easy && pressure.Easy<pressure.Medium && pressure.Medium<pressure.Hard);
assert.equal(timedOut.length,0);
