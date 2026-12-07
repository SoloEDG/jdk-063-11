export type Point = { x: number; y: number };
export type Hypha = Point & { id: number; health: number; thick: boolean; stock: number };
export type Food = Point & { id: string; name: string; initial: number; remaining: number };
export type Climate = { drought: boolean; pollution: boolean };
export type Budget = { extracted: number; construction: number; upkeep: number; lost: number; delivered: number };
export type Entry = { day: number; text: string; kind: 'growth' | 'flow' | 'hazard' | 'action' };
/** 玩家在活节上配置的主动泵：方向 home=压向接种点 / outward=压向支路 */
export type Pump = { id: number; node: number; dir: 'home' | 'outward'; power: number; start: number; end: number };
/** 一次可回看的流量突变：始终携带压力与首次闭合细支，便于审计 */
export type FlowEvent = {
  day: number; kind: 'pump' | 'closure' | 'backflow' | 'shift';
  text: string; nodeFrom: number; nodeTo: number; pressure: number;
  head: number; flow: number; closedEdge: string | null; closedAt: number | null;
};
export type Colony = {
  nodes: Hypha[]; selected: number; foods: Food[]; day: number; bank: number; climate: Climate;
  nextId: number; nextPumpId: number; pumpBudget: number; pumpWork: number;
  budget: Budget; entries: Entry[]; connected: number[];
  transfers: { from: number; to: number; amount: number; reverse?: boolean }[];
  pumps: Pump[]; closedEdges: string[]; flowLog: FlowEvent[];
  pressure: Record<number, number>;
  /** 停泵后逐步衰减的残余压力，驱动余水倒流；两轮无泵后归零 */
  residual: Record<number, number>;
  outcome: 'playing' | 'won' | 'lost';
};
export type Tool = 'grow' | 'reinforce' | 'prune';
