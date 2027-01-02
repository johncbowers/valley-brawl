import { moveCard } from './move-card.js';
import { FIGHTERS } from './fighters.js';
import { pageOf, pages, stepPage } from './roster.js';
import { tagColor, label } from './seats.js';

// Each seat keeps its own grid DOM, including focus and the current page.
// The second column reverses the layout, never the lettering on the artwork.
export function createStation(host, slot, { kinds:KINDS, face, toggleMoves, artwork, pick, random, lock }) {
  const panel=document.createElement('section');
  panel.className='station';
  panel.dataset.slot=slot;
  panel.style.setProperty('--tag', tagColor({slot}));
  panel.innerHTML=`
    <div class="poster">
      <img alt="">
      <div class="nameplate" aria-live="polite"><b></b><span></span></div>
    </div>
    <div class="stationHead"><b></b><span></span><button class="lock"></button></div>
    <div class="faces"></div>
    <div class="stationNav">
      <button class="prev">&lt;</button><span></span><button class="next">&gt;</button>
      <button class="roll">Random</button>
    </div>`;
  host.append(panel);
  const get=selector=>panel.querySelector(selector);
  const image=get('.poster img'), grid=get('.faces'), latch=get('.lock');
  const prev=get('.prev'), next=get('.next'), roll=get('.roll');
  const turn=dir=>pick(slot,stepPage(cursor,dir,KINDS.length));
  prev.onclick=()=>turn(-1);
  next.onclick=()=>turn(1);
  roll.onclick=()=>random(slot);
  latch.onclick=()=>lock(slot,!panel.classList.contains('ready'));
  let cursor=-1, lastArt='', lastKey='';
  const count=pages(KINDS.length);
  const faces=KINDS.map((kind,index)=>{
    const info=FIGHTERS[kind], tile=document.createElement('button');
    tile.className='tile';
    tile.style.setProperty('--accent',info.accent || '#5771bc');
    tile.setAttribute('aria-label',info.name);
    tile.innerHTML='<img alt=""><b></b>';
    tile.firstChild.src=face({kind,look:0});
    tile.title=info.tip || info.specials.join(' / ');
    tile.lastChild.textContent=info.name;
    tile.onclick=()=>pick(slot,index);
    grid.append(tile);
    return tile;
  });
  const drawCard=moveCard(panel,()=>toggleMoves(slot));
  return (p,source,ready,right,open)=>{
    panel.hidden=!p;
    if(!p) return;
    panel.classList.toggle('right',right);
    for(const child of panel.children) if(!child.matches(".moveToggle,.moveCard")) child.inert=open;
    drawCard(p.kind,open,p.by.startsWith('pad') && (!ready || open)?'Right':'',p.by);
    const key=[p.kind,p.look,source,ready].join('/');
    if(lastKey===key) return;
    lastKey=key;
    const player=label(p), info=FIGHTERS[p.kind], page=pageOf(p.cursor);
    panel.setAttribute('aria-label',player+' '+source);
    get('.stationHead b').textContent=player;
    get('.stationHead span').textContent=source;
    get('.nameplate b').textContent=info.name;
    get('.nameplate span').textContent=info.title;
    if(lastArt!==p.kind+p.look) {
      image.src=artwork(p);
      image.alt=p.kind==='kris'?'Kris and her two Basenjis':info.name;
      image.classList.toggle('group',p.kind==='kris');
      lastArt=p.kind+p.look;
    }
    panel.classList.toggle('ready',ready);
    latch.textContent=ready?'Ready':'Lock';
    latch.setAttribute('aria-pressed',String(ready));
    latch.setAttribute('aria-label',(ready?'Unlock ':'Lock ')+player+' '+info.name);
    latch.title=ready?'Unlock fighter':'Lock fighter';
    prev.setAttribute('aria-label',player+' previous fighters');
    next.setAttribute('aria-label',player+' next fighters');
    roll.setAttribute('aria-label',player+' random fighter');
    get('.stationNav span').textContent=(page+1)+'/'+count;
    prev.hidden=next.hidden=get('.stationNav span').hidden=count===1;
    prev.disabled=next.disabled=roll.disabled=ready;
    cursor=p.cursor;
    faces.forEach((tile,index)=>{
      tile.hidden=pageOf(index)!==page;
      tile.disabled=ready;
      tile.classList.toggle('active',index===cursor);
      tile.setAttribute('aria-pressed',String(index===cursor));
    });
  };
}
