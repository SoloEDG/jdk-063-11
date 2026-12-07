export type Point = { x: number; y: number };
export type Hypha = Point & { id: number; health: number; thick: boolean; stock: number };
export type Food = Point & { id: string; name: string; initial: number; remaining: number };
export type Climate = { drought: boolean; pollution: boolean };
export type Budget = { extracted: number; construction: number; upkeep: number; lost: number; delivered: number };
export type Entry = { day: number; text: string; kind: 'growth' | 'flow' | 'hazard' | 'action' };
export type Colony = {
  nodes: Hypha[]; selected: number; foods: Food[]; day: number; bank: number; climate: Climate;
  nextId: number; budget: Budget; entries: Entry[]; connected: number[]; transfers: { from: number; to: number; amount: number }[];
  outcome: 'playing' | 'won' | 'lost';
};
export type Tool = 'grow' | 'reinforce' | 'prune';
