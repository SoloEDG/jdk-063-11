import type { Colony } from '../../../shared/document';
export const initialReserve=14;
export function balance(state:Colony) {
  const inNetwork=state.nodes.reduce((n,x)=>n+x.stock,0);
  const input=initialReserve+state.budget.extracted;
  const accounted=state.bank+inNetwork+state.budget.construction+state.budget.upkeep+state.budget.lost;
  return {inNetwork,input,accounted,error:input-accounted};
}
export function maintenance(state:Colony):Colony {
  const due=state.nodes.filter(n=>n.health>0).reduce((sum,n)=>sum+(n.thick?.022:.014),0);
  const paid=Math.min(state.bank,due);
  const nodes=paid<due?state.nodes.map(n=>({...n,health:Math.max(0,n.health-.09)})):state.nodes;
  return {...state,nodes,bank:state.bank-paid,budget:{...state.budget,upkeep:state.budget.upkeep+paid}};
}
