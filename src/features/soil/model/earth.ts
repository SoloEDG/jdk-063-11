import type { Food, Point } from '../../../shared/document';

export const seedFoods: Food[] = [
  {id:'leaf',name:'腐叶袋',x:6,y:7,initial:23,remaining:23},
  {id:'root',name:'朽根',x:11,y:3,initial:29,remaining:29},
  {id:'wood',name:'枯木芯',x:16,y:10,initial:35,remaining:35},
];
export function rock(p: Point) {
  return (p.x===8&&p.y>=5&&p.y<=9)||(p.x===13&&p.y>=2&&p.y<=5)||(p.x===4&&p.y<=3);
}
export function dry(p: Point) { return p.x>=9&&p.x<=12&&p.y>=5&&p.y<=8; }
export function toxic(p: Point) { return p.x>=14&&p.x<=16&&p.y>=6&&p.y<=8; }
export function soilMoisture(p: Point, drought: boolean) {
  return dry(p)?(drought?.11:.39):.67+.11*Math.sin(p.x*.8+p.y*.65);
}
