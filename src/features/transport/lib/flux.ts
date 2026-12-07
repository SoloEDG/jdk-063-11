import type { Colony } from '../../../shared/document';
import { at, isNeighbor } from '../../../shared/geometry';
import { connectivity } from '../../growth';

export function moveNutrients(state:Colony):Colony {
  const distances=connectivity(state.nodes);
  const nodes=state.nodes.map(n=>({...n}));
  let extracted=0;
  const foods=state.foods.map(f=>{
    const n=nodes.find(n=>at(n,f)&&n.health>0);
    if(!n||f.remaining<=0)return f;
    const amount=Math.min(f.remaining,1.5);
    n.stock+=amount;extracted+=amount;
    return {...f,remaining:f.remaining-amount};
  });
  const transfers:Colony['transfers']=[];
  const deltas=new Map<number,number>();
  for(const n of nodes) {
    const depth=distances.get(n.id);
    if(!depth||n.stock<=0)continue;
    const exits=nodes.filter(q=>q.health>0&&distances.get(q.id)===depth-1&&isNeighbor(q,n));
    const amount=Math.min(n.stock,n.thick?2.2:1.15);
    for(const q of exits) {
      const share=amount/exits.length;
      deltas.set(n.id,(deltas.get(n.id)??0)-share);deltas.set(q.id,(deltas.get(q.id)??0)+share);
      transfers.push({from:n.id,to:q.id,amount:share});
    }
  }
  for(const n of nodes)n.stock=Math.max(0,n.stock+(deltas.get(n.id)??0));
  const home=nodes.find(n=>n.id===0)!;
  const received=home.stock;home.stock=0;
  return {...state,nodes,foods,transfers,bank:state.bank+received,connected:[...distances.keys()],budget:{...state.budget,extracted:state.budget.extracted+extracted,delivered:state.budget.delivered+received}};
}
