import type { Colony, FlowEvent, Food, Hypha, Pump } from '../../../shared/document';
import { at, isNeighbor } from '../../../shared/geometry';
import { connectivity } from '../../growth';

/** 细支 / 加固支能够承受的局部压力阈值，超过即闭合 */
export const closureThreshold = (a: Hypha, b: Hypha) => (a.thick && b.thick ? 1.7 : 0.9);

/** 压力每远离泵一跳的保留比例，使局部压力只重塑附近环路，而不是整网同压 */
const PRESSURE_SPREAD = 0.72;

export type Edge = { a: number; b: number; thin: boolean; closed: boolean; closureAt: number | null };

/** 无向边按两端节点编号定名，保证日志里可追溯到具体细支 */
export const edgeName = (u: number, v: number) => (u < v ? `${u}-${v}` : `${v}-${u}`);

export function buildEdges(nodes: Hypha[], closedKeys: Set<string>): Edge[] {
  const living = nodes.filter(n => n.health > 0);
  const edges: Edge[] = [];
  for (const a of living) for (const b of living) {
    if (a.id >= b.id || !isNeighbor(a, b)) continue;
    const key = edgeName(a.id, b.id);
    edges.push({ a: a.id, b: b.id, thin: !(a.thick && b.thick), closed: closedKeys.has(key), closureAt: null });
  }
  return edges;
}

/** 在当前闭合状态下仍与接种点连通的节点，闭合边把支路从环路里切出去 */
export function reachableWith(nodes: Hypha[], edges: Edge[]) {
  const open = new Map<number, number[]>();
  for (const e of edges) if (!e.closed) {
    open.set(e.a, [...(open.get(e.a) ?? []), e.b]);
    open.set(e.b, [...(open.get(e.b) ?? []), e.a]);
  }
  const queue = [0];
  const seen = new Set<number>([0]);
  for (let i = 0; i < queue.length; i++) for (const v of open.get(queue[i]) ?? []) if (!seen.has(v)) { seen.add(v); queue.push(v); }
  return { seen, depth: connectivity(nodes.filter(n => seen.has(n.id))) };
}

/** 当前轮处于泵送时段内、且所在节点仍连通存活的泵 */
export function activePumps(state: Colony): Pump[] {
  return state.pumps.filter(p => state.day >= p.start && state.day <= p.end
    && state.nodes.some(n => n.id === p.node && n.health > 0 && state.connected.includes(n.id)));
}

/**
 * 局部压力沿 BFS 深度传播并叠加到整个环路：
 * home 方向抬高支路压力、接种点为 0；outward 相反。
 * 泵附近压力最高，每远离一跳按 PRESSURE_SPREAD 衰减；多台泵的压力场线性叠加。
 */
export function pressureHeads(nodes: Hypha[], edges: Edge[], pumps: Pump[]) {
  const { depth, seen } = reachableWith(nodes, edges);
  const head = new Map<number, number>();
  for (const id of seen) head.set(id, 0);
  for (const p of pumps) {
    const pd = depth.get(p.node);
    if (pd === undefined) continue;
    const sign = p.dir === 'home' ? 1 : -1;
    for (const id of seen) {
      const d = depth.get(id);
      if (d === undefined) continue;
      const factor = d >= pd ? Math.pow(PRESSURE_SPREAD, d - pd) : d / pd;
      head.set(id, (head.get(id) ?? 0) + sign * p.power * factor);
    }
  }
  return { head, depth, seen };
}

export type HydraulicStep = {
  nodes: Hypha[]; foods: Food[]; edges: Edge[];
  transfers: Colony['transfers']; events: FlowEvent[];
  received: number; extracted: number; closedEdges: string[];
  pressure: Map<number, number>; residual: Record<number, number>; work: number;
};

const RESIDUAL_DECAY = 0.55;

/**
 * 单轮水力推进：
 * 1. 食源按上限抽取；2. 迭代求解压力场，高压细支闭合后重建环路；
 * 3. 压力驱动整条环路的流量分配；4. 停泵后残余压力衰减，余水沿落差倒流；
 * 5. 只统计真正进入接种点的量，并记录可回看的流量突变。
 */
