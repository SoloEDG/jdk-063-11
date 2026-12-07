import type { Point } from './document';
export const COLS = 20, ROWS = 13, CELL = 44;
export const origin: Point = { x: 2, y: 7 };
export const isNeighbor = (a: Point, b: Point) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
export const at = (a: Point, b: Point) => a.x===b.x&&a.y===b.y;
export const inside = (p: Point) => p.x>=0&&p.y>=0&&p.x<COLS&&p.y<ROWS;
export const clamp = (v: number, min: number, max: number) => Math.max(min,Math.min(max,v));
export const coordinate = (p: Point) => String.fromCharCode(65+p.x)+(p.y+1);
