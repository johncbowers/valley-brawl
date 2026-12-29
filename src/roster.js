// A roster page is two rows. Vertical movement crosses page boundaries,
// and page shortcuts preserve the seat's relative position where possible.
export const COLS = 3, PAGE = COLS * 2;
export const pageOf = index => Math.floor(index/PAGE);
export const pages = count => Math.ceil(count/PAGE);
const wrap = (n,length) => (n+length)%length;

export function stepFace(index,dx,dy,count) {
  const row = Math.floor(index/COLS), col = index%COLS;
  if (dx) return row*COLS + wrap(col+dx,Math.min(COLS,count-row*COLS));
  const next = wrap(row+dy,Math.ceil(count/COLS));
  return Math.min(count-1,next*COLS+col);
}
export function stepPage(index,dir,count) {
  return Math.min(count-1,wrap(pageOf(index)+dir,pages(count))*PAGE+index%PAGE);
}
