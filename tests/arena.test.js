import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENAS, platformsAt, STAGE, FLOOD, riverAt, STEPS, kingSteps } from '../src/arenas.js';
import { createMatch, step, NO_INPUT } from '../src/sim.js';
import { KINDS } from "../src/fighters.js";
import { createCpu, LEVELS } from '../src/cpu.js';

const pair=[{kind:'john'},{kind:'thomas'}];
const close=(a,b)=>assert.ok(Math.abs(a-b)<0.00001, a+' != '+b);
for(const arena of Object.keys(ARENAS)) {
  test(arena+' supports spawns, moving riders, and intentional drops',()=>{
    const m=createMatch(pair,{arena});
    assert.deepEqual(platformsAt(0,arena),m.platforms.map(({x,y,half})=>({x,y,half})));
    const [a,b]=m.fighters;
    for(const f of [a,b]) {
      if(f.floor) assert.ok(Math.abs(f.x-f.floor.x)<=f.floor.half);
      else assert.equal(f.y,0);
    }
    if(m.platforms.length===1) Object.assign(a,{floor:m.platforms[0],x:m.platforms[0].x,y:m.platforms[0].y});
    if(!a.floor) return;
    const dx=a.x-a.floor.x;
    for(let i=0;i<420;i++) {
      step(m,[]); assert.ok(a.floor); close(a.y,a.floor.y); close(a.x-a.floor.x,dx);
    }
    step(m,[{...NO_INPUT,y:-1}]); assert.ok(!a.ground);
    for(let i=0;i<50;i++) step(m,[]);
    assert.ok(a.ground && !a.floor); close(a.y,0);
  });
  test(arena+' finishes a three-life match with four mixed levels and duplicate fighters',()=>{
    const picks=[...pair,{kind:'will'},{kind:'john'}], m=createMatch(picks,{arena});
    const brains=Object.keys(LEVELS).map((level,i)=>{
      let n=1601+i;
      return createCpu(level,()=> (n=(1664525*n+1013904223)>>>0)/4294967296);
    });
    for(let i=0;i<36000 && !m.over;i++) step(m,m.fighters.map((f,j)=>brains[j](m,f)));
    assert.ok(m.over);
    assert.ok(m.fighters.some(f=>f.kos>0));
  });
}
test('King Hall cues and carries one mirrored pair per Gray code change',()=>{
  const {hold,warn,travel,high,low}=STEPS, span=hold+travel;
  const m=createMatch([...pair,...pair],{arena:'king'});
  for (const f of m.fighters.slice(0,2)) close(f.x,f.floor.x);
  for (const f of m.fighters.slice(2)) assert.equal(f.y,0);
  m.fighters.forEach((f,i)=>{
    const p=m.platforms[i];
    Object.assign(f,{x:p.x,y:p.y,floor:p});
  });
  const cycle=[[low,high],[high,high],[high,low],[low,low]];
  for(let t=0;t<4*span;t++){
    const beat=Math.floor(t/span), time=t%span;
    const next=cycle[(beat+1)%4], current=cycle[beat];
    const {lit,moving,direction}=kingSteps(t);
    assert.equal(lit,time>=hold-warn);
    assert.equal(direction,Math.sign(next[moving]-current[moving]));
    for(const [i,p] of m.platforms.entries()){
      const bit=i>>1;
      close(m.fighters[i].y,p.y);
      assert.equal(m.fighters[i].floor,p);
      close(p.x,-m.platforms[i^1].x);
      close(p.y,m.platforms[i^1].y);
      if(time<=hold || moving!==bit) close(p.y,current[bit]);
      else assert.ok((p.y-p.wasY)*direction>0 && (next[bit]-p.y)*direction>0);
    }
    step(m,[]);
  }
  assert.deepEqual(platformsAt(m.frame,'king'),platformsAt(0,'king'));
  assert.ok(m.fighters.every(f=>!f.damage && f.stocks===3));
});
test('Blacks Run warns first, carries feet, spares high ground and reverses',()=>{
  const m=createMatch([...pair,...pair],{arena:'castle'}),[tower,bridge,a,b]=m.fighters;
  // Brace upstream so body-to-body pushing cannot move the test subject.
  b.x=-4;
  Object.assign(bridge,{x:0,floor:m.platforms[2],y:m.platforms[2].y});
  const input=[NO_INPUT,NO_INPUT,NO_INPUT,{...NO_INPUT,y:-1}];
  const cues=[];
  for(let i=0;i<FLOOD.period;i++) {
    for(const e of step(m,input)) if(['water','warning','bell'].includes(e.type)) cues.push([e.type,m.frame]);
    close(tower.x,-3.1); if(m.frame<=FLOOD.rise) close(b.x,-4); close(bridge.y,m.platforms[2].y);
    if(m.frame<=FLOOD.rise) close(a.x,-1.1);
    if(m.frame===FLOOD.rise+FLOOD.ramp) { assert.ok(a.x>-0.5); assert.equal(m.river.height,1); }
  }
  assert.ok(b.x>-1 && b.x<1);
  assert.deepEqual(cues,[['warning',FLOOD.warn],['water',FLOOD.rise]]);
  assert.equal(m.river.direction,-1); assert.equal(riverAt(FLOOD.period).height,0);
  assert.ok(m.fighters.every(f=>!f.damage && f.stocks===3));
});
test('the current alone cannot take a life',()=>{
  const m=createMatch(pair,{arena:'castle'}),a=m.fighters[0];
  Object.assign(a,{x:STAGE.half-0.5,y:0,floor:null});
  for(let i=0;i<FLOOD.period;i++) step(m,[]);
  close(a.x,STAGE.half-0.28); assert.ok(a.ground);
});
test('Will and Maddy use close-range specials only inside their reach',()=>{
  for(const kind of ['will','maddy']) for(const dist of [1.5,5]) {
    const m=createMatch([{kind},pair[0]],{arena:'western'});
    const [a,b]=m.fighters; a.x=-dist/2; b.x=dist/2;
    const input=createCpu('Medium',()=>0)(m,a);
    assert.equal(input.special,dist===1.5);
    if(input.special) {
      assert.equal(input.x,0); step(m,[input]); for(let i=0;i<18;i++) step(m,[]);
      assert.ok(b.damage>0);
    }
  }
});

