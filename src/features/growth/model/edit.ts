import type { Colony, Point, Tool } from '../../../shared/document';
import { at, inside, isNeighbor, coordinate } from '../../../shared/geometry';
import { rock } from '../../soil';

export const growthCost=.8, reinforcementCost=1.2;
export function editColony(state:Colony,p:Point,tool:Tool):{state:Colony;notice:string} {
  if(state.outcome!=='playing')return {state,notice:'这一轮已结束，重新开始可试另一条路线。'};
  if(!inside(p)||rock(p))return {state,notice:'岩石无法穿过，请绕行。'};
  const existing=state.nodes.find(n=>at(n,p));
  if(existing) {
    if(tool==='prune') {
      if(existing.id===0)return {state,notice:'接种点需要保留。'};
      return {state:{...state,selected:0,nodes:state.nodes.filter(n=>n.id!==existing.id),pumps:state.pumps.filter(p=>p.node!==existing.id),closedEdges:state.closedEdges.filter(k=>!k.split('-').includes(String(existing.id))),budget:{...state.budget,lost:state.budget.lost+existing.stock}},notice:`已放弃 ${coordinate(existing)}，内部存粮未回收。`};
    }
    if(tool==='reinforce') {
      if(existing.thick&&existing.health>=1)return {state,notice:'这段菌丝已经加固。'};
      if(state.bank<reinforcementCost)return {state,notice:'储粮不足，加固需要 1.2 g。'};
      return {state:{...state,selected:existing.id,bank:state.bank-reinforcementCost,budget:{...state.budget,construction:state.budget.construction+reinforcementCost},nodes:state.nodes.map(n=>n.id===existing.id?{...n,health:1,thick:true}:n)},notice:`已加固 ${coordinate(existing)}，耐旱与输送能力提高。`};
    }
    return {state:{...state,selected:existing.id},notice:`已选中 ${coordinate(existing)}，点击相邻空格延伸。`};
  }
  if(tool!=='grow')return {state,notice:'请点击已有菌丝。'};
  const current=state.nodes.find(n=>n.id===state.selected);
  if(!current||current.health<=0||!state.connected.includes(current.id))return {state,notice:'需要从连通且存活的菌丝继续生长。'};
  if(!isNeighbor(current,p))return {state,notice:'每次只能向上下左右相邻格延伸。'};
  if(state.bank<growthCost)return {state,notice:'储粮不足，先让已连接食物通过网络回流。'};
  const id=state.nextId;
  return {state:{...state,selected:id,nextId:id+1,bank:state.bank-growthCost,budget:{...state.budget,construction:state.budget.construction+growthCost},nodes:[...state.nodes,{...p,id,health:1,thick:false,stock:0}]},notice:`生长到 ${coordinate(p)} · 消耗 0.8 g`};
}
