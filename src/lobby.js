import { createStation } from './stations.js';
import { ARENAS } from './arenas.js';
import { FIGHTERS, KINDS } from './fighters.js';
import { LEVELS } from './cpu.js';
import { PAGE, stepFace, stepPage, pageOf, pages } from './roster.js';
import { pads, readPad, setSideways, JOY_ZONE, joyZone, setJoyZone, joyLink, gamepadIssue } from './input.js';
import { play, wake } from './sound.js';

const $ = id => document.getElementById(id);
const padName = pad => pad.label || 'Pad '+(pad.index+1);
function heldActions(pad, showNeutral=false) {
  const input=readPad(pad), actions=[];
  if(input.x) actions.push(input.x<0?'Left':'Right');
  if(input.y) actions.push(input.y<0?'Down':'Up');
  if(showNeutral && !actions.length) actions.push('Neutral');
  for(const b of ['attack','special','jump','shield']) if(input[b]) actions.push(b);
  if(pad.buttons[9]?.pressed) actions.push('pause');
  return actions.join(' ');
}
const arenas = Object.keys(ARENAS);
import { tagColor, label } from './seats.js';
const sound = () => play({type:'click'});
const directions = {
  KeyW:[0,-1], KeyS:[0,1], KeyA:[-1,0], KeyD:[1,0],
  ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1],
};
function button(cls, title) {
  const el = document.createElement('button');
  el.className = cls; el.setAttribute('aria-label',title);
  return el;
}
function dropdown(title,choices,selected,onChange) {
  const list = document.createElement('select');
  list.setAttribute('aria-label',title);
  for(const [value,name] of choices) list.add(new Option(name,value,false,value===selected));
  list.onchange = () => { onChange(list.value); sound(); };
  return list;
}

