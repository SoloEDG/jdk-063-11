import type { Colony, Pump } from '../../../shared/document';
import { coordinate } from '../../../shared/geometry';
import { PUMP_BUDGET } from '../lib/plans';
import { totalWork } from './pump';

/** 已用泵功（功率 × 时段长度），超出预算的方案不允许保存 */
export function usedWork(pumps: Pump[]) {
  return totalWork(pumps);
}

export function remainingWork(state: Colony) {
  return PUMP_BUDGET - usedWork(state.pumps);
}

export function addPump(state: Colony, node: number, dir: Pump['dir'], power: number, start: number, end: number): { state: Colony; notice: string } {
  const target = state.nodes.find(n => n.id === node);
  if (!target || target.health <= 0) return { state, notice: '该节点已断开，无法安装主动泵。' };
  if (!state.connected.includes(node)) return { state, notice: '孤立支路装泵也无法接入环路。' };
  if (node === 0) return { state, notice: '接种点本身不需要泵送。' };
  if (end < start) return { state, notice: '泵送结束轮次不能早于开始轮次。' };
  const draft: Pump = { id: state.nextPumpId, node, dir, power: Math.max(0.1, power), start, end };
  if (usedWork([...state.pumps, draft]) > PUMP_BUDGET + 1e-9) {
    return { state, notice: `泵功预算只有 ${PUMP_BUDGET}，请缩短时段或降低功率。` };
  }
  return {
    state: { ...state, pumps: [...state.pumps, draft], nextPumpId: state.nextPumpId + 1 },
    notice: `已在 ${coordinate(target)} 加装${dir === 'home' ? '压向接种点' : '压向支路'}的泵（${start}–${end} 轮）。`,
  };
}

export function updatePump(state: Colony, id: number, patch: Partial<Omit<Pump, 'id'>>): { state: Colony; notice: string } {
  const idx = state.pumps.findIndex(p => p.id === id);
  if (idx < 0) return { state, notice: '泵已不存在。' };
  const next = { ...state.pumps[idx], ...patch } as Pump;
  const others = state.pumps.filter(p => p.id !== id);
  if (next.end < next.start) return { state, notice: '泵送结束轮次不能早于开始轮次。' };
  if (usedWork([...others, next]) > PUMP_BUDGET + 1e-9) {
    return { state, notice: `调整后超出 ${PUMP_BUDGET} 的泵功预算。` };
  }
  const pumps = [...others];
  pumps.splice(idx, 0, next);
  return { state: { ...state, pumps }, notice: '泵送计划已更新。' };
}

export function removePump(state: Colony, id: number): Colony {
  return { ...state, pumps: state.pumps.filter(p => p.id !== id) };
}
