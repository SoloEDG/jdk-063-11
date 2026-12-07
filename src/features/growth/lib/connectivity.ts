import type { Hypha } from '../../../shared/document';
import { isNeighbor } from '../../../shared/geometry';

export function connectivity(nodes:Hypha[]) {
  const living=nodes.filter(n=>n.health>0);
  const distances=new Map<number,number>([[0,0]]);
  const queue=living.filter(n=>n.id===0);
  for(let i=0;i<queue.length;i++)for(const n of living) {
    if(!distances.has(n.id)&&isNeighbor(n,queue[i])) {distances.set(n.id,distances.get(queue[i].id)!+1);queue.push(n);}
  }
  return distances;
}
