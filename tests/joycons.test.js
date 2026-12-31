import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createJoyRouter} from '../src/joycons.js';
import {read,readPad,joyZone,setJoyZone,JOY_ZONE} from '../src/input.js';
import {createMatch,step} from '../src/sim.js';

function pad(id,index,down=[],axes=[0,0,0,0],mapping='standard') {
  return {id,index,axes,connected:true,mapping,
    buttons:Array.from({length:22},(_,i)=>({pressed:down.includes(i)}))};
}
const both=(down,axes)=>pad('Joy-Con L+R (STANDARD GAMEPAD Vendor: 057e Product: 200e)',0,down,axes);
const left=(...args)=>pad('Joy-Con (L)',0,...args);
const right=(...args)=>pad('Joy-Con (R)',1,...args);
const names=list=>list.map(p=>p.index);
const actions=p=>Object.entries({...readPad(p),pause:p.buttons[9]?.pressed}).filter(([k,v])=>k!=='aim' && v).map(([k])=>k);

test('only original Joy-Cons are routed, regular pads retain their numeric index',()=>{
  const router=createJoyRouter();
  const other=pad('Switch Pro Controller (057e-2009)',4,[0]);
  const next=pad('Joy-Con 2 (R)',5);
  const out=router([null,other,next,{...left(),connected:false}]);
  assert.deepEqual(out,[other,next]); assert.equal(out[0],other);
  assert.ok(read('pad4',out).attack);
  assert.deepEqual(names(router([pad('057e-2006',1),pad('Vendor: 057e Product: 2007',0)])),['joy0P']);
  assert.deepEqual(names(router([pad('Joy-Con Charging Grip',0)],true)),['joy0L','joy0R']);
});

test('upright buttons keep standard positions, including D-pad and both starts',()=>{
  const route=createJoyRouter();
  for(const [i,action] of ['attack','special','jump','jump','shield','shield','shield','shield','pause','pause'].entries())
    assert.deepEqual(actions(route([both([i])])[0]),[action]);
  for(const [i,[x,y]] of [[0,1],[0,-1],[-1,0],[1,0]].entries()) {
    const input=readPad(route([both([12+i])])[0]);
    assert.equal(input.x||0,x); assert.equal(input.y||0,y);
  }
  const [p]=route([both([],[.7,-.8,1,1])]);
  assert.equal(readPad(p).x,.7); assert.equal(readPad(p).y,.8);
});

test('split composite isolates face buttons, rails, pauses and axes and ignores the grip',()=>{
  const route=createJoyRouter(), split=(down,axes)=>route([both(down,axes)],true);
  const sides=[[14,13,12,15,18,19,8],[1,3,0,2,20,21,9]];
  const expected=['attack','special','jump','jump','shield','shield','pause'];
  for (const grip of [4,5,6,7]) assert.deepEqual(split([grip]).map(actions),[[],[]]);
  for(const [side,buttons] of sides.entries()) for(const [n,b] of buttons.entries()) {
    const pair=split([b]);
    assert.deepEqual(actions(pair[side]),[expected[n]]);
    assert.deepEqual(actions(pair[1-side]),[]);
  }
  const [L,R]=split([],[.6,-.7,.8,-.9]).map(readPad);
  assert.deepEqual([L.x,L.y,R.x,R.y],[-.7,.6,.9,-.8]);
  assert.deepEqual(actions(split([],[1,1])[1]),[]);
});

test('a single horizontal half stays sideways, two can be joined to play upright',()=>{
  const route=createJoyRouter();
  const L=left([0,8],[.6,.7]), R=right([2,9],[-1,-1]);
  assert.deepEqual(actions(route([L])[0]),['x','y','attack']);
  assert.deepEqual(actions(route([R])[0]),['x','y','jump','pause']);
  const [p]=route([R,L]);
  assert.deepEqual(actions(p),['x','y','attack','shield','pause']);
  assert.equal(readPad(p).x,-1); assert.equal(readPad(p).y,-.6);
  assert.deepEqual(names(route([L,R],false,[{by:'padjoy0L'}])),['joy0L','joy0R']);
  assert.deepEqual(names(route([R,L],true)),['joy0L','joy0R']);
});

test('loss and return of one half leaves other sets in place',()=>{
  const route=createJoyRouter();
  const L2=pad('JoyCon Left',3),R2=pad('JoyCon Right',4);
  assert.deepEqual(names(route([left(),right(),L2,R2])),['joy0P','joy1P']);
  assert.deepEqual(names(route([R2,right(),L2])),['joy0R','joy1P']);
  assert.deepEqual(names(route([L2,R2,pad('Joy-Con (L)',7),right()])),['joy0P','joy1P']);
  assert.deepEqual(names(route([L2,R2])),['joy1P']);
  assert.deepEqual(names(route([both(),L2,R2])),['joy0P','joy1P']);
  assert.deepEqual(names(route([both(),L2,R2],true)),['joy0L','joy0R','joy1L','joy1R']);
});

