import type { Colony, Tool } from '../../../shared/document';
import { at, CELL, isNeighbor, origin } from '../../../shared/geometry';

const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

export function drawNetwork(c: CanvasRenderingContext2D, state: Colony, tool: Tool) {
  const active=new Set(state.connected);
  const closed=new Set(state.closedEdges);
  const pumpNode=new Set(state.pumps.map(p=>p.node));
  for(const a of state.nodes)for(const b of state.nodes) {
    if(a.id>=b.id||!isNeighbor(a,b)||a.health<=0||b.health<=0)continue;
    const isClosed=closed.has(edgeKey(a.id,b.id));
    c.strokeStyle=isClosed?'#7a5550':active.has(a.id)&&active.has(b.id)?'#d8e3ad':'#8f8a72';
    c.lineWidth=a.thick&&b.thick?7:3;
    if(isClosed)c.setLineDash([5,5]);
    c.beginPath();c.moveTo((a.x+.5)*CELL,(a.y+.5)*CELL);c.lineTo((b.x+.5)*CELL,(b.y+.5)*CELL);c.stroke();
    c.setLineDash([]);
  }
  const selected=state.nodes.find(n=>n.id===state.selected);
  if(selected&&tool==='grow') {
    c.fillStyle='#a4d5a324';
    for(const d of [[1,0],[-1,0],[0,1],[0,-1]]) {
      c.fillRect((selected.x+d[0])*CELL+3,(selected.y+d[1])*CELL+3,CELL-6,CELL-6);
    }
  }
  for(const food of state.foods) {
    const x=(food.x+.5)*CELL,y=(food.y+.5)*CELL;
    c.fillStyle=food.remaining>0?'#d89d64':'#796e54';c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.fill();
    c.strokeStyle='#efd8ac';c.lineWidth=1;c.beginPath();c.arc(x,y,16,-Math.PI/2,-Math.PI/2+Math.PI*2*food.remaining/food.initial);c.stroke();
    c.font='11px sans-serif';c.textAlign='center';c.fillStyle='#f2e7cb';c.fillText(food.name,x,y+29);
  }
  for(const node of state.nodes) {
    const x=(node.x+.5)*CELL,y=(node.y+.5)*CELL;
    c.fillStyle=node.health<=0?'#6b6459':node.thick?'#e7dcb5':'#e6ecc0';
    c.beginPath();c.arc(x,y,at(node,origin)?10:node.thick?7:5,0,Math.PI*2);c.fill();
    if(node.stock>.05) {c.fillStyle='#e5b36b';c.beginPath();c.arc(x,y,2+Math.min(4,node.stock),0,Math.PI*2);c.fill();}
    if(pumpNode.has(node.id)) {
      c.strokeStyle='#8fc7e8';c.lineWidth=2;c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.stroke();
      c.fillStyle='#8fc7e8';c.font='9px sans-serif';c.textAlign='center';c.fillText('泵',x,y-14);
    }
    const pressure=state.pressure[node.id];
    if(pressure!==undefined&&Math.abs(pressure)>.05) {
      c.fillStyle=Math.abs(pressure)>=.9?'#ef8f7a':'#9fd0c8';c.font='9px "IBM Plex Mono",monospace';
      c.fillText(`${pressure>0?'+':''}${pressure.toFixed(2)}`,x,y+ (pumpNode.has(node.id)?-2:16));
    }
    if(node.id===state.selected) {c.strokeStyle='#f5e3a4';c.lineWidth=2;c.beginPath();c.arc(x,y,18,0,Math.PI*2);c.stroke();}
    if(node.health>0&&node.health<.9) {c.strokeStyle='#d47c65';c.lineWidth=2;c.beginPath();c.arc(x,y,10,-Math.PI/2,-Math.PI/2+node.health*Math.PI*2);c.stroke();}
  }
  for(const flow of state.transfers) {
    const a=state.nodes.find(n=>n.id===flow.from),b=state.nodes.find(n=>n.id===flow.to);
    if(!a||!b)continue;
    const x=(a.x+b.x+1)*CELL/2,y=(a.y+b.y+1)*CELL/2;
    c.fillStyle=flow.reverse?'#c98fb0':'#dcae63';c.beginPath();c.arc(x,y,2+flow.amount,0,Math.PI*2);c.fill();
    // 停泵倒流加方向小箭头
    if(flow.reverse) {
      const ang=Math.atan2((b.y-a.y),(b.x-a.x));
      c.strokeStyle='#c98fb0';c.lineWidth=1.5;
      c.beginPath();c.moveTo(x-4*Math.cos(ang),y-4*Math.sin(ang));c.lineTo(x+4*Math.cos(ang),y+4*Math.sin(ang));c.stroke();
    }
  }
}
