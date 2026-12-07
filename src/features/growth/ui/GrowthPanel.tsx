import { GitBranch, Layers, Scissors } from 'lucide-react';
import type { Colony, Tool } from '../../../shared/document';
import { coordinate } from '../../../shared/geometry';

export function GrowthPanel({state,tool,setTool,notice}:{state:Colony;tool:Tool;setTool:(t:Tool)=>void;notice:string}) {
  const selected=state.nodes.find(n=>n.id===state.selected)!;
  return <section className="panel controls"><header className="panel-title"><h2>菌丝生长</h2><span>{state.nodes.filter(n=>n.health>0).length} 段存活</span></header>
    <div className="panel-body"><div className="tools">
      {([['grow','生长',GitBranch],['reinforce','加固',Layers],['prune','放弃',Scissors]] as const).map(([key,label,Icon])=><button key={key} onClick={()=>setTool(key)} aria-pressed={tool===key}><Icon size={16}/>{label}</button>)}
    </div><div className="selected"><span>当前支点</span><strong>{coordinate(selected)}</strong><span>{selected.health<=0?'已断开':state.connected.includes(selected.id)?'接种点连通':'孤立支路'}</span></div>
    <div className="costs"><span>延伸一格 <b>0.8 g</b></span><span>加固一段 <b>1.2 g</b></span></div>
    <p className="notice" role="status">{notice}</p></div>
  </section>;
}
