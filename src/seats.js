// Player identification follows the seat even when fighters share an outfit.
const colors = ['#ffba43','#73c5ff','#ff786d','#6be6ab'];
export const tagColor = p => colors[p.slot];
export const label = p => (p.by === 'cpu' ? 'C' : 'P') + (p.slot+1);
