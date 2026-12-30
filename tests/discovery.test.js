import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createJoyRouter} from '../src/joycons.js';
import {createJoyLink,decodeJoyReport} from '../src/joyhid.js';
import {readPad} from '../src/input.js';

const pad=(index,id,n,down=[])=>({index,id,connected:true,mapping:'standard',axes:[0,0,0,0],
  buttons:Array.from({length:n},(_,i)=>({pressed:down.includes(i)}))});
const system=i=>pad(i,'Joy-Con (L/R) (STANDARD GAMEPAD)',17);
const native=(i,down)=>pad(i,'Joy-Con L+R (STANDARD GAMEPAD Vendor: 057e Product: 200e)',22,down);
const ids=pads=>pads.map(p=>p.index);

test('observed Mac pair aliases collapse in either order without losing rail buttons',()=>{
  const route=createJoyRouter(), a=system(0), b=native(1,[20]);
  for(const list of [[a],[a,b],[b,a],[b],[a],[a,b]]) {
    assert.deepEqual(ids(route(list)),['joy0P']);
    const split=route(list,true);
    assert.deepEqual(ids(split),['joy0L','joy0R']);
    assert.equal(readPad(split[0]).shield,false);
    assert.equal(readPad(split[1]).shield,list.includes(b));
  }
});

test('one alias per pair, genuine second pairs and unrelated gamepads retain seats',()=>{
  const route=createJoyRouter();
  const pro=pad(5,'Switch Pro Controller',17);
  assert.deepEqual(ids(route([system(0),native(1),system(2),native(3),pro],true)),[5,'joy0L','joy0R','joy1L','joy1R']);
  assert.deepEqual(ids(route([system(2),native(3)],true)),['joy1L','joy1R']);
  assert.deepEqual(ids(route([system(0),system(2)])),['joy0P','joy1P']);
  const singles=[pad(0,'Joy-Con (L) (STANDARD GAMEPAD Vendor: 057e Product: 2006)',22),
    pad(1,'Joy-Con (R) (STANDARD GAMEPAD Vendor: 057e Product: 2007)',22)];
  assert.deepEqual(ids(route([system(2),...singles],true)),['joy0L','joy0R']);
});

function full(hand,bits=0,menu=0,x=2050,y=2050) {
  const data=new DataView(new ArrayBuffer(48));
  const start=hand==='L'?5:8;
  data.setUint8(hand==='L'?4:2,bits);
  data.setUint8(3,menu);
  data.setUint8(start,x&255); data.setUint8(start+1,(x>>8)|((y&15)<<4)); data.setUint8(start+2,y>>4);
  return data;
}
const direct=(hand,...args)=>decodeJoyReport(hand,0x30,full(hand,...args));
test('direct single halves rotate, keep SL/SR independent, and combine upright',()=>{
  const route=createJoyRouter();
  const L=direct('L',0x08,1,2050,550);
  const R=direct('R',0x08,2,2050,3550);
  for(const half of [L,R]) {
    const [single]=route([],false,[],[half]);
    assert.equal(readPad(single).x,1);
    assert.ok(readPad(single).attack && single.buttons[9].pressed);
    assert.ok(single.direct);
  }
  for(const hand of ['L','R']){
    for (const bit of [0x10,0x20,0x40,0x80]) {
      const [p]=route([],true,[],[direct(hand,bit)]);
      assert.equal(readPad(p).shield,bit<0x40);
    }
  }
  const [pair]=route([],false,[],[direct('L',0x80,0,3550,2050),direct('R',4)]);
  assert.equal(pair.joy,'P'); assert.equal(readPad(pair).x,1);
  assert.ok(readPad(pair).shield && readPad(pair).attack);
  assert.equal(decodeJoyReport('L',0x30,new DataView(new ArrayBuffer(4))),null);
  assert.equal(decodeJoyReport('L',0x3f,full('L')),null);
});

test('direct input hands off to automatic discovery and back without duplicate seats',()=>{
  const route=createJoyRouter();
  const fallback=[direct('L'),direct('R')];
  for(const list of [[],[system(0)],[system(0),native(1)],[native(1)],[]]){
    const result=route(list,true,[],fallback);
    assert.deepEqual(ids(result),['joy0L','joy0R']);
    assert.equal(result[0].direct,!list.length);
  }
});

test('direct picker is opt-in, Nintendo-only, clears stalled input and closes cleanly',async()=>{
  let time=1, calls=0;
  const device=Object.assign(new EventTarget(),{
    vendorId:0x057e,productId:0x2006,opened:false,
    async open(){this.opened=true;},async close(){this.opened=false;}
  });
  const hid=Object.assign(new EventTarget(),{async requestDevice({filters}){
    calls++;
    assert.deepEqual(filters,[{vendorId:0x057e,productId:0x2006},{vendorId:0x057e,productId:0x2007}]);
    return [device,{vendorId:123,productId:0x2007}];
  }});
  const link=createJoyLink(hid,()=>time);
  const event=()=>device.dispatchEvent(Object.assign(new Event('inputreport'),{reportId:0x30,data:full('L',8)}));
  assert.equal(calls,0); await link.connect(); assert.equal(calls,1);
  assert.equal(link.pads().length,0);
  event(); assert.equal(link.pads().length,1);
  time+=2300; assert.equal(link.pads().length,0); assert.match(link.message,/No signal/);
  event(); assert.equal(link.pads().length,1);
  hid.dispatchEvent(Object.assign(new Event('disconnect'),{device}));
  assert.equal(link.active,false); assert.equal(device.opened,false);
  await link.connect(); event(); link.stop(); event();
  assert.equal(link.pads().length,0); assert.equal(device.opened,false);
});

test('no browser API, cancelled picker and device busy do not interrupt automatic input',async()=>{
  const unsupported=createJoyLink();
  await unsupported.connect(); assert.equal(unsupported.available,false);
  const hid=Object.assign(new EventTarget(),{requestDevice:async()=>[]});
  const link=createJoyLink(hid);
  await link.connect(); assert.match(link.message,/No selection/);
  hid.requestDevice=async()=>[{vendorId:0x057e,productId:0x2006,open:async()=>{throw new Error('busy');}}];
  await link.connect(); assert.match(link.message,/Could not open/);
  assert.ok(!link.busy && !link.active);
});
