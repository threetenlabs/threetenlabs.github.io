import { formatElapsed } from '../platform/dailyClock.ts';
import type { DifficultyTier } from '../platform/dailyStore.ts';
import { hashSeed, mulberry32 } from '../platform/rng.ts';
import type { DirIndex, YarpBoard, YarpMove, YarpScoreBreakdown, YarpVerifyResult } from './types.ts';

export const BOARD_SIZE = 8;

export const DIRS: ReadonlyArray<{
  index: DirIndex;
  name: string;
  dr: number;
  dc: number;
  wallBit: number;
  oppBit: number;
}> = [
  { index: 0, name: 'Up', dr: -1, dc: 0, wallBit: 1, oppBit: 4 },
  { index: 1, name: 'Right', dr: 0, dc: 1, wallBit: 2, oppBit: 8 },
  { index: 2, name: 'Down', dr: 1, dc: 0, wallBit: 4, oppBit: 1 },
  { index: 3, name: 'Left', dr: 0, dc: -1, wallBit: 8, oppBit: 2 },
];

export const TIER_CONFIG: Record<
  DifficultyTier,
  { label: string; minOptimal: number; maxOptimal: number; multiplier: number; timeDecay: number }
> = {
  easy: { label: 'Easy', minOptimal: 4, maxOptimal: 5, multiplier: 1, timeDecay: 90 },
  medium: { label: 'Medium', minOptimal: 6, maxOptimal: 7, multiplier: 1.5, timeDecay: 160 },
  hard: { label: 'Hard', minOptimal: 8, maxOptimal: 11, multiplier: 2, timeDecay: 260 },
};

export const PUCK_META = [
  { id: 0, name: 'Target', symbol: '★', key: '1', color: '#f43f5e' },
  { id: 1, name: 'Cyan', symbol: '2', key: '2', color: '#38bdf8' },
  { id: 2, name: 'Emerald', symbol: '3', key: '3', color: '#10b981' },
  { id: 3, name: 'Amber', symbol: '4', key: '4', color: '#f59e0b' },
] as const;

export function getDailySeed(dateKey: string): string {
  return `YARP-${dateKey}`;
}

export function slidePuck(
  walls: Uint8Array,
  positions: readonly number[],
  puckIdx: number,
  dirIdx: DirIndex
): number {
  const dir = DIRS[dirIdx];
  let pos = positions[puckIdx];
  let r = Math.floor(pos / BOARD_SIZE);
  let c = pos % BOARD_SIZE;

  while (true) {
    if (walls[pos] & dir.wallBit) break;
    const nr = r + dir.dr;
    const nc = c + dir.dc;
    if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) break;
    const nextPos = nr * BOARD_SIZE + nc;
    if (
      positions[0] === nextPos ||
      positions[1] === nextPos ||
      positions[2] === nextPos ||
      positions[3] === nextPos
    ) {
      break;
    }
    r = nr;
    c = nc;
    pos = nextPos;
  }
  return pos;
}

/**
 * Exact shortest-path BFS solver using 24-bit packed puck states.
 * Guarantees the returned path is mathematically optimal.
 */
export function solveExact(
  walls: Uint8Array,
  startPositions: readonly [number, number, number, number],
  goal: number,
  maxDepth = 11
): YarpMove[] | null {
  if (startPositions[0] === goal) return [];

  const pack = (p0: number, p1: number, p2: number, p3: number) =>
    (p0 << 18) | (p1 << 12) | (p2 << 6) | p3;

  const startKey = pack(
    startPositions[0],
    startPositions[1],
    startPositions[2],
    startPositions[3]
  );

  // Store parent pointers in compact arrays to keep BFS fast and low-allocation
  const visited = new Set<number>([startKey]);
  const stateKeys: number[] = [startKey];
  const parentIdx: number[] = [-1];
  const movePuck: number[] = [-1];
  const moveDir: number[] = [-1];
  const moveFrom: number[] = [-1];
  const moveTo: number[] = [-1];
  const depths: number[] = [0];

  let head = 0;
  const pos: [number, number, number, number] = [0, 0, 0, 0];

  while (head < stateKeys.length) {
    const key = stateKeys[head];
    const depth = depths[head];
    if (depth >= maxDepth) {
      head++;
      continue;
    }

    pos[0] = (key >>> 18) & 63;
    pos[1] = (key >>> 12) & 63;
    pos[2] = (key >>> 6) & 63;
    pos[3] = key & 63;

    for (let pi = 0; pi < 4; pi++) {
      const from = pos[pi];
      for (let di = 0; di < 4; di++) {
        const to = slidePuck(walls, pos, pi, di as DirIndex);
        if (to === from) continue;

        const n0 = pi === 0 ? to : pos[0];
        const n1 = pi === 1 ? to : pos[1];
        const n2 = pi === 2 ? to : pos[2];
        const n3 = pi === 3 ? to : pos[3];
        const nextKey = pack(n0, n1, n2, n3);
        if (visited.has(nextKey)) continue;

        visited.add(nextKey);
        const childIdx = stateKeys.length;
        stateKeys.push(nextKey);
        parentIdx.push(head);
        movePuck.push(pi);
        moveDir.push(di);
        moveFrom.push(from);
        moveTo.push(to);
        depths.push(depth + 1);

        if (pi === 0 && to === goal) {
          // Reconstruct optimal path
          const path: YarpMove[] = [];
          let cur = childIdx;
          while (cur > 0) {
            path.push({
              puck: movePuck[cur],
              dir: moveDir[cur] as DirIndex,
              from: moveFrom[cur],
              to: moveTo[cur],
            });
            cur = parentIdx[cur];
          }
          path.reverse();
          return path;
        }

        if (visited.size > 55000) return null;
      }
    }
    head++;
  }

  return null;
}

