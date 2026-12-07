import type { Climate } from '../../../shared/document';
export function climateAt(day:number):Climate {
  return {drought:day%16>=8&&day%16<=12,pollution:day%24>=15&&day%24<=19};
}
export function nextEvent(day:number) {
  for(let k=1;k<25;k++) {
    const now=climateAt(day),next=climateAt(day+k);
    if(now.drought!==next.drought)return {in:k,text:next.drought?'干旱开始':'干旱缓解'};
    if(now.pollution!==next.pollution)return {in:k,text:next.pollution?'污染渗入':'污染退去'};
  }
  return {in:0,text:'环境稳定'};
}