export function hydraulicStep(state: Colony): HydraulicStep {
  const pumps = activePumps(state);
  // 压力解除（本轮无活跃泵）时管壁回弹，上一轮闭合的细支重新开放
  const initialClosed = pumps.length ? new Set(state.closedEdges) : new Set<string>();
  const edges = buildEdges(state.nodes, initialClosed);
  const events: FlowEvent[] = [];
  const nodes = state.nodes.map(n => ({ ...n }));

  let extracted = 0;
  const foods = state.foods.map(f => {
    const n = nodes.find(q => at(q, f) && q.health > 0);
    if (!n || f.remaining <= 0) return f;
    const amount = Math.min(f.remaining, 1.5);
    n.stock += amount; extracted += amount;
    return { ...f, remaining: f.remaining - amount };
  });

  // 泵送中：迭代求解压力场，局部压力超阈值的细支闭合后重建环路
  // 停泵后：残余压力按系数衰减，仍作用于流量并驱动倒流，两轮后趋近于零
  let head = new Map<number, number>();
  let depth = new Map<number, number>();
  if (pumps.length) {
    for (let iter = 0; iter < 6; iter++) {
      const solved = pressureHeads(nodes, edges, pumps);
      head = solved.head; depth = solved.depth;
      let changed = false;
      for (const e of edges) {
        if (e.closed) continue;
        const ha = head.get(e.a), hb = head.get(e.b);
        if (ha === undefined || hb === undefined) continue;
        const pressure = Math.max(Math.abs(ha), Math.abs(hb));
        if (e.thin && pressure >= closureThreshold(nodes.find(n => n.id === e.a)!, nodes.find(n => n.id === e.b)!)) {
          e.closed = true; e.closureAt = state.day; changed = true;
          events.push({
            day: state.day, kind: 'closure',
            text: `细支 ${edgeName(e.a, e.b)} 在局部压力 ${pressure.toFixed(2)} 下首次闭合，该支路回流被切断。`,
            nodeFrom: e.a, nodeTo: e.b, pressure, head: Math.max(ha, hb), flow: 0,
            closedEdge: edgeName(e.a, e.b), closedAt: state.day,
          });
        }
      }
      if (!changed) break;
    }
  } else {
    const solved = reachableWith(nodes, edges);
    depth = solved.depth;
    for (const id of solved.seen) head.set(id, (state.residual[id] ?? 0) * RESIDUAL_DECAY);
  }
  const residual: Record<number, number> = {};
  for (const [id, h] of head) residual[id] = h;
  const firstClosure = events.find(e => e.kind === 'closure') ?? null;

  const transfers: Colony['transfers'] = [];
  const deltas = new Map<number, number>();
  const push = (from: number, to: number, amount: number, reverse: boolean) => {
    if (amount <= 1e-9) return;
    deltas.set(from, (deltas.get(from) ?? 0) - amount);
    deltas.set(to, (deltas.get(to) ?? 0) + amount);
    transfers.push({ from, to, amount, reverse });
  };

  // 先统一算出每个节点的倒流预留（停泵轮、仍有残余压力时），避免与顺流重复动用同一存量
  const reverseOut = new Map<number, number>();
  const backflow: Colony['transfers'] = [];
  if (!pumps.length) {
    for (const n of nodes) {
      const d = depth.get(n.id);
      if (d === undefined || d === 0 || n.stock <= 1e-9) continue;
      const hn = head.get(n.id) ?? 0;
      const ups = edges.filter(e => !e.closed && (e.a === n.id || e.b === n.id))
        .map(e => (e.a === n.id ? e.b : e.a))
        .filter(v => depth.get(v) === d + 1 && (head.get(v) ?? 0) > hn - 0.05);
      if (!ups.length) continue;
      const amount = Math.min(n.stock * 0.35, (n.thick ? 2.2 : 1.15) * 0.6);
      reverseOut.set(n.id, amount);
      for (const v of ups) {
        const part = amount / ups.length;
        push(n.id, v, part, true);
        backflow.push({ from: n.id, to: v, amount: part, reverse: true });
      }
    }
    if (backflow.length) events.push({
      day: state.day, kind: 'backflow',
      text: `泵已停，${backflow.reduce((s, t) => s + t.amount, 0).toFixed(2)} g 余水沿压力落差倒流。`,
      nodeFrom: backflow[0].from, nodeTo: backflow[0].to, pressure: 0, head: 0,
      flow: backflow.reduce((s, t) => s + t.amount, 0), closedEdge: null, closedAt: null,
    });
  }

  // 压力驱动顺流：每个节点按开边上下游水头差分配“扣除倒流预留后”的存量，压力改变整条环路的分配
  for (const n of nodes) {
    const d = depth.get(n.id);
    if (d === undefined) continue;
    const available = n.stock - (reverseOut.get(n.id) ?? 0);
    if (available <= 1e-9) continue;
    const downs = edges.filter(e => !e.closed && (e.a === n.id || e.b === n.id))
      .map(e => (e.a === n.id ? e.b : e.a))
      .filter(v => depth.get(v) === d - 1);
    if (!downs.length) continue;
    const weighted = downs.map(v => {
      const hn = head.get(n.id) ?? 0, hv = head.get(v) ?? 0;
      const base = n.thick ? 2.2 : 1.15;
      return { v, cap: base * (1 + Math.max(0, hn - hv)) };
    });
    const totalCap = weighted.reduce((s, w) => s + w.cap, 0);
    const amount = Math.min(available, totalCap);
    for (const w of weighted) push(n.id, w.v, amount * w.cap / totalCap, false);
  }

  for (const n of nodes) n.stock = Math.max(0, n.stock + (deltas.get(n.id) ?? 0));
  const home = nodes.find(n => n.id === 0)!;
  const received = home.stock; home.stock = 0;

  // 流量突变审计：与上一轮总边流相比变化显著时，留存对应压力与首次闭合细支
  const prevFlow = state.transfers.reduce((s, t) => s + t.amount, 0);
  const totalFlow = transfers.reduce((s, t) => s + t.amount, 0);
  if (state.day > 0 && Math.abs(totalFlow - prevFlow) >= 0.8) {
    const peak = Math.max(0, ...[...head.values()].map(Math.abs));
    events.unshift({
      day: state.day, kind: 'shift',
      text: `流量突变：边流 ${prevFlow.toFixed(2)} → ${totalFlow.toFixed(2)} g，峰值压力 ${peak.toFixed(2)}${firstClosure ? `，首次闭合细支 ${firstClosure.closedEdge}` : '，无细支闭合'}。`,
      nodeFrom: 0, nodeTo: 0, pressure: peak, head: peak, flow: totalFlow,
      closedEdge: firstClosure?.closedEdge ?? null, closedAt: firstClosure?.closedAt ?? null,
    });
  }

  for (const p of pumps) events.push({
    day: state.day, kind: 'pump',
    text: `${p.dir === 'home' ? '压向接种点' : '压向支路'}泵送（节点 ${p.node}，功率 ${p.power.toFixed(2)}，时段 ${p.start}–${p.end} 轮）。`,
    nodeFrom: p.node, nodeTo: p.dir === 'home' ? 0 : p.node,
    pressure: p.power, head: head.get(p.node) ?? 0, flow: received,
    closedEdge: firstClosure?.closedEdge ?? null, closedAt: firstClosure?.closedAt ?? null,
  });

  return {
    nodes, foods, edges, transfers, events, received, extracted,
    closedEdges: edges.filter(e => e.closed).map(e => edgeName(e.a, e.b)),
    pressure: head, residual, work: pumps.reduce((s, p) => s + p.power, 0),
  };
}

/** 整套方案的总泵功 = Σ 功率 × 持续轮数，对比两轮时据此保证能耗相同 */
export function totalWork(pumps: Pump[]) {
  return pumps.reduce((s, p) => s + p.power * Math.max(0, p.end - p.start + 1), 0);
}