export function createLobby(view, face, start, unlocked) {
  const kinds=KINDS.filter(k=>k!=='jimmy'||unlocked);
  const slots = kinds.slice(0,4).map((kind,i)=>({
    kind, by:['keys1','cpu','off','off'][i], level:'Easy', cursor:i,
  }));
  const pictures = {}, thumbs = {};
  let active=0, arena='quad', candidate=0, lastProfile='', history=new Set();
  const inMenu = () => document.body.dataset.state === 'menu';
  const locks=new Set(), outfits=new Map();
  const multiplePads=()=>slots.filter(s=>s.by.startsWith('pad')).length>=2;
  function chosen() {
    // Keep each preview stable when a second player crosses the same face.
    // The newcomer takes the first free outfit, even if their seat is P1.
    const on=slots.map((s,slot)=>({...s,slot})).filter(p=>p.by!=='off');
    for(const p of on) {
      const prior=outfits.get(p.slot);
      if(prior?.by===p.by && prior.kind===p.kind) p.look=prior.look;
    }
    for(const p of on) if(p.look===undefined) {
      let look=p.kind==='jimmy' && p.purple?1:0;
      while(on.some(o=>o.kind===p.kind && o.look===look)) look=(look+1)%4;
      p.look=look;
    }
    return on;
  }
  function lock(i,ready) {
    if(!multiplePads() || locks.has(i)===ready) return;
    if(ready) locks.add(i);
    else locks.delete(i);
    sound(); redraw();
  }
  let stations;
  const makeStations=()=>slots.map((_,i)=>createStation($('stations'),i,{
    kinds, face, stance:k=>pictures['stance-'+k+'0'] ||= view.stance(k,0),
    artwork:p=>pictures[p.kind+p.look] ||= view.artwork(p.kind,p.look),
    pick:choose, random, lock,
  }));

  function makeTile(k,i){
    const tile=button('tile',FIGHTERS[k].name);
    tile.id=k;
    tile.style.setProperty('--accent',FIGHTERS[k].accent || '#5771bc');
    tile.innerHTML='<img alt="">'; tile.firstChild.src=face({kind:k,look:0});
    // Two fighters on the last page can each show a full battle stance.
    const lastCount = kinds.length % PAGE;
    if (lastCount === 2 && i >= kinds.length-2) {
      tile.classList.add('duo');
      tile.firstChild.src = pictures['stance-'+k+'0'] ||= view.stance(k,0);
    }
    // A lone fighter on the last page has room for the in-game stance and moves.
    if (i === kinds.length - 1 && i % PAGE === 0) {
      tile.classList.add('showcase');
      const guide = document.createElement('span');
      guide.className = 'guide';
      FIGHTERS[k].specials.forEach((name,j)=>{
        const label = document.createElement('small');
        label.textContent = ['Special','Side','Up','Down'][j];
        guide.append(label, document.createTextNode(name));
      });
      tile.append(guide);
    }
    const caption=document.createElement('b'); caption.textContent=FIGHTERS[k].name;
    const flags=document.createElement('span'); flags.className='flags'; flags.setAttribute('aria-hidden','true');
    tile.append(caption,flags); tile.onclick=()=>choose(active,i);
    $('grid').append(tile);
    return { tile, flags };
  }
  const tiles=kinds.map(makeTile);
  function unlock() {
    if(kinds.includes('jimmy')) return;
    kinds.push('jimmy');
    tiles.push(makeTile('jimmy',kinds.length-1));
    $('stations').replaceChildren(); stations=null;
  }
  const stages=arenas.map((k,i)=>{
    const a=ARENAS[k], tile=button('arenaTile',a.name);
    const img = new Image(); img.alt=''; img.src=thumbs[k]=view.preview(k);
    const caption=document.createElement('b'); caption.textContent=a.name;
    tile.append(img,caption);
    tile.onpointermove=e=>{ if (e.movementX || e.movementY) highlight(i); }; tile.onfocus=()=>highlight(i);
    tile.onclick=()=>{highlight(i);closeStages(true);};
    $('arenas').append(tile);
    return tile;
  });

  const motion=document.createElement('canvas');
  motion.width=288; motion.height=162; motion.setAttribute('aria-hidden','true');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function animate(dt) {
    if ($('stages').hidden || reduced.matches) {
      if(motion.parentNode) motion.remove();
      view.menu(dt,arena);
    } else {
      view.menu(dt,arenas[candidate],motion);
      if(!motion.parentNode) $('stageScene').append(motion);
    }
  }
  function drawSolo(on) {
    const p=on.find(s=>s.slot===active), slot=slots[active];
    const focus=p || {...slot,slot:active,look:0};
    const key=focus.kind+focus.look, info=FIGHTERS[focus.kind];
    $('menu').style.setProperty('--tag',tagColor(focus));
    $('owner').textContent=p ? label(p) : 'P'+(active+1);
    $('fighterName').textContent=info.name;
    $('fighterTitle').textContent=info.title;
    $('plan').textContent=info.tip || info.specials.join(' / ');
    const page=pageOf(slot.cursor);
    $('pageNav').hidden=pages(kinds.length)===1;
    $('pageNo').textContent=(page+1)+'/'+pages(kinds.length);
    const nextIndex = (page + 1) * PAGE;
    $('grid').classList.toggle('duoPage', kinds.length-page*PAGE === 2);
    $('nextFaces').textContent = nextIndex === kinds.length - 1 ? FIGHTERS[kinds[nextIndex]].name + ' >' :
      nextIndex < kinds.length ? 'More >' : '>';
    if(key!==lastProfile) {
      const tile = tiles[slot.cursor].tile;
      if (tile.classList.contains('showcase') || tile.classList.contains('duo'))
        tile.firstChild.src=pictures['stance-'+key] ||= view.stance(focus.kind, focus.look);
      const art=$('portrait'); art.classList.remove('enter');
      art.src=pictures[key] ||= view.artwork(focus.kind,focus.look);
      art.classList.toggle('group',focus.kind==='kris');
      art.alt=focus.kind==='kris'?'Kris and her two Basenjis':info.name; void art.offsetWidth; art.classList.add('enter'); lastProfile=key;
    }
    tiles.forEach(({tile,flags},i)=>{
      tile.hidden=pageOf(i)!==page;
      const sel=i===slot.cursor;
      tile.classList.toggle('active',sel);
      tile.setAttribute('aria-pressed',String(sel)); flags.replaceChildren();
    });
    for (const player of on) {
      const flag=document.createElement('i');
      flag.textContent=label(player); flag.style.setProperty('--flag',tagColor(player));
      tiles[kinds.indexOf(player.kind)].flags.append(flag);
    }
  }
  function redraw() {
    const multi=multiplePads();
    for(const [i,p] of outfits) if(!multi || p.by!==slots[i].by) {
      locks.delete(i);
      outfits.delete(i);
    }
    const on=chosen(), devices=pads();
    $('menu').classList.toggle('multi',multi);
    $('stations').hidden=!multi;
    $('profile').hidden=$('roster').hidden=$('shuffle').hidden=multi;
    if(multi) {
      for(const p of on) outfits.set(p.slot,p);
      $('stations').classList.toggle('compact',on.length>2);
      stations ||= makeStations();
      stations.forEach((draw,i)=>{
        const p=on.find(s=>s.slot===i);
        const pad=devices.find(g=>'pad'+g.index===slots[i].by);
        const source=pad?padName(pad):({keys1:'WASD',keys2:'Arrows',cpu:'CPU'})[slots[i].by];
        draw(p,source,locks.has(i),on.indexOf(p)===1);
      });
    } else drawSolo(on);
    $('location').src=thumbs[arena]; $('locationName').textContent=ARENAS[arena].name;
    $('arena').title=ARENAS[arena].tip;
    $('fight').disabled=on.length<2;
    $('fight').innerHTML=on.length<2?'Need two':'<small>ENTER</small>FIGHT';
    drawSlots(on,devices); hints();
    view.setFighters(on);
  }
  let lastSeats='';
  function drawSlots(on,devices) {
    const choices=[['keys1','WASD'],['keys2','Arrows'],...devices.map(g=>['pad'+g.index,padName(g)]),['cpu','CPU'],['off','Empty']];
    // Preserve a focused seat menu when a different player moves.
    const signature=JSON.stringify([choices,slots.map(s=>s.by)]);
    if(signature===lastSeats) {
      for(const [i,el] of Array.from($('slots').children).entries()) {
        el.classList.toggle('active',i===active);
        const p=on.find(o=>o.slot===i);
        if(!p) continue;
        if(p.by==='cpu') el.querySelector('.level').value=p.level;
        const pick=el.firstChild, name=pick.querySelector('b');
        if(name.textContent!==FIGHTERS[p.kind].name) name.textContent=FIGHTERS[p.kind].name;
        const icon=pick.querySelector('img'), src=face(p);
        if(icon.src!==src) icon.src=src;
      }
      return;
    }
    lastSeats=signature;
    $('slots').replaceChildren(...slots.map((s,i)=>{
      const el=document.createElement('div'), p=on.find(o=>o.slot===i);
      el.className='slot'+(p?'':' off')+(active===i?' active':'');
      el.style.setProperty('--tag',tagColor({slot:i}));
      const pick=button('whoPick','Choose fighter for slot '+(i+1));
      pick.innerHTML='<span>'+(p?label(p):'P'+(i+1))+'</span><b>'+(p?FIGHTERS[s.kind].name:'+ Join')+'</b>';
      if(p) {
        const icon=new Image(); icon.alt=''; icon.src=face(p); pick.append(icon);
      }
      pick.onclick=()=>edit(i);
      const options=document.createElement('div'); options.className='options';
      const by=dropdown('Who plays slot '+(i+1),choices,s.by,value=>{
        returning.clear();
        for(const o of slots) if(o!==s && o.by===value && !['cpu','off'].includes(value)) {
          o.by=original.get(o)==='off'?'off':'cpu';
          original.delete(o);
        }
        original.delete(s);
        s.by=value;
        if(value!=='off') active=i;
        else if(i===active) active=Math.max(0,slots.findIndex(o=>o.by!=='off'));
        redraw();
      });
      by.className='source'; options.append(by);
      if(s.by==='cpu') {
        const level=dropdown('CPU difficulty in slot '+(i+1),Object.keys(LEVELS).map(k=>[k,k]),s.level,value=>{s.level=value;level.blur();});
        level.className='level'; options.append(level);
      }
      el.append(pick,options); return el;
    }));
  }
  function edit(i) {
    if(slots[i].by==='off') slots[i].by='cpu';
    returning.delete(slots[i]);
    active=i; sound(); redraw();
  }
  function next() {
    const on=chosen(); edit((on.find(s=>s.slot>active)||on[0]||{slot:0}).slot);
  }
  function choose(i,index) {
    if(locks.has(i)) return;
    // Controller browsing never moves the host's keyboard/CPU edit target.
    if(!multiplePads() || !slots[i].by.startsWith('pad')) active=i;
    const s=slots[i];
    returning.delete(s);
    if(s.by==='off') s.by='cpu';
    if(s.kind==='jimmy' && kinds[index]==='jimmy') {
      s.purple=!s.purple;
      outfits.delete(i);
    }
    s.cursor=index;
    s.kind=kinds[index];
    sound(); redraw();
  }
  function pageTurn(dir) {
    choose(active,stepPage(slots[active].cursor,dir,kinds.length));
  }
  function random(i) {
    choose(i,(slots[i].cursor+1+Math.floor(Math.random()*(kinds.length-1)))%kinds.length);
  }
  $('shuffle').onclick=()=>{ $('shuffle').blur(); random(active); };
  $('prevFaces').onclick=()=>pageTurn(-1);
  $('nextFaces').onclick=()=>pageTurn(1);
  function highlight(i) {
    candidate=i;
    stages.forEach((el,j)=>{
      el.classList.toggle('active',i===j); el.setAttribute('aria-pressed',String(i===j));
    });
    const key=arenas[i], a=ARENAS[key];
    $('stageCount').textContent=String(i+1).padStart(2,'0')+' / '+String(arenas.length).padStart(2,'0');
    $('stageName').textContent=a.name;
    $('stageType').textContent=a.type;
    $('stageTip').textContent=a.tip;
    $('stageStill').src=thumbs[key];
  }
  let stageOwner=null;
  function showStages(owner=null) {
    stageOwner=owner;
    const seat=owner && chosen().find(p=>p.by===owner);
    $('stageHeading').textContent=seat ? label(seat)+'  Choose arena' : 'Choose arena';
    sound(); $('stages').hidden=false;
    for(const el of $('menu').children) el.inert=el!==$('stages');
    highlight(arenas.indexOf(arena));
    stages[candidate].focus({preventScroll:true});
  }
  function closeStages(keep) {
    stageOwner=null;
    document.activeElement.blur();
    if (keep) arena=arenas[candidate];
    $('stages').hidden=true; for(const el of $('menu').children) el.inert=false;
    sound(); redraw();
  }
  function move(i,dx,dy) {
    if(!$('stages').hidden) {
      const j=stepFace(candidate,dx,dy,arenas.length);
      highlight(j); stages[j].focus(); sound(); return;
    }
    choose(i,stepFace(slots[i].cursor,dx,dy,kinds.length));
  }
  $('arena').onclick=()=>showStages();
  $('back').onclick=()=>closeStages(false); $('confirm').onclick=()=>closeStages(true);
  $('stocks').onchange=()=>$('stocks').blur();
  const bySource = by => slots.findIndex(s=>s.by===by);
  addEventListener('keydown',e=>{
    if(!inMenu() || !$('controls').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    const c=e.code, navigating=!$('stages').hidden;
    if(e.target.tagName==='SELECT') return;
    if(c==='Tab') return;
    if(e.repeat) {if(directions[c] || c==='Enter') e.preventDefault(); return;}
    wake();
    if(directions[c]) {
      e.preventDefault(); document.activeElement.blur();
      const owner=bySource(c.startsWith('Arrow')?'keys2':'keys1');
      // With two keyboard players each half owns its cursor. Number
      // shortcuts temporarily give the host access to a computer seat.
      const i=slots[active].by==='cpu' && !c.startsWith('Arrow') ? active : owner<0 ? active : owner;
      move(i,...directions[c]); return;
    }
    if(navigating) {
      if(c==='Escape') closeStages(false);
      if(['Enter','KeyF','Comma','Space'].includes(c)) {
        if(e.target===$('back')) closeStages(false); else closeStages(true);
        e.preventDefault();
      }
      return;
    }
    if(/^Digit[1-4]$/.test(c)) edit(Number(c.slice(-1))-1);
    else if(c==='KeyR') showStages();
    else if(c==='KeyT') $('shuffle').click();
    else if(pages(kinds.length)>1 && (c==='KeyQ'||c==='KeyE')) pageTurn(c==='KeyQ'?-1:1);
    else if(c==='KeyF' || c==='Comma') next();
    else if(c==='Enter' && !(e.target.tagName==='BUTTON' && e.target.offsetWidth && e.target.matches(':focus-visible'))) {
      e.preventDefault(); start();
    }
  });

  // A pad can join an existing keyboard player, or take P1 in one press.
  // Never displace another gamepad or a second keyboard player.
  let soloPad=null, lastPad=null;
  function soloOption(i) {
    if(i===0 && slots[1].by==='cpu' && bySource('keys1')<0) return 'Join WASD';
    if(i>0 && slots[0].by==='keys1') return 'Solo';
    return '';
  }
  function switchSides(i) {
    if(!soloOption(i)) return;
    returning.clear();
    if(i===0) {
      original.delete(slots[0]); original.set(slots[1],'cpu');
      slots[1].by=slots[0].by; slots[0].by='keys1'; soloPad=null; edit(1);
    } else {
      soloPad=slots[0].by=slots[i].by; slots[i].by=original.get(slots[i]) || 'cpu';
      original.delete(slots[i]);
      if(slots.slice(1).every(s=>s.by==='off')) slots[1].by='cpu';
      edit(0);
    }
  }
  function singleCPU() {
    const cpus=slots.filter(s=>s.by==='cpu');
    return cpus.length===1?cpus[0]:null;
  }
  function hints() {
    const padIndex=slots.findIndex(s=>s.by.startsWith('pad'));
    $('menu').classList.toggle('hasPad',padIndex>=0);
    const option=soloOption(padIndex);
    const sideways=slots.some(s=>/^padjoy\d+[LR]$/.test(s.by));
    if(multiplePads()) {
      const left=singleCPU()?'CPU level':'Next page';
      $('legend').innerHTML='<span><em>Bottom</em> Lock</span><span><em>Right</em> Edit</span>'+
        '<span><em>Top</em> Random</span><span><em>Left</em> '+left+'</span>';
      $('arena').lastElementChild.textContent=(sideways?'SL/SR':'L/R')+'  Arena';
    } else {
      $('arena').lastElementChild.textContent='R  Change';
      $('legend').innerHTML=padIndex<0?'<em>WASD</em> or <em>Arrows</em> to choose':
        '<em>Stick</em> Move &nbsp; <em>'+(sideways?'SL/SR':'L/R')+'</em> Arena'+(option?' &nbsp; <em>Top</em> '+option:'')+
        (singleCPU()?' &nbsp; <em>Left</em> CPU level':'');
    }
    if(padIndex>=0 && !$('fight').disabled) $('fight').innerHTML='<small>'+(sideways?'+/-':'+')+' / ENTER</small>FIGHT';
    $('back').textContent=padIndex>=0?'Right / Esc  Back':'Esc  Back';
    $('confirm').textContent=padIndex>=0?'Bottom / Enter':'Enter  Select';
  }
  // Restore the CPU or empty seat a controller took, including when one
  // upright pair becomes two players. Explicit seat choices take priority.
  const original = new Map(), returning = new Map();
  function releaseMissing(list) {
    const connected=new Set(list.map(p=>'pad'+p.index));
    const split=multiplePads() && !list.some(p=>p.joy==='P');
    for(const s of slots) if(s.by.startsWith('pad') && !connected.has(s.by)) {
      // Restore the same fighter on a brief loss of a sideways controller.
      // An explicit edit or another player joining cancels its reservation.
      if(split && /^padjoy\d+[LR]$/.test(s.by)) returning.set(s,s.by);
      const wasKeyboard=original.get(s)==='keys1' || (s===slots[0] && s.by===soloPad);
      s.by=wasKeyboard && bySource('keys1')<0 ? 'keys1' : original.get(s)==='off'?'off':'cpu';
      original.delete(s);
    }
    if(slots[0].by!==soloPad) soloPad=null;
    if(slots[active].by==='off') active=Math.max(0,slots.findIndex(s=>s.by!=='off'));
  }
  function showJoy(open) {
    $('controlGuide').hidden=open;
    $('joyPanel').hidden=!open;
    if(open) showInputs(pads());
    $(open?'closeJoy':'joySetup').focus();
  }
  $('joySetup').onclick=()=>showJoy(true);
  $('directJoy').hidden=!joyLink.available;
  $('directJoy').onclick=()=>joyLink.connect();
  $('stopJoy').onclick=()=>{joyLink.stop(); $('directJoy').focus();};
  $('closeJoy').onclick=()=>showJoy(false);
  for (const mode of ['together','sideways']) $(mode).onclick=()=>{
    returning.clear();
    setSideways(mode==='sideways');
    for (const id of ['together','sideways']) $(id).setAttribute('aria-pressed',String(id===mode));
    sound();
  };
  const joyPads=list=>list.filter(p=>p.joy).slice(0,slots.length);
  const available=(players)=>players.every((_,i)=>{
    const by=slots[i].by;
    return ['keys1','cpu','off'].includes(by) || by.startsWith('padjoy');
  });
  $('useJoy').onclick=()=>{
    const players=joyPads(pads());
    if(!players.length || !available(players)) return;
    returning.clear();
    // Keep fighters, difficulties and any unrelated seats chosen by hand.
    for(const s of slots) if(s.by.startsWith('padjoy')) {
      s.by=original.get(s) || 'cpu';
      original.delete(s);
    }
    players.forEach((p,i)=>{
      original.set(slots[i],slots[i].by);
      slots[i].by='pad'+p.index;
    });
    soloPad=slots[0].by;
    if(players.length===1 && slots.slice(1).every(s=>s.by==='off')) slots[1].by='cpu';
    showJoy(false); $('close').click(); edit(0);
  };
  // Sideways players can have different resting pressure. Keep the paired
  // setting independent, and don't replace a focused slider as the stick moves.
  const sliders = ['P','L','R'].map(hand=>{
    const label=document.createElement('label'), slider=document.createElement('input');
    label.dataset.hand=hand;
    const name=hand==='P'?'Pair':hand==='L'?'Left':'Right';
    const value=document.createElement('output');
    slider.type='range'; slider.id='joyZone'+hand;
    slider.setAttribute('aria-label',name+' Joy-Con dead zone');
    Object.assign(slider,{min:JOY_ZONE.min,max:JOY_ZONE.max,step:JOY_ZONE.step});
    value.htmlFor.add(slider.id);
    label.append(name,slider,value); $('joySliders').append(label);
    const update=()=>{
      slider.value=joyZone(hand);
      slider.setAttribute('aria-valuetext',slider.value+' percent');
      value.value=slider.value+'%';
    };
    slider.oninput=()=>{setJoyZone(hand,slider.valueAsNumber);update();};
    update();
    return {hand,label,update};
  });
  $('zoneReset').onclick=()=>{
    for(const {hand,label,update} of sliders) if(!label.hidden) {
      setJoyZone(hand,JOY_ZONE.initial); update();
    }
    sound();
  };
  // Raw stick travel alongside the accepted input makes it possible to tune
  // the resting position even when the game is ignoring every small push.
  const tilt=v=>{
    const percent=Math.round((v||0)*100);
    return (percent>0?'+':'')+percent+'%';
  };
  let lastReadout='';
  function showInputs(list) {
    const players=joyPads(list), n=players.length;
    const signals=players.map(p=>heldActions(p,true));
    const axes=players.map(p=>[tilt(p.axes[0]),tilt(-p.axes[1])]);
    const split=$('sideways').getAttribute('aria-pressed')==='true';
    const canUse=available(players);
    const direct=players.some(p=>p.direct);
    const connection=joyLink.message || (!n && gamepadIssue) ||
      (!document.hasFocus() ? 'Click inside the game. Release the buttons, then tap a face button.' :
      !n ? (joyLink.available ? 'Already connected in Bluetooth? If a button press does nothing, choose your Joy-Con directly.' :
        'Click this game and tap a face button. For direct input, open the game in Chrome.') :
      direct ? 'Direct input active. Stop returns to automatic detection.' :
      joyLink.active ? 'Automatic input active. Direct input is on standby.' :
      'Rest your thumbs. Raise the dead zone until you see Neutral.');
    const key=[list.length,split,canUse,connection,direct,joyLink.busy,joyLink.active,
      ...players.map((p,i)=>p.index+signals[i]+axes[i])].join('/');
    if(key===lastReadout) return;
    lastReadout=key;
    if($('joyMessage').textContent!==connection) $('joyMessage').textContent=connection;
    $('directJoy').disabled=joyLink.busy;
    $('stopJoy').hidden=!joyLink.active;
    const hands=split ? ['L','R'] : n ? players.map(p=>p.joy) : ['P'];
    for(const {hand,label} of sliders) label.hidden=!hands.includes(hand);
    const count=players.reduce((sum,p)=>sum+(p.joy==='P'?2:1),0);
    $('joyCount').textContent=count ? count+' connected'+(direct?' / Direct':'') :
      gamepadIssue ? 'Check access' : 'Waiting for input';
    $('joyLive').replaceChildren(...players.map((p,i)=>{
      const line=document.createElement('div'), label=document.createElement('b');
      label.textContent=p.label;
      line.dataset.hand=p.joy;
      line.classList.toggle('held',signals[i]!=='Neutral');
      const actions=document.createElement('span');
      actions.textContent=signals[i];
      line.append(label,actions);
      axes[i].forEach((value,j)=>{
        const raw=document.createElement('small');
        raw.textContent=(j?'Y ':'X ')+value;
        line.append(raw);
      });
      return line;
    }));
    if(!n) {
      const help=document.createElement('div');
      help.className='connectHelp';
      help.innerHTML='<em>1</em> Hold SYNC, then connect in Mac Bluetooth settings.<br>'+
        '<em>2</em> Click inside the game and tap an arrow or face button.<br>'+
        (list.length?'Another pad is visible. Check its buttons under Controls.':
          'A single left or right Joy-Con works sideways.');
      $('joyLive').append(help);
    }
    const single=count===1;
    $('joyHelp').textContent=single ?
      'Hold the stick on the left. SL/SR shields. Press '+(players[0].joy==='L'?'-':'+')+' to start.' :
      split ? 'Pick together. Bottom locks, Right edits, SL/SR picks the arena. Start with + or -.' :
      'Left stick moves. B attacks, A uses special, X or Y jumps. + starts.';
    const use=$('useJoy');
    use.disabled=!n || !canUse;
    use.textContent=!canUse ? 'Seats in use' : n<2?'Use P1':n===2?'Use P1 + P2':'Use P1 - P'+n;
    if(!canUse) $('joyHelp').textContent='Another player has a seat. Use the seat menus to assign Joy-Cons.';
  }

  // Poll edges, never autorepeat, so a held stick cannot skip a tile.
  const previous=new Map();
  function controllers(list, onCommand) {
    const ids=new Set(list.map(p=>p.index)), menu=inMenu();
    const changed=ids.size!==history.size || list.some(p=>!history.has(p.index));
    if(changed) {
      if(menu) releaseMissing(list);
      if(menu) for(const p of list) if(!history.has(p.index) && bySource('pad'+p.index)<0) {
        const source='pad'+p.index;
        const seat=slots.find(s=>returning.get(s)===source && ['keys1','off','cpu'].includes(s.by));
        const s=seat || slots.find(o=>o.by==='cpu') || slots.find(o=>o.by==='off');
        if(s) {
          returning.delete(s);
          original.set(s,s.by);
          s.by=source;
          if(!multiplePads()) active=slots.indexOf(s);
        }
      }
      for(const i of history) if(!ids.has(i)) previous.delete(i);
      history=ids;
      if(menu && stageOwner && bySource(stageOwner)<0) closeStages(false);
      else if(menu) redraw();
    }
    if(!$('controls').hidden) {
      for(const p of list) if(p.buttons.some(b=>b.pressed)||p.axes.some(a=>Math.abs(a)>0.5)) lastPad=p.index;
      const recent=list.find(p=>p.index===lastPad)||list[0];
      if(!$('joyPanel').hidden) showInputs(list);
      const status=list.filter(p=>p===recent).map(p=>{
        const name=p.joy ? padName(p) : padName(p)+' '+p.id.slice(0,28)+' ['+(p.mapping||'raw')+']';
        return (list.length>1?list.length+' pads / ':'')+name+' '+(heldActions(p)||'ready');
      }).join('  /  ');
      $('padstatus').textContent=status || gamepadIssue || 'No pad detected. Press a button or open Joy-Cons.';
    }
    // Sample both halves before changing screens. An early Start from P1
    // must not leave P2's simultaneous Start queued as Pause on the next frame.
    const inputs=list.map(p=>{
      const input=readPad(p), old=previous.get(p.index);
      const now={ x:Math.abs(input.x)>0.6?Math.sign(input.x):0,
        y:Math.abs(input.y)>0.6?-Math.sign(input.y):0, go:input.attack, back:input.special, arena:input.shield, left:!!p.buttons[2]?.pressed, top:!!p.buttons[3]?.pressed, start:!!p.buttons[9]?.pressed };
      previous.set(p.index,now);
      return {p,old,now};
    });
    if(!$('controls').hidden) return;
    let startPad=null, openArena=null;
    const multi=multiplePads();
    for(const {p,old,now} of inputs) {
      // Ignore the button that made a newly connected pad visible to the browser.
      if(!old) continue;
      const source='pad'+p.index, i=bySource(source);
      const cmd = now.start&&!old.start?'start':now.go&&!old.go?'go':now.back&&!old.back?'back':
        now.x && old.x!==now.x ? now.x : now.y && old.y!==now.y ? now.y : null;
      if(!menu) {
        if(cmd && onCommand(cmd,p.index)) return;
        continue;
      }
      if(i<0 || (stageOwner && stageOwner!==source)) continue;
      if(!$('stages').hidden) {
        if(!stageOwner && multi && cmd && cmd!=='start') {
          stageOwner=source;
          $('stageHeading').textContent=label({slot:i})+'  Choose arena';
        }
        if(now.go && !old.go) { closeStages(true); return; }
        if(now.back && !old.back) { closeStages(false); return; }
        if(now.x && old.x!==now.x) move(i,now.x,0);
        else if(now.y && old.y!==now.y) move(i,0,now.y);
        continue;
      }
      if(now.start && !old.start) { startPad=p.index; continue; }
      if(now.arena && !old.arena) { openArena ??= source; continue; }
      if(multi && locks.has(i)) {
        if(now.back && !old.back) lock(i,false);
        continue;
      }
      if(now.x && old.x!==now.x) move(i,now.x,0);
      else if(now.y && old.y!==now.y) move(i,0,now.y);
      if(now.top && !old.top) {
        if(multi) random(i);
        else switchSides(i);
      } else if(now.left && !old.left) {
        const cpu=singleCPU();
        if(cpu) {
          const levels=Object.keys(LEVELS);
          cpu.level=levels[(levels.indexOf(cpu.level)+1)%levels.length]; redraw(); sound();
        } else if(multi) choose(i,stepPage(slots[i].cursor,1,kinds.length));
      } else if(now.go && !old.go) {
        if(multi) lock(i,true);
        else edit(i);
      }
    }
    if(openArena) showStages(multi?openArena:null);
    else if(startPad!==null) onCommand('start',startPad);
  }
  function reconnect() {
    locks.clear();
    releaseMissing(pads());
    redraw();
  }
  return {
    open:reconnect, unlock, kinds, chosen, controllers, animate,
    get arena(){return arena;},
    get page(){return pageOf(slots[active].cursor);},
    get modal(){return !$('stages').hidden || !$('controls').hidden;},
  };
}
