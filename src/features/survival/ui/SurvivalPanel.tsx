import { Download, Flag, RotateCcw } from 'lucide-react';
import type { Colony } from '../../../shared/document';
import { reachedFoods } from '../model/goals';
import { exportColony } from '../lib/archive';

export function SurvivalPanel({state,reset}:{state:Colony;reset:()=>void}) {
  return <section className="panel goals"><header className="panel-title"><h2><Flag size={17}/>生存目标</h2><button className="icon" onClick={()=>exportColony(state)} aria-label="下载生存记录"><Download size={16}/></button></header>
  <div className="panel-body"><div className="goal-row"><span>同时连接食物</span><b>{reachedFoods(state)} / 3</b></div><progress value={reachedFoods(state)} max="3"/>
  <div className="goal-row"><span>累计送回接种点</span><b>{state.budget.delivered.toFixed(1)} / 25 g</b></div><progress value={state.budget.delivered} max="25"/>
  <div className="goal-row"><span>保持存活</span><b>{Math.min(state.day,24)} / 24 轮</b></div><progress value={state.day} max="24"/>
  {state.outcome!=='playing'&&<p role="alert" className="result">{state.outcome==='won'?'网络已建立 · 生存挑战完成':'储粮耗尽 · 菌落停止生长'}</p>}
  <button className="secondary" onClick={reset}><RotateCcw size={15}/>重新接种</button></div></section>;
}
