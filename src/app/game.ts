import type { Colony, Point, Tool } from '../shared/document';
import { origin } from '../shared/geometry';
import { seedFoods } from '../features/soil';
import { connectivity, editColony } from '../features/growth';
import { initialReserve, maintenance, moveNutrients } from '../features/transport';
import { climateAt, expose } from '../features/hazards';
import { evaluate } from '../features/survival';

export function initialColony():Colony {
  return {nodes:[{...origin,id:0,health:1,thick:true,stock:0}],selected:0,foods:seedFoods.map(f=>({...f})),day:0,bank:initialReserve,climate:climateAt(0),nextId:1,budget:{extracted:0,construction:0,upkeep:0,lost:0,delivered:0},entries:[{day:0,text:'接种完成，先连接右侧的腐叶袋。',kind:'growth'}],connected:[0],transfers:[],outcome:'playing'};
}
export function act(state:Colony,at:Point,tool:Tool) {
  const result=editColony(state,at,tool);
  if(result.state===state)return result;
  const next={...result.state,connected:[...connectivity(result.state.nodes).keys()]};
  if(tool!=='grow'||next.nodes.length!==state.nodes.length)next.entries=[{day:state.day,text:result.notice,kind:'action'},...state.entries];
  return {state:next,notice:result.notice};
}
export function turn(state:Colony):Colony {
  if(state.outcome!=='playing')return state;
  let next=expose({...state,day:state.day+1});
  const deaths=next.nodes.filter(n=>n.health<=0).length-state.nodes.filter(n=>n.health<=0).length;
  next=maintenance(moveNutrients(next));
  next.connected=[...connectivity(next.nodes).keys()];
  const received=next.budget.delivered-state.budget.delivered;
  next.entries=[{day:next.day,text:deaths>0?`${deaths} 段菌丝断开。`:received>.01?`${received.toFixed(2)} g 养分送回接种点。`:'菌网推进一轮，内部存粮继续输送。',kind:deaths?'hazard':'flow'},...state.entries];
  next.outcome=evaluate(next);
  return next;
}
