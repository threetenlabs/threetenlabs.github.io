import type { DifficultyTier } from '../platform/dailyStore.ts';

export type DirIndex = 0 | 1 | 2 | 3; // 0: Up, 1: Right, 2: Down, 3: Left

export interface YarpMove {
  puck: number; // 0..3 (0 = Target ★)
  dir: DirIndex;
  from: number;
  to: number;
}

export interface YarpBoard {
  seed: string;
  tier: DifficultyTier;
  size: number; // 8
  walls: Uint8Array; // bitmask per cell: 1=Top, 2=Right, 4=Bottom, 8=Left
  startPositions: [number, number, number, number];
  goal: number;
  optimalMoves: YarpMove[];
}

export interface YarpScoreBreakdown {
  baseScore: number;
  moveBonus: number;
  timeBonus: number;
  resetPenalty: number;
  tierMultiplier: number;
  total: number;
  overOptimal: number;
  isPerfect: boolean;
}

export interface YarpVerifyResult {
  valid: boolean;
  solved: boolean;
  moveCount: number;
  reason?: string;
}