function flooded(kind,cycle=0) {
  const m=createMatch([{kind},pair[1]],{arena:'castle'});
  m.frame=cycle*FLOOD.period+FLOOD.rise+FLOOD.ramp;
  Object.assign(m.fighters[0],{x:0,y:0,floor:null});
  return m;
}
test('Every fighter can regain ground against either crest, even from rest',()=>{
  for(const kind of KINDS) for(const cycle of [0,1]) {
    const m=flooded(kind,cycle), d=cycle?-1:1;
    for(let i=0;i<40;i++) step(m,[{...NO_INPUT,x:-d}]);
    const a=m.fighters[0];
    assert.ok(a.x*d < -0.5 && a.ground && !a.floor,kind);
  }
});
test('High water moves grounded attacks, shields and braced fighters at different rates',()=>{
  const drift=buttons=>{
    const m=flooded('john');
    for(let i=0;i<26;i++) step(m,[{...NO_INPUT,...buttons}]);
    return m.fighters[0].x;
  };
  const idle=drift({});
  assert.ok(idle>1.75);
  close(drift({y:-1}),idle*.24);
  close(drift({shield:true}),idle*.55);
  close(drift({special:true}),idle);
});
test('Four fighters can ride out two floods without pushing each other off',()=>{
  const m=createMatch([...pair,...pair],{arena:'castle'});
  m.fighters.forEach((f,i)=>Object.assign(f,{floor:null,x:i*1.6-2.4,y:0}));
  for(let i=0;i<FLOOD.period*2;i++){
    step(m,[]);
    assert.ok(m.fighters.every(f=>f.ground && !f.floor && !f.damage && f.stocks===3));
  }
});

