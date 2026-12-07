import { CELL,COLS,ROWS } from '../../../shared/geometry';
import { rock, dry, toxic } from '../model/earth';
export function terrainCanvas() {
  const canvas=document.createElement('canvas');
  canvas.width=COLS*CELL;canvas.height=ROWS*CELL;
  const c=canvas.getContext('2d')!;
  c.fillStyle='#28342c';c.fillRect(0,0,canvas.width,canvas.height);
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++) {
    const p={x,y},px=x*CELL,py=y*CELL;
    c.fillStyle=rock(p)?'#6d7064':toxic(p)?'#534447':dry(p)?'#584d39':(x+y)%2===0?'#2b3a2f':'#2a382e';
    c.fillRect(px+1,py+1,CELL-2,CELL-2);
    if(rock(p)) {
      c.fillStyle='#858679';c.beginPath();c.moveTo(px+8,py+16);c.lineTo(px+24,py+8);c.lineTo(px+35,py+20);c.lineTo(px+29,py+34);c.lineTo(px+11,py+32);c.closePath();c.fill();
    } else for(let k=0;k<6;k++) {
      c.fillStyle=['#9aa3832c','#a2a98a19','#d7c9a921'][k%3];
      const dx=((x*19+y*7+k*13)%36)+4,dy=((x*3+y*29+k*17)%36)+4;
      c.fillRect(px+dx,py+dy,1.5,1.5);
    }
  }
  return canvas;
}
