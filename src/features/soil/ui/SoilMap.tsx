import { useEffect,useRef } from 'react';
import { Sprout } from 'lucide-react';
import type { Colony, Point, Tool } from '../../../shared/document';
import { CELL,COLS,ROWS } from '../../../shared/geometry';
import { terrainCanvas } from '../lib/texture';
import { drawNetwork } from '../lib/drawNetwork';

export function SoilMap({state,tool,act}:{state:Colony;tool:Tool;act:(p:Point)=>void}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const base=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    base.current??=terrainCanvas();const c=ref.current?.getContext('2d');
    if(!c)return;
    c.drawImage(base.current,0,0);drawNetwork(c,state,tool);
  },[state,tool]);
  return <section className="soil panel">
    <header className="panel-title"><h2><Sprout size={18}/>地下网络</h2><span>每格 1 cm</span></header>
    <div className="soil-stage"><canvas ref={ref} width={CELL*COLS} height={CELL*ROWS} aria-label="土壤地图，点击相邻格生长菌丝" onClick={e=>{
      const r=e.currentTarget.getBoundingClientRect();
      act({x:Math.floor((e.clientX-r.left)*COLS/r.width),y:Math.floor((e.clientY-r.top)*ROWS/r.height)});
    }}/></div>
    <footer className="legend"><span><i className="leg-food"/>食物</span><span><i className="leg-dry"/>干燥带</span><span><i className="leg-toxic"/>污染带</span><span><i className="leg-rock"/>岩石</span><span><i className="leg-hypha"/>菌丝</span></footer>
  </section>;
}