test('Every fighter can reach a gantry with one grounded jump before the horn',()=>{
  for(const kind of KINDS) {
    const m=createMatch([{kind},pair[1]],{arena:'mordor'}), f=m.fighters[0];
    Object.assign(f,{ground:true,y:0,floor:null});
    m.frame=179;
    step(m,[{...NO_INPUT,jump:true}]);
    until(m,270);
    assert.equal(f.floor,m.platforms[0],kind);
  }
});
test('Grain train warns before each reversal, with one hit or block per flock',()=>{
  for(const start of [0,600]) {
    const m=trial('mordor'), guard=trial('mordor');
    m.frame=guard.frame=start+179;
    const dir=start?-1:1;
    for(let i=180;i<270;i++) {
      const events=step(m,[]);
      assert.equal(events.some(e=>e.type==='crossing'),i%30===0);
      close(m.fighters[0].x,0);
    }
    assert.ok(step(m,[]).some(e=>e.type==='horn'));
    close(m.fighters[0].x,dir*2.1/60);
    const f=until(m,start+450);
    assert.equal(f.damage,3);
    assert.equal(m.fighters[1].damage,0);
    assert.equal(m.belt.speed,0);
    until(guard,start+270);
    const shield=until(guard,start+370,{shield:true});
    assert.equal(shield.lastPass,start);
    assert.equal(until(guard,start+450).damage,0);
    const edge=trial('mordor',dir*4.79);
    edge.frame=start+269;
    until(edge,start+310);
    close(edge.fighters[0].x,dir*(STAGE.half-.28));
    assert.ok(edge.fighters[0].ground);
  }
});
function trial(arena,x=0,y=0) {
  const m=createMatch(pair,{arena});
  Object.assign(m.fighters[0],{x,y,ground:y===0,floor:null});
  return m;
}
function until(m,end,buttons={}) {
  while(m.frame<end) step(m,[{...NO_INPUT,...buttons}]);
  return m.fighters[0];
}
test('Cave warns, hits once, forms a usable ledge and releases its rider',()=>{
  const m=trial('luray');
  until(m,119);
  assert.ok(step(m,[]).some(e=>e.type==='warning'));
  const f=until(m,239);
  assert.equal(f.damage,6);
  assert.equal(m.platforms.length,3);
  const rider=trial('luray',0,1.1);
  rider.frame=250;
  const a=until(rider,479);
  assert.equal(a.floor,rider.platforms[2]);
  until(rider,480);
  assert.equal(a.floor,null);
  assert.ok(!a.ground);
  until(rider,510);
  assert.ok(a.ground && !a.damage);
});
test('Cart crosses once each way and a shield stops it',()=>{
  for(const start of [0,480]){
    const m=trial('market'), guard=trial('market');
    m.frame=guard.frame=start;
    const f=until(m,start+348);
    assert.equal(f.damage,4);
    assert.equal(Math.sign(f.vx),start?-1:1);
    assert.equal(until(m,start+400).damage,4);
    guard.frame+=310;
    assert.equal(until(guard,start+370,{shield:true}).damage,0);
  }
});
test('Awnings spring once, or absorb a landing with Down',()=>{
  for(const down of [false,true]) {
    const m=trial('market',-3,1.6);
    const f=until(m,6,{y:down?-1:0});
    assert.equal(f.ground,down);
    if(!down) assert.ok(f.vy>0);
    until(m,66);
    assert.equal(f.floor,m.platforms[0]);
  }
});
test('Projection extends a jump only during the low-gravity phase',()=>{
  const jumpHeight=frame=>{
    const m=trial('dome',1.5);
    m.frame=frame;
    return until(m,frame+26,{jump:true}).y;
  };
  assert.ok(jumpHeight(540)>jumpHeight(0)+.8);
  close(jumpHeight(0),jumpHeight(1000));
});
