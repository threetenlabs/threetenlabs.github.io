import type { DifficultyTier } from '../platform/dailyStore.ts';

export type YadsSuit = 'crimson' | 'jade' | 'ink';
export type YadsDragon = 'red' | 'green' | 'white';

export type YadsCard =
  | { id: number; kind: 'num'; suit: YadsSuit; rank: number }
  | { id: number; kind: 'dragon'; dragon: YadsDragon }
  | { id: number; kind: 'flower' };

export type YadsFreeCell =
  | null
  | { kind: 'card'; card: YadsCard }
  | { kind: 'locked'; dragon: YadsDragon };

export type YadsAction =
  | { t: 'c2c'; from: number; idx: number; to: number }
  | { t: 'c2f'; from: number; slot: number }
  | { t: 'c2d'; from: number }
  | { t: 'f2c'; slot: number; to: number }
  | { t: 'f2d'; slot: number }
  | { t: 'lock'; dragon: YadsDragon };

export interface YadsTierSpec {
  label: string;
  suits: readonly YadsSuit[];
  dragons: readonly YadsDragon[];
  columns: number;
  freeCells: number;
  cardCount: number;
  tagline: string;
}

export interface YadsDeal {
  seed: string;
  tier: DifficultyTier;
  columns: YadsCard[][];
  parMoves: number;
  solverMoves: number;
}

export interface YadsGameState {
  tier: DifficultyTier;
  columns: YadsCard[][];
  free: YadsFreeCell[];
  foundations: Record<YadsSuit, number>;
  flowerCollected: boolean;
  lockedDragons: Record<YadsDragon, boolean>;
}

export interface YadsScoreBreakdown {
  total: number;
  base: number;
  efficiencyBonus: number;
  cleanBonus: number;
  speedBonus: number;
  isUnderPar: boolean;
}

export interface YadsVerifyResult {
  valid: boolean;
  won: boolean;
  moveCount: number;
  reason?: string;
}
