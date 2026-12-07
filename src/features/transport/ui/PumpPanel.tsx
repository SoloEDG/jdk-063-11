import { useMemo, useState } from 'react';
import { ArrowDownToDot, ArrowUpFromDot, Gauge, History, Scale, Trash2 } from 'lucide-react';
import type { Colony, Pump } from '../../../shared/document';
import { coordinate } from '../../../shared/geometry';
import { PUMP_BUDGET, comparePlans, reversedPlan, type Plan, type PlanPump } from '../lib/plans';
import { addPump, removePump, remainingWork, updatePump, usedWork } from '../model/planning';

const powerOf = (p: PlanPump) => p.power * (p.end - p.start + 1);

export function PumpPanel({ state, patch }: { state: Colony; patch: (next: Colony, notice?: string) => void }) {
  const [node, setNode] = useState(state.selected || 1);
  const [dir, setDir] = useState<Pump['dir']>('home');
  const [power, setPower] = useState(0.6);
  const [start, setStart] = useState(state.day);
  const [end, setEnd] = useState(state.day + 3);
  const [horizon, setHorizon] = useState(12);
  const [compareAt, setCompareAt] = useState<number | null>(null);

  const liveOptions = state.nodes.filter(n => n.id !== 0 && n.health > 0 && state.connected.includes(n.id));
  const planA: Plan = useMemo(() => ({ name: '当前方案', pumps: state.pumps.map(({ node, dir, power, start, end }) => ({ node, dir, power, start, end })) }), [state.pumps]);
  const planB = useMemo(() => reversedPlan(planA), [planA]);
  const comparison = useMemo(() => (state.pumps.length ? comparePlans(state, planA, planB, horizon) : null), [state, planA, planB, horizon]);

  const submit = () => {
    const r = addPump(state, Number(node), dir, Number(power), Number(start), Number(end));
    if (r.state !== state) patch(r.state, r.notice);
    else patch(state, r.notice);
  };

  return <section className="panel pumps" data-testid="pump-panel">
    <header className="panel-title"><h2><Gauge size={17}/>主动泵送</h2><span>泵功 {usedWork(state.pumps).toFixed(1)} / {PUMP_BUDGET}</span></header>
    <div className="panel-body">
      <div className="pump-form">
        <label>活节<select value={node} onChange={e => setNode(Number(e.target.value))}>
          {liveOptions.map(n => <option key={n.id} value={n.id}>{coordinate(n)}{n.thick ? ' · 加固' : ' · 细支'}</option>)}
        </select></label>
        <label>方向<select value={dir} onChange={e => setDir(e.target.value as Pump['dir'])}>
          <option value="home">压向接种点</option>
          <option value="outward">压向支路</option>
        </select></label>
        <label>功率<input type="number" min={0.1} max={1.5} step={0.1} value={power} onChange={e => setPower(Number(e.target.value))}/></label>
        <label>起轮<input type="number" min={0} max={40} value={start} onChange={e => setStart(Number(e.target.value))}/></label>
        <label>止轮<input type="number" min={0} max={40} value={end} onChange={e => setEnd(Number(e.target.value))}/></label>
        <button className="pump-add" onClick={submit} disabled={!liveOptions.length || remainingWork(state) <= 0}>加装泵</button>
      </div>

      <ul className="pump-list">
        {state.pumps.map(p => {
          const n = state.nodes.find(q => q.id === p.node);
          return <li key={p.id} className={state.day >= p.start && state.day <= p.end ? 'running' : ''}>
            <div className="pump-head">{p.dir === 'home' ? <ArrowDownToDot size={14}/> : <ArrowUpFromDot size={14}/>}
              <b>节点 {p.node}{n ? ` · ${coordinate(n)}` : ''}</b>
              <span>{p.start}–{p.end} 轮 · {p.power.toFixed(1)} 功率 · {powerOf(p).toFixed(1)} 泵功</span>
              <button className="icon" aria-label="删除泵" onClick={() => patch(removePump(state, p.id))}><Trash2 size={14}/></button>
            </div>
            <div className="pump-edit">
              <label>功率<input type="range" min={0.1} max={1.5} step={0.1} value={p.power} onChange={e => {
                const r = updatePump(state, p.id, { power: Number(e.target.value) });
                patch(r.state, r.notice);
              }}/></label>
              <label>起<input type="number" min={0} max={40} value={p.start} onChange={e => {
                const r = updatePump(state, p.id, { start: Number(e.target.value) });
                patch(r.state, r.notice);
              }}/></label>
              <label>止<input type="number" min={0} max={40} value={p.end} onChange={e => {
                const r = updatePump(state, p.id, { end: Number(e.target.value) });
                patch(r.state, r.notice);
              }}/></label>
            </div>
          </li>;
        })}
        {!state.pumps.length && <li className="pump-empty">尚未安装主动泵，养分只靠自然回流。</li>}
      </ul>

      {comparison && <div className="plan-compare" data-testid="plan-compare">
        <div className="compare-title"><Scale size={15}/><b>等泵功两轮对比</b>
          <span className={comparison.workEqual ? 'ok' : 'bad'}>{comparison.workEqual ? `总泵功一致 ${comparison.workA.toFixed(1)}` : `泵功不等 ${comparison.workA.toFixed(1)} / ${comparison.workB.toFixed(1)}`}</span>
          <label className="horizon">推演 <input type="number" min={4} max={24} value={horizon} onChange={e => setHorizon(Number(e.target.value))}/> 轮</label>
        </div>
        {[comparison.a, comparison.b].map((r, i) => <div className="report" key={i}>
          <header>{r.name}<span>实收 {r.delivered.toFixed(2)} g · 倒流 {r.backflow.toFixed(2)} g · 闭合 {r.closures.length} 次</span></header>
          <table><thead><tr><th>食源</th><th>真实回流</th><th>断供轮</th></tr></thead><tbody>
            {r.perFood.map(f => <tr key={f.foodId}><td>{f.name}</td><td>{f.delivered.toFixed(2)} g</td><td>{f.starvedAt === null ? '—' : `第 ${f.starvedAt} 轮`}</td></tr>)}
          </tbody></table>
        </div>)}
        {comparison.tradeoff && <p className="tradeoff" role="status">
          {comparison.tradeoff.gained ? `反向轮多取得「${comparison.tradeoff.gained}」的养分` : '反向轮未多取食源'}
          {comparison.tradeoff.reduced ? `，代价是「${comparison.tradeoff.reduced}」回流减少` : ''}
          {comparison.tradeoff.starved ? `，且「${comparison.tradeoff.starved}」会先断供。` : '，没有食源因此提前断供。'}
        </p>}
        {!comparison.tradeoff && <p className="tradeoff ok">两轮流路不同，但没有出现“多拿一处、另一处先断供”的挤占。</p>}
      </div>}

      <div className="flow-log" data-testid="flow-log">
        <div className="compare-title"><History size={15}/><b>流量突变审计</b><span>点击条目回看压力与首闭细支</span></div>
        {state.flowLog.filter(e => e.kind !== 'pump').slice(0, 8).map((e, i) => <button key={i} className="log-row" onClick={() => setCompareAt(compareAt === i ? null : i)} aria-expanded={compareAt === i}>
          <time>第 {e.day} 轮</time><span>{e.text}</span>
          {compareAt === i && <small>峰值压力 {e.pressure.toFixed(2)} · 节点水头 {e.head.toFixed(2)} · 边流 {e.flow.toFixed(2)} g · 首次闭合细支 {e.closedEdge ?? '无'}{e.closedAt !== null ? `（第 ${e.closedAt} 轮）` : ''}</small>}
        </button>)}
        {!state.flowLog.some(e => e.kind !== 'pump') && <p className="pump-empty">尚无突变记录；开启泵送后压力变化与细支闭合会留在这里。</p>}
      </div>
    </div>
  </section>;
}
