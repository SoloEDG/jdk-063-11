import type { Colony } from '../../../shared/document';
import { soilMoisture, toxic } from '../../soil';
import { climateAt } from '../model/climate';

export function expose(state:Colony):Colony {
  const climate=climateAt(state.day);
  let lost=0;
  const nodes=state.nodes.map(n=>{
    if(n.id===0||n.health<=0)return n;
    const harm=(soilMoisture(n,climate.drought)<.2?(n.thick?.02:.27):-.025)
      +(climate.pollution&&toxic(n)?(n.thick?.07:.38):0);
    const health=Math.max(0,Math.min(1,n.health-harm));
    if(health<=0){lost+=n.stock;return {...n,health:0,stock:0};}
    return {...n,health};
  });
  return {...state,climate,nodes,budget:{...state.budget,lost:state.budget.lost+lost}};
}
