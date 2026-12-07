import type { Colony } from '../../../shared/document';
import { at } from '../../../shared/geometry';

export function reachedFoods(state:Colony) {
  return state.foods.filter(f=>state.nodes.some(n=>at(n,f)&&state.connected.includes(n.id)&&n.health>0)).length;
}
export function evaluate(state:Colony):Colony['outcome'] {
  if(state.bank<.01&&state.nodes.every(n=>n.stock<.001)&&!state.foods.some(f=>f.remaining>0&&state.nodes.some(n=>at(n,f)&&n.health>0)))return 'lost';
  return state.day>=24&&state.budget.delivered>=25&&reachedFoods(state)===3?'won':'playing';
}
