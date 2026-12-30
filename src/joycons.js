// The browser owns the physical connections. Keep the same game-facing
// identities when a left and right pad become one composite device or back.
function kind(id) {
  if (/joy[- ]?con\s*2\b/i.test(id)) return;
  if (/joy[- ]?con.*(?:l\s*[+&/]\s*r|charging grip|pair)/i.test(id)) return 'P';
  const usb = /057e\b.*?\b(2006|2007|200e)\b/i.exec(id);
  if (usb) return ({2006:'L',2007:'R','200e':'P'})[usb[1].toLowerCase()];
  return /joy[- ]?con[\s(-]*(l|r)(?:eft|ight)?\b/i.exec(id)?.[1].toUpperCase();
}
const pressed = (pad, ...indices) => indices.some(i => pad.buttons[i]?.pressed);
const button = value => ({pressed: !!value});
const face = (pad, indices) => indices.map(i => button(pressed(pad,i)));

// Output only the standard buttons consumed by input.js and menu navigation.
// Keep the sideways D-pad out of movement and the opposite player's inputs.
function sideways(pad, hand, composite) {
  const left = hand === 'L';
  const [x=0,y=0,rx=0,ry=0] = pad.axes;
  // Chromium rotates standalone standard halves already. A composite (or a
  // raw, upright report with console positions) still needs that quarter turn.
  const vertical = composite || (pad.mapping !== 'standard' && pad.buttons.length >= 16);
  const axes = !vertical ? [x,y] : left ? [y,-x] :
    composite || pad.axes.length >= 4 ? [-ry,rx] : [-y,x];
  const buttons = face(pad,!vertical ? [0,1,2,3] : left ? [14,13,12,15] : [1,3,0,2]);
  // In horizontal standard reports Chrome puts SL/SR at 4/5 and the outer
  // shoulder at 8. Keep the grip buttons separate until we join a pair.
  buttons[4] = button(!vertical ? pressed(pad,4,5) :
    left ? pressed(pad,18,19) : pressed(pad,20,21));
  const grip = !vertical ? pressed(pad,6,7,8) :
    left ? pressed(pad,4,6) : pressed(pad,5,7);
  buttons[9] = button(pressed(pad,vertical && left ? 8 : 9));
  return {axes,buttons,grip,direct:pad.direct};
}

function upright(left,right) {
  // Undo the two sideways button rotations. Only the left stick moves.
  const buttons = face(right,[2,0,3,1]);
  buttons[4] = button(left.grip || right.grip || pressed(left,4) || pressed(right,4));
  buttons[9] = button(pressed(left,9) || pressed(right,9));
  buttons.length = 12;
  buttons.push(...face(left,[2,1,0,3]));
  return {axes:[-left.axes[1],left.axes[0]], buttons, direct:left.direct || right.direct};
}

// Chrome on macOS can list the same physical pair twice: a system
// "Joy-Con (L/R)" with 17 buttons, then Nintendo's 22-button L+R. Match
// aliases one-for-one so two real sets still get independent seats.
function sources(devices,direct) {
  const online=Array.from(devices).filter(p=>p?.connected);
  const native={P:0,L:0,R:0};
  const alias=p=>p.buttons.length===17 && !/057e/i.test(p.id);
  for(const p of online) {
    const hand=kind(p.id);
    if(hand && !alias(p)) native[hand]++;
  }
  const shadows={P:native.P+Math.min(native.L,native.R),
    L:native.L+native.P,R:native.R+native.P};
  const visible=online.filter(p=>{
    const hand=kind(p.id);
    if(!hand || !alias(p) || !shadows[hand]) return true;
    shadows[hand]--;
    return false;
  });
  // A granted device can become visible to both APIs after the next press.
  // Prefer the native report and keep the direct stream as a standby.
  for(const pad of direct) {
    const hand=kind(pad.id);
    if(!visible.some(p=>kind(p.id)==='P' || kind(p.id)===hand)) visible.push(pad);
  }
  return visible;
}

export function createJoyRouter() {
  let owners = new Map();
  return function route(devices,split=false,playing=[],direct=[]) {
    const out = [], pending = [], groups = [], next = new Map();
    for (const pad of sources(devices,direct)) {
      const hand = kind(pad.id);
      if (!hand) { out.push(pad); continue; }
      const key = hand + pad.index;
      pending.push({pad,hand,key,prior:owners.get(key)});
    }
    // Reserve survivors first, so disconnecting one set cannot renumber a
    // second set. Fill unclaimed halves in connection order on a new pairing.
    pending.sort((a,b) => Number(a.prior === undefined) - Number(b.prior === undefined));
    for (const {pad,hand,key,prior} of pending) {
      let n = prior ?? 0;
      while (groups[n] && (hand==='P' || groups[n][hand])) n++;
      const group = groups[n] ||= {};
      if (hand !== 'R') group.L = sideways(pad,'L',hand==='P');
      if (hand !== 'L') group.R = sideways(pad,'R',hand==='P');
      next.set(key,n);
    }
    owners = next;
    groups.forEach(({L,R},n) => {
      const id = 'joy'+n;
      const emit = (hand,pad) => {
        const label = 'Joy '+(hand==='P' ? 'L+R' : hand)+(n ? ' '+(n+1) : '');
        out.push({axes:pad.axes, buttons:pad.buttons, index:id+hand, joy:hand, label, direct:!!pad.direct});
      };
      // A solo player who starts sideways stays sideways through hot-plug.
      const solo = playing.some(p=>p.by==='pad'+id+'L' || p.by==='pad'+id+'R');
      if (L && R && !split && !solo) emit('P',upright(L,R));
      else {
        if (L) emit('L',L);
        if (R) emit('R',R);
      }
    });
    return out;
  };
}
