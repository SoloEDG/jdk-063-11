import { ChevronRight, Leaf, Pause, Play } from 'lucide-react';
import { SoilMap } from '../features/soil';
import { GrowthPanel } from '../features/growth';
import { TransportPanel, PumpPanel } from '../features/transport';
import { HazardPanel } from '../features/hazards';
import { SurvivalPanel, Journal } from '../features/survival';
import { useGame } from './useGame';
export function Workspace() {
  const g=useGame();
  return <main className="workspace"><header className="masthead"><div className="wordmark"><Leaf size={33}/><div><h1>菌径</h1><p>地下寻路游戏</p></div></div><div className="turn"><span>生长周期</span><strong>{String(g.state.day).padStart(2,'0')}</strong><small>轮</small></div></header>
    <div className="layout"><div className="earth-column"><SoilMap state={g.state} tool={g.tool} act={g.click}/><div className="time-controls"><p>生长消耗储粮，食物需要沿菌网逐段送回。</p><div><button onClick={g.toggle} disabled={g.state.outcome!=='playing'}>{g.running?<Pause size={16}/>:<Play size={16}/>} {g.running?'暂停':'连续生长'}</button><button onClick={g.step} disabled={g.state.outcome!=='playing'}>推进一轮<ChevronRight size={17}/></button></div></div><Journal state={g.state}/></div>
      <aside><GrowthPanel state={g.state} tool={g.tool} setTool={g.setTool} notice={g.notice}/><TransportPanel state={g.state}/><PumpPanel state={g.state} patch={g.patch}/><HazardPanel state={g.state}/><SurvivalPanel state={g.state} reset={g.reset}/></aside>
    </div><footer className="page-footer">菌丝连接的是食物，也是下一轮的生存机会。<span>点击已有节点切换生长起点</span></footer>
  </main>;
}
