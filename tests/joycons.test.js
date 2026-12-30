import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createJoyRouter} from '../src/joycons.js';
import {read,readPad} from '../src/input.js';

function pad(id,index,down=[],axes=[0,0,0,0],mapping='standard') {
  return {id,index,axes,connected:true,mapping,
    buttons:Array.from({length:22},(_,i)=>({pressed:down.includes(i)}))};
}
const both=(down,axes)=>pad('Joy-Con L+R (STANDARD GAMEPAD Vendor: 057e Product: 200e)',0,down,axes);
const left=(...args)=>pad('Joy-Con (L)',0,...args);
const right=(...args)=>pad('Joy-Con (R)',1,...args);
const names=list=>list.map(p=>p.index);
const actions=p=>Object.entries({...readPad(p),pause:p.buttons[9]?.pressed}).filter(([,v])=>v).map(([k])=>k);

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

test('split composite isolates face buttons, both rails, triggers, pauses and axes',()=>{
  const route=createJoyRouter(), split=(down,axes)=>route([both(down,axes)],true);
  const sides=[[14,13,12,15,4,6,18,19,8],[1,3,0,2,5,7,20,21,9]];
  const expected=['attack','special','jump','jump','shield','shield','shield','shield','pause'];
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
  assert.deepEqual(actions(route([L])[0]),['x','y','attack','shield']);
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
