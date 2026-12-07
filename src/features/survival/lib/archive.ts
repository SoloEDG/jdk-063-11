import type { Colony } from '../../../shared/document';
export function exportColony(state:Colony) {
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,colony:state},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='mycelium-survival.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
