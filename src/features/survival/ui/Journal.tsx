import type { Colony } from '../../../shared/document';
export function Journal({state}:{state:Colony}) {
  return <section className="panel journal"><header className="panel-title"><h2>生长记录</h2><span>最近 12 条</span></header><ol>{state.entries.slice(0,12).map((e,i)=><li key={state.entries.length-i}><time>第 {e.day} 轮</time><span>{e.text}</span></li>)}</ol></section>;
}