export function generateBoard(seed: string, tier: DifficultyTier): YarpBoard {
  const cfg = TIER_CONFIG[tier];

  for (let attempt = 0; attempt < 120; attempt++) {
    const rng = mulberry32(hashSeed(`${seed}::yarp-v1::${tier}::${attempt}`));
    const walls = new Uint8Array(BOARD_SIZE * BOARD_SIZE);

    const addWall = (r: number, c: number, bit: number, oppBit: number, dr: number, dc: number) => {
      walls[r * BOARD_SIZE + c] |= bit;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
        walls[nr * BOARD_SIZE + nc] |= oppBit;
      }
    };

    // Outer perimeter walls
    for (let i = 0; i < BOARD_SIZE; i++) {
      walls[i] |= 1;
      walls[(BOARD_SIZE - 1) * BOARD_SIZE + i] |= 4;
      walls[i * BOARD_SIZE] |= 8;
      walls[i * BOARD_SIZE + (BOARD_SIZE - 1)] |= 2;
    }

    // Place 7 well-spaced interior L-shaped corner bumpers
    const usedCorners = new Set<number>();
    let tries = 0;
    while (usedCorners.size < 7 && tries < 60) {
      tries++;
      const r = 1 + Math.floor(rng() * (BOARD_SIZE - 2));
      const c = 1 + Math.floor(rng() * (BOARD_SIZE - 2));
      const key = r * BOARD_SIZE + c;
      if (usedCorners.has(key)) continue;
      usedCorners.add(key);

      const vDir = rng() < 0.5 ? DIRS[0] : DIRS[2];
      const hDir = rng() < 0.5 ? DIRS[1] : DIRS[3];
      addWall(r, c, vDir.wallBit, vDir.oppBit, vDir.dr, vDir.dc);
      addWall(r, c, hDir.wallBit, hDir.oppBit, hDir.dr, hDir.dc);
    }

    // 4 perimeter bumper ticks (classic Ricochet Robots board geometry)
    for (let side = 0; side < 4; side++) {
      const idx = 1 + Math.floor(rng() * (BOARD_SIZE - 3));
      if (side === 0) addWall(0, idx, 2, 8, 0, 1);
      else if (side === 1) addWall(BOARD_SIZE - 1, idx, 2, 8, 0, 1);
      else if (side === 2) addWall(idx, 0, 4, 1, 1, 0);
      else addWall(idx, BOARD_SIZE - 1, 4, 1, 1, 0);
    }

    const corners = Array.from(usedCorners);
    const goal = corners[Math.floor(rng() * corners.length)];

    const startList: number[] = [];
    while (startList.length < 4) {
      const p = Math.floor(rng() * (BOARD_SIZE * BOARD_SIZE));
      if (p === goal || startList.includes(p)) continue;
      startList.push(p);
    }
    const startPositions: [number, number, number, number] = [
      startList[0],
      startList[1],
      startList[2],
      startList[3],
    ];

    const optimal = solveExact(walls, startPositions, goal, cfg.maxOptimal);
    if (optimal && optimal.length >= cfg.minOptimal && optimal.length <= cfg.maxOptimal) {
      // For Medium/Hard, require at least 2 distinct pucks to be used in the optimal solution
      // so players truly experience bumper bank-shot puzzles!
      const pucksUsed = new Set(optimal.map((m) => m.puck)).size;
      if (tier === 'easy' || pucksUsed >= 2) {
        return {
          seed,
          tier,
          size: BOARD_SIZE,
          walls,
          startPositions,
          goal,
          optimalMoves: optimal,
        };
      }
    }
  }

  // Deterministic fallback (should practically never trigger)
  return generateBoard(`${seed}-fb`, 'easy');
}