test('separate standard halves shield on SL or SR only when sideways, including a lone half',()=>{
  const route=createJoyRouter();
  for (const half of [left,right]) {
    for (const i of [4,5]) assert.deepEqual(actions(route([half([i])])[0]),['shield']);
    for (const i of [6,7,8]) assert.deepEqual(actions(route([half([i])])[0]),[]);
  }
  for (const i of [6,7,8]) {
    assert.ok(readPad(route([left([i]),right()])[0]).shield);
    assert.ok(readPad(route([left(),right([i])])[0]).shield);
  }
  for (const [half,rails,grips] of [[left,[18,19],[4,6]],[right,[20,21],[5,7]]]) {
    for (const i of rails.concat(grips)) {
      const [p]=route([half([i],[],'')]);
      assert.equal(readPad(p).shield,rails.includes(i));
    }
  }
});

function horizontal(hand,x,y=0,buttons=[]) {
  // Console axes to horizontal, with positive y pointing up in world space.
  const axes=hand==='L'?[y,x,0,0]:[0,0,-y,-x];
  const pair=createJoyRouter()([both(buttons,axes)],true);
  return readPad(pair.find(p=>p.joy===hand));
}
const duel=()=>createMatch([{kind:'john'},{kind:'thomas'}],{arena:'western'});

test('John stays still and throws the icosahedron through 50% tilt on both sideways controllers',()=>{
  for(const [hand,special] of [['L',13],['R',3]]) for(const sign of [-1,1]) {
    for(const amount of [0,.26,.40,.41,.46,.5,.51,.8,1]){
      const x=sign*amount, side=amount>.5;
      const m=duel(), f=m.fighters[0], start=f.x;
      const input=horizontal(hand,x,.28);
      for(let i=0;i<10;i++)step(m,[input]);
      assert.equal(f.face,side?sign:1);
      assert.equal(f.x===start,!side);
      assert.equal(input.x,side?x:0);
      assert.equal(input.y,0);
      step(m,[horizontal(hand,x,.28,[special])]);
      assert.equal(f.moveId,side?'sspecial':'nspecial');
      for(let i=0;i<15;i++)step(m,[input]);
      assert.equal(m.shots.some(s=>s.type==='icosahedron'),!side);
    }
  }
});

test('each hand can tune its cutoff without changing digital buttons, menus or other sticks',()=>{
  const route=createJoyRouter();
  try {
    for(const n of [-5,0,28,65,NaN,Infinity]) setJoyZone('L',n);
    assert.equal(joyZone('L'),50);
    setJoyZone('L',30); setJoyZone('R',60);
    assert.equal(joyZone('P'),50);
    const m=duel();
    step(m,[horizontal('L',.32,0,[13])]);
    assert.equal(m.fighters[0].moveId,'sspecial');
    assert.equal(horizontal('R',.59).x,0);
    assert.equal(horizontal('R',.61).x,.61);
    const [P]=route([both([14],[.39,0])]);
    assert.equal(readPad(P).x,-1);
    assert.equal(readPad(pad('Pro Controller',2,[],[.29,0])).x,.29);
  } finally {
    for(const hand of ['L','R']) setJoyZone(hand,JOY_ZONE.initial);
  }
});

test('queued Joy-Con special and attack keep press direction during landing without extending the buffer',()=>{
  for(const [atPress,after,button,expected] of [
    [0,.95,13,'nspecial'],[-.9,0,13,'sspecial'],[0,.93,14,'jab'],[-.8,0,14,'side']
  ]){
    const m=duel(), f=m.fighters[0];
    Object.assign(f,{state:'landing',t:5});
    step(m,[horizontal('L',atPress,0,[button])]);
    for(let i=0;i<3;i++)step(m,[horizontal('L',after)]);
    assert.equal(f.moveId,expected);
    if(atPress<0) assert.equal(f.face,-1);
  }
  const m=duel(), f=m.fighters[0];
  Object.assign(f,{state:'landing',t:0});
  step(m,[horizontal('R',0,0,[3])]);
  for(let i=0;i<10;i++)step(m,[horizontal('R',0)]);
  assert.equal(f.moveId,null);
});

test('vertical recovery, down special and original non-Joy-Con buffering still work',()=>{
  for(const [y,id] of [[.7,'uspecial'],[-.8,'dspecial']]){
    const m=duel();
    step(m,[horizontal('R',.43,y,[3])]);
    assert.equal(m.fighters[0].moveId,id);
  }
  const m=duel(), f=m.fighters[0];
  Object.assign(f,{state:'landing',t:5});
  step(m,[{x:0,y:0,special:true}]);
  for(let i=0;i<3;i++)step(m,[{x:1,y:0}]);
  assert.equal(f.moveId,'sspecial');
});
