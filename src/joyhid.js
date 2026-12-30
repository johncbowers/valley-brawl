// Optional, read-only WebHID path for an original Bluetooth Joy-Con. Never
// request permission on load or send a configuration command to the device.
const vendorId = 0x057e;
const products = {L:0x2006,R:0x2007};
const filters = Object.values(products).map(productId=>({vendorId,productId}));
const handOf = d => d.vendorId===vendorId && Object.keys(products).find(h=>products[h]===d.productId);
const axis = value => Math.max(-1,Math.min(1,(value-2050)/1500));

// Full reports arrive at about 60 Hz. WebHID strips the report ID. Read just
// buttons and the local stick, then use the same rotations as the Gamepad API.
export function decodeJoyReport(hand,reportId,data) {
  if (reportId!==0x30 || data.byteLength<12) return null;
  const left=hand==='L', base=left?5:8;
  const bits=data.getUint8(left?4:2), system=data.getUint8(3);
  const middle=data.getUint8(base+1);
  const x=data.getUint8(base) | ((middle & 15)<<8);
  const y=(middle>>4) | (data.getUint8(base+2)<<4);
  const axes=[0,0,0,0];
  if (x || y) {
    axes[left?0:2]=axis(x);
    axes[left?1:3]=-axis(y);
  }
  const buttons=Array.from({length:22},()=>({pressed:false}));
  const indices=left?[13,12,15,14,19,18,4,6]:[2,3,0,1,21,20,5,7];
  indices.forEach((index,i)=>{buttons[index].pressed=!!(bits & (1<<i));});
  buttons[left?8:9].pressed=!!(system & (left?1:2));
  return {id:'Joy-Con ('+hand+')',index:'hid'+hand,connected:true,mapping:'',axes,buttons,direct:true};
}

export function createJoyLink(hid, now=()=>performance.now()) {
  const links=new Map();
  let busy=false, notice='', generation=0;
  const available=!!hid?.requestDevice;
  function remove(link) {
    links.delete(link.hand);
    link.device.removeEventListener('inputreport',link.receive);
    if(link.device.opened) link.device.close().catch(()=>{});
  }
  if(available) hid.addEventListener('disconnect',({device})=>{
    const link=links.get(handOf(device));
    if(link?.device!==device) return;
    remove(link);
    notice='Joy '+link.hand+' disconnected. Reconnect it in Bluetooth and select it again.';
  });
  async function connect() {
    if(!available || busy) return;
    const session=generation;
    busy=true; notice='';
    try {
      const chosen=await hid.requestDevice({filters});
      if(!chosen.length) notice='No selection. Automatic input is still available.';
      for(const device of chosen) {
        const hand=handOf(device);
        if(!hand || generation!==session) continue;
        const prior=links.get(hand);
        if(prior?.device===device && device.opened) continue;
        if(!device.opened) await device.open();
        if(generation!==session) { await device.close(); return; }
        if(prior) remove(prior);
        const link={hand,device,start:now(),last:0,pad:null};
        link.receive=({reportId,data})=>{
          const pad=decodeJoyReport(hand,reportId,data);
          if(pad) { link.pad=pad; link.last=now(); }
        };
        device.addEventListener('inputreport',link.receive);
        links.set(hand,link);
      }
    } catch(error) {
      notice=error.name==='NotFoundError'?'No selection. Tap a face button or try again.':
        error.name==='SecurityError'?'Direct access blocked. Open the game in its own Chrome tab.':
        'Could not open the Joy-Con. Check Bluetooth and close other controller tools.';
    } finally {busy=false;}
  }
  function stop() {
    generation++; notice='';
    for(const link of links.values()) remove(link);
  }
  function live(link) {
    // Never continue a held move if the Bluetooth stream stalls without a
    // disconnect event. Removing the pad also triggers the normal match pause.
    return link.device.opened && link.pad && now()-link.last<500;
  }
  return {
    available,connect,stop,
    get busy(){return busy;},
    get active(){return links.size>0;},
    pads(){return [...links.values()].filter(live).map(link=>link.pad);},
    get message(){
      if(busy) return 'Choose your Joy-Con in Chrome and click Connect.';
      if(notice) return notice;
      for(const link of links.values()) if(!live(link))
        return now()-link.start<2000 ? 'Waiting for Joy '+link.hand+'. Press a face button.' :
          'No signal from Joy '+link.hand+'. Reconnect in Bluetooth, then try again.';
      return '';
    },
  };
}
