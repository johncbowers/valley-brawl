import { FIGHTERS } from './fighters.js';

// Neutral, side, up, down. Keep input labels and names tied to the roster.
export const effects = {
  john:['Toss a bursting icosahedron','Charge on a cross bike','Rise in a spiral of solids','Dive elbow first'],
  thomas:['Send out a sound wave','Steer the returning cap','Leap to a climbing hold','Counter an incoming hit'],
  chris:['Blow a smoke ring','Rush through a rival','Strike as you climb','Drop hard from above'],
  will:['Flash the camera up close','Throw Sloth Baby','Vault high with a spoon','Counter with a hug'],
  maddy:['Flash a short beam','Dash into a rival','Hit repeatedly as you rise','Counter an incoming hit'],
  phil:['Flick coffee in an arc','Shoot a circle packing','Ride a column of steam','Slam tiles on both sides'],
  kris:['Call a swooping cardinal','Charge behind a Basenji','Leap between the dogs','Dogs close from both sides'],
  kellie:['Hit hardest at the tip','Arc a spinning trowel','Climb back to the ledge','Dig to launch rivals up'],
  michael:['Flip an egg forward','Pull foes or steer the egg','Rise with a burst of fire','Slam down with the pan'],
  alvin:['Bounce an arcade token','Hit harder on the return','Spring back to the stage','Counter an incoming hit'],
  isaac:['Cast a slow voxel','Dash through a rival','Rise through a portal','Sweep both sides in VR'],
  kevin:['Fire from you or the bot','Deploy a rolling laser bot','Ride a plane upward','Land hard on both sides'],
  reece:['A note pauses, then flies','Splash a blue martini','Spring off sticky notes','Pin, then jump or shield'],
  mike:['Mail splits on impact','Race on an e-scooter','Ride the server updraft','Copies join your next hit'],
  jimmy:['Fire three papers','Charge with a wax seal','Spin upward for many hits','Reflect incoming shots'],
};

export function moveCard(host, toggle) {
  const button=document.createElement('button');
  button.className='moveToggle';
  button.onclick=()=>{ button.blur(); toggle(); };
  const card=document.createElement('div');
  card.className='moveCard';
  card.setAttribute('aria-live','polite');
  const title=document.createElement('strong');
  card.append(title);
  const rows=['Neutral','Side','Up','Down'].map(direction=>{
    const row=document.createElement('div');
    row.innerHTML='<span></span><b></b><small></small>';
    row.firstChild.textContent=direction;
    card.append(row);
    return row;
  });
  host.append(card,button);
  return (kind,open,shortcut,source)=>{
    const fighter=FIGHTERS[kind];
    button.textContent=(shortcut?shortcut+'  ':'')+(open?'Back':'Moves');
    button.setAttribute('aria-label',(open?'Close moves for ':'Show moves for ')+fighter.name);
    button.setAttribute('aria-expanded',String(open));
    card.hidden=!open;
    if(!open || (card.dataset.kind===kind && card.dataset.source===source)) return;
    card.dataset.source=source;
    const keys=source==='keys1'?['G','A/D + G','W + G','S + G']:
      source==='keys2'?['.','Side+.','Up+.','Down+.']:['Neutral','Side','Up','Down'];
    card.dataset.kind=kind;
    title.textContent=fighter.name+' / Special';
    rows.forEach((row,i)=>{
      row.firstChild.textContent=keys[i];
      row.children[1].textContent=fighter.specials[i];
      row.lastChild.textContent=effects[kind]?.[i] || '';
    });
  };
}