/**
 * Deterministic move-by-move solution verifier (designed to be shared directly
 * with Firebase Cloud Functions for anti-cheat leaderboard submissions).
 */
export function verifySolution(
  board: YarpBoard,
  moves: ReadonlyArray<{ puck: number; dir: DirIndex }>
): YarpVerifyResult {
  const pos = board.startPositions.slice();
  for (let i = 0; i < moves.length; i++) {
    const mv = moves[i];
    if (mv.puck < 0 || mv.puck > 3 || mv.dir < 0 || mv.dir > 3) {
      return { valid: false, solved: false, moveCount: i, reason: 'Invalid puck or direction' };
    }
    const dest = slidePuck(board.walls, pos, mv.puck, mv.dir);
    if (dest === pos[mv.puck]) {
      return { valid: false, solved: false, moveCount: i, reason: 'No-op slide in move log' };
    }
    pos[mv.puck] = dest;
  }
  return {
    valid: true,
    solved: pos[0] === board.goal,
    moveCount: moves.length,
  };
}

/**
 * Y.A.S.S.-inspired score formula:
 * - Move efficiency relative to Exact Optimal dominates.
 * - Exponential time bonus settles ties cleanly.
 * - Clean (0-reset) bonus rewards single-attempt precision.
 * - Tier multiplier separates Easy (1x), Medium (1.5x), Hard (2x).
 */
export function calculateYarpScore(params: {
  moves: number;
  optimal: number;
  elapsedSec: number;
  resets: number;
  tier: DifficultyTier;
}): YarpScoreBreakdown {
  const cfg = TIER_CONFIG[params.tier];
  const overOptimal = Math.max(0, params.moves - params.optimal);
  const baseScore = 4000;
  const moveBonus = Math.round(5000 * Math.exp(-overOptimal * 0.32));
  const timeBonus = Math.round(3000 * Math.exp(-Math.max(0, params.elapsedSec) / cfg.timeDecay));
  const resetPenalty = Math.min(1200, Math.max(0, params.resets) * 150);
  const raw = Math.max(1000, baseScore + moveBonus + timeBonus - resetPenalty);
  const total = Math.round(raw * cfg.multiplier);

  return {
    baseScore,
    moveBonus,
    timeBonus,
    resetPenalty,
    tierMultiplier: cfg.multiplier,
    total,
    overOptimal,
    isPerfect: overOptimal === 0,
  };
}

export function buildYarpShareCard(params: {
  isDaily: boolean;
  puzzleNumber: number;
  dateKey: string;
  board: YarpBoard;
  moves: number;
  elapsedSec: number;
  score: number;
  dayCompletions?: Record<DifficultyTier, { moves: number; optimal: number } | null>;
}): string {
  const opt = params.board.optimalMoves.length;
  const diff = params.moves - opt;
  const tierLabel = TIER_CONFIG[params.board.tier].label;

  if (params.isDaily) {
    const badges = params.dayCompletions
      ? (['easy', 'medium', 'hard'] as DifficultyTier[])
          .map((t) => {
            const c = params.dayCompletions?.[t];
            if (!c) return '⬜';
            return c.moves === c.optimal ? '🟦' : '🟩';
          })
          .join('')
      : diff === 0
        ? '🟦'
        : '🟩';

    return [
      `Y.A.R.P. Daily #${params.puzzleNumber} (${tierLabel})`,
      `${diff === 0 ? '★ OPTIMAL!' : `+${diff} over optimal`} · ${params.moves}/${opt} moves · ${formatElapsed(params.elapsedSec)}`,
      `Score: ${params.score.toLocaleString()} · Sweep: ${badges}`,
      `https://www.threetenlabs.com/yarp/`,
    ].join('\n');
  }

  return [
    `Y.A.R.P. Challenge · ${params.board.seed} (${tierLabel})`,
    `${diff === 0 ? '★ OPTIMAL!' : `+${diff} over optimal`} · ${params.moves}/${opt} moves · ${formatElapsed(params.elapsedSec)}`,
    `Beat my run: https://www.threetenlabs.com/yarp/?seed=${encodeURIComponent(params.board.seed)}&tier=${params.board.tier}`,
  ].join('\n');
}
