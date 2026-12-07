import { Droplets, ShieldAlert } from 'lucide-react';
import type { Colony } from '../../../shared/document';
import { nextEvent } from '../model/climate';

export function HazardPanel({state}:{state:Colony}) {
  const next=nextEvent(state.day);
  return <section className="panel"><header className="panel-title"><h2>环境障碍</h2><span>周期预报</span></header><div className="panel-body">
    <div className={'environment '+(state.climate.drought?'warning':'')}><Droplets size={18}/><span>干燥带</span><strong>{state.climate.drought?'失水中':'短暂回湿'}</strong></div>
    <div className={'environment '+(state.climate.pollution?'warning':'')}><ShieldAlert size={18}/><span>污染带</span><strong>{state.climate.pollution?'渗入中':'尚未活化'}</strong></div>
    <p className="forecast">{next.in} 轮后 · {next.text}</p>
    <small>加固可以延缓损伤。断开的菌丝留在地图上，可加固修复；不连通的存粮无法回流。</small>
  </div></section>;
}
