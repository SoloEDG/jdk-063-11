import type { Colony } from '../../../shared/document';
import { connectivity } from '../../growth';
import { hydraulicStep } from '../model/pump';

/**
 * 每轮养分运输：食源抽取 → 压力环路流量（含细支闭合）→ 停泵倒流 → 接种点实收。
 * 生存目标只认可真正送回接种点的 received，管路余水与倒流不计入 delivered。
 */
export function moveNutrients(state: Colony): Colony {
  const step = hydraulicStep(state);
  const distances = connectivity(step.nodes);
  return {
    ...state,
    nodes: step.nodes,
    foods: step.foods,
    transfers: step.transfers,
    closedEdges: step.closedEdges,
    pressure: Object.fromEntries(step.pressure),
    residual: step.residual,
    pumpWork: state.pumpWork + step.work,
    flowLog: [...step.events, ...state.flowLog].slice(0, 60),
    connected: [...distances.keys()],
    bank: state.bank + step.received,
    budget: {
      ...state.budget,
      extracted: state.budget.extracted + step.extracted,
      delivered: state.budget.delivered + step.received,
    },
  };
}
