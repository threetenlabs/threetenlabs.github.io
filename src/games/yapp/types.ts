import type { DifficultyTier } from '../platform/dailyStore.ts';

export interface YappTierSpec {
  tier: DifficultyTier;
  label: string;
  shortLabel: string;
  size: number;
  waypoints: number;
  walls: number;
  parSec: number;
  baseScore: number;
  cleanBonus: number;
  speedBonus: number;
  desc: string;
}

export const YAPP_TIER_CONFIG: Record<DifficultyTier, YappTierSpec> = {
  easy: {
    tier: 'easy',
    label: 'Easy',
    shortLabel: '5×5',
    size: 5,
    waypoints: 6,
    walls: 5,
    parSec: 45,
    baseScore: 6000,
    cleanBonus: 3000,
    speedBonus: 1500,
    desc: '5×5 grid · 6 waypoints',
  },
  medium: {
    tier: 'medium',
    label: 'Medium',
    shortLabel: '6×6',
    size: 6,
    waypoints: 8,
    walls: 9,
    parSec: 75,
    baseScore: 10000,
    cleanBonus: 4500,
    speedBonus: 2000,
    desc: '6×6 grid · 8 waypoints',
  },
  hard: {
    tier: 'hard',
    label: 'Hard',
    shortLabel: '7×7',
    size: 7,
    waypoints: 10,
    walls: 14,
    parSec: 120,
    baseScore: 15000,
    cleanBonus: 6000,
    speedBonus: 2500,
    desc: '7×7 grid · 10 waypoints',
  },
};

export interface YappWaypoint {
  /** 1-indexed waypoint number (1 .. K) */
  num: number;
  /** 0-indexed grid cell (r * size + c) */
  cell: number;
}

export interface YappBoard {
  seed: number;
  tier: DifficultyTier;
  size: number;
  totalCells: number;
  /** Waypoints sorted by num (1 .. K). Waypoint 1 is always solution[0], K is solution[totalCells - 1]. */
  waypoints: YappWaypoint[];
  /** Undirected barrier walls between adjacent cells [a, b] where a < b. */
  walls: Array<[number, number]>;
  /** Proven valid Hamiltonian solution path (used for Yesterday's Solution replay & generator verification). */
  solution: number[];
}

export interface YappScoreBreakdown {
  total: number;
  base: number;
  cleanBonus: number;
  speedBonus: number;
  flawless: boolean;
}

export interface YappVerifyResult {
  valid: boolean;
  solved: boolean;
  reason?: string;
}
