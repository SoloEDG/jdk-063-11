import type { Colony } from '../../../shared/document';
import { grams } from '../../../shared/format';
import { balance } from '../model/balance';
import { usedWork } from '../model/planning';
import { PUMP_BUDGET } from '../lib/plans';

export function TransportPanel({state}:{state:Colony}) {
  const b=balance(state);
  return <section className="panel"><header className="panel-title"><h2>养分运输</h2><span>压力环路 · 有限通量</span></header>
    <div className="panel-body"><div className="reserve"><span>可用储粮</span><strong data-testid="bank">{grams(state.bank)}</strong></div>
    <dl className="balance"><div><dt>菌网内部</dt><dd>{grams(b.inNetwork)}</dd></div><div><dt>累计真回流</dt><dd>{grams(state.budget.delivered)}</dd></div><div><dt>已用泵功</dt><dd>{usedWork(state.pumps).toFixed(1)} / {PUMP_BUDGET}</dd></div><div><dt>闭合细支</dt><dd>{state.closedEdges.length} 条</dd></div><div><dt>生长与加固</dt><dd>{grams(state.budget.construction)}</dd></div><div><dt>维持消耗</dt><dd>{grams(state.budget.upkeep)}</dd></div><div><dt>遗失存粮</dt><dd>{grams(state.budget.lost)}</dd></div></dl>
    <p className="balance-note">养分核对 <b>{Math.abs(b.error)<1e-6?'守恒':b.error.toFixed(3)+' g 差额'}</b></p></div>
  </section>;
}
