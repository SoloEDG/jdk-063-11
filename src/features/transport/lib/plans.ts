import type { Colony, Food, Hypha, Pump } from '../../../shared/document';
import { at } from '../../../shared/geometry';
import { hydraulicStep, totalWork } from '../model/pump';
/** 整局可用的总泵功预算（功率 × 轮数），方案对比只允许在同一预算内重排 */
export const PUMP_BUDGET = 12;

export type PlanPump = Omit<Pump, 'id'>;
export type Plan = { name: string; pumps: PlanPump[] };

export type FoodYield = { foodId: string; name: string; delivered: number; starvedAt: number | null };
export type PlanReport = {
  name: string;
  work: number;
  delivered: number;
  endingBank: number;
  perFood: FoodYield[];
  closures: { day: number; edge: string; pressure: number }[];
  backflow: number;
  conservationError: number;
  events: { day: number; text: string }[];
};
export type PlanComparison = {
  workEqual: boolean;
  workA: number;
  workB: number;
  a: PlanReport;
  b: PlanReport;
  /** 多拿一处食源是否导致另一处先断供：B 相对 A 增产、减产与更早断供的食源 */
  tradeoff: { gained: string | null; reduced: string | null; starved: string | null } | null;
};

type SimNode = Hypha & { tags: Record<string, number> };

/**
 * 在当前地图（节点、食源、储粮快照）上离线推演一个泵送方案，
 * 不改变真实游戏状态。给每克养分打上食源标签，从而按食源统计真实送回量。
 */
export function simulatePlan(state: Colony, plan: Plan, horizon = 12): PlanReport {
  const nodes: SimNode[] = state.nodes.filter(n => n.health > 0).map(n => ({ ...n, stock: 0, tags: {} }));
  const foods: Food[] = state.foods.map(f => ({ ...f }));
  const delivered: Record<string, number> = {};
  const seenFood = new Set<string>();
  const starvedAt: Record<string, number | null> = {};
  for (const f of foods) { delivered[f.id] = 0; starvedAt[f.id] = null; }
  let bank = state.bank;
  let backflow = 0;
  const closures: PlanReport['closures'] = [];
  const events: PlanReport['events'] = [];

  const sim: Colony = {
    ...state,
    nodes,
    foods,
    pumps: plan.pumps.map((p, i) => ({ ...p, id: i + 1 })),
    closedEdges: [],
    flowLog: [],
    transfers: [],
    pressure: {},
    residual: {},
    pumpWork: 0,
    bank,
    day: state.day,
    connected: nodes.map(n => n.id),
  };

  for (let k = 0; k < horizon; k++) {
    sim.day = state.day + k;
    // 食源抽取：带标签进入附着节点
    for (const f of sim.foods) {
      if (f.remaining <= 0) continue;
      const n = sim.nodes.find(q => at(q, f) && q.health > 0 && sim.connected.includes(q.id)) as SimNode | undefined;
      if (!n) continue;
      const amount = Math.min(f.remaining, 1.5);
      f.remaining -= amount;
      n.tags[f.id] = (n.tags[f.id] ?? 0) + amount;
      n.stock += amount;
      seenFood.add(f.id);
    }

    const before = new Map(sim.nodes.map(n => [n.id, n.stock]));
    const step = hydraulicStep(sim);
    // 按“转移前存量（含当轮新抽取）”比例把每条边流拆到各食源标签；接种点收到的部分才算真实回流
    for (const t of step.transfers) {
      const src = sim.nodes.find(n => n.id === t.from) as SimNode;
      const base = before.get(t.from) ?? 0;
      if (base <= 1e-9) continue;
      const ratio = t.amount / base;
      for (const id of Object.keys(src.tags)) {
        const moved = src.tags[id] * ratio;
        src.tags[id] = Math.max(0, src.tags[id] - moved);
        if (t.to === 0) delivered[id] += moved;
        else {
          const dst = sim.nodes.find(n => n.id === t.to) as SimNode;
          dst.tags[id] = (dst.tags[id] ?? 0) + moved;
        }
      }
      if (t.reverse) backflow += t.amount;
    }
    // 用引擎算出的新存量覆盖（home 已清零为 received），标签另行维护
    for (const n of sim.nodes) {
      const updated = step.nodes.find(q => q.id === n.id);
      if (updated) n.stock = updated.stock;
    }
    sim.foods = step.foods;
    sim.closedEdges = step.closedEdges;
    sim.residual = step.residual;
    sim.connected = [...step.nodes.filter(n => n.health > 0).map(n => n.id)];
    sim.transfers = step.transfers;
    bank += step.received;
    for (const e of step.events) {
      events.push({ day: sim.day, text: e.text });
      if (e.kind === 'closure' && e.closedEdge) closures.push({ day: sim.day, edge: e.closedEdge, pressure: e.pressure });
    }
    // 断供判定：食源已空且该食源标签的在网养分见底（接种点已收部分不受影响）
    for (const f of sim.foods) {
      if (starvedAt[f.id] !== null || !seenFood.has(f.id)) continue;
      const inPipe = sim.nodes.reduce((s, n) => s + ((n as SimNode).tags[f.id] ?? 0), 0);
      if (f.remaining <= 1e-9 && inPipe <= 1e-9 && delivered[f.id] > 0) starvedAt[f.id] = sim.day;
    }
  }

  const perFood: FoodYield[] = state.foods.map(f => ({
    foodId: f.id, name: f.name, delivered: delivered[f.id] ?? 0, starvedAt: starvedAt[f.id],
  }));
  const work = totalWork(plan.pumps.map((p, i) => ({ ...p, id: i + 1 })));
  // 离线守恒核对：初始储粮 + 累计抽取 = 接种点实收 + 网内存量 + 食源剩余
  const totalInit = state.bank + state.foods.reduce((s, f) => s + f.remaining, 0);
  const totalLeft = bank + sim.nodes.reduce((s, n) => s + n.stock, 0) + sim.foods.reduce((s, f) => s + f.remaining, 0);
  const conservationError = totalInit - totalLeft;
  return {
    name: plan.name,
    work,
    delivered: perFood.reduce((s, f) => s + f.delivered, 0),
    endingBank: bank,
    perFood,
    closures,
    backflow,
    conservationError,
    events: events.slice(0, 24),
  };
}

