import { useEffect, useState } from 'react';
import type { Colony, Point,Tool } from '../shared/document';
import { act, initialColony, turn } from './game';
export function useGame() {
  const [state,setState]=useState(initialColony);
  const [tool,setTool]=useState<Tool>('grow');
  const [running,setRunning]=useState(false);
  const [notice,setNotice]=useState('点击接种点右侧的相邻格，让菌丝靠近腐叶袋。');
  useEffect(()=>{
    if(!running||state.outcome!=='playing')return;
    const timer=setTimeout(()=>setState(turn),450);
    return ()=>clearTimeout(timer);
  },[running,state]);
  function click(p:Point) {
    const next=act(state,p,tool);setState(next.state);setNotice(next.notice);
  }
  return {state,tool,setTool,notice,click,running,
    toggle:()=>setRunning(r=>!r),
    step:()=>{setRunning(false);setState(turn);},
    patch:(next:Colony,msg?:string)=>{setState(next);if(msg)setNotice(msg);},
    reset:()=>{setState(initialColony());setRunning(false);setTool('grow');setNotice('新菌落已接种。');}};
}