/** 生成顺序相反、总泵功相同的对照方案：泵序列反转并逐台换向，时段窗口保持不变 */
export function reversedPlan(plan: Plan): Plan {
  const pumps = [...plan.pumps].reverse().map(p => ({ ...p, dir: (p.dir === 'home' ? 'outward' : 'home') as PlanPump['dir'] }));
  return { name: plan.name + '（反向）', pumps };
}

/**
 * 对比两套方案：校验总泵功一致，比较各食源真实回流与断供先后，
 * 指出 B 多拿一处食源的养分是否以另一处先断供为代价。
 */
export function comparePlans(state: Colony, planA: Plan, planB: Plan, horizon = 12): PlanComparison {
  const a = simulatePlan(state, planA, horizon);
  const b = simulatePlan(state, planB, horizon);
  let tradeoff: PlanComparison['tradeoff'] = null;
  const gained = b.perFood.find(f => f.delivered > a.perFood.find(x => x.foodId === f.foodId)!.delivered + 0.05);
  const reduced = b.perFood.find(f => f.delivered < a.perFood.find(x => x.foodId === f.foodId)!.delivered - 0.05);
  const starved = b.perFood.find(f => {
    const fa = a.perFood.find(x => x.foodId === f.foodId)!;
    return f.starvedAt !== null && (fa.starvedAt === null || f.starvedAt < fa.starvedAt);
  });
  if (gained || reduced || starved) {
    tradeoff = { gained: gained?.name ?? null, reduced: reduced?.name ?? null, starved: starved?.name ?? null };
  }
  return { workEqual: Math.abs(a.work - b.work) < 1e-9, workA: a.work, workB: b.work, a, b, tradeoff };
}
