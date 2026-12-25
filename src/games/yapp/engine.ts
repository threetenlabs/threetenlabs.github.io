import type { DifficultyTier } from '../platform/dailyStore.ts';
import { hashSeed, mulberry32 } from '../platform/rng.ts';
import {
  YAPP_TIER_CONFIG,
  type YappBoard,
  type YappScoreBreakdown,
  type YappVerifyResult,
  type YappWaypoint,
} from './types.ts';

export function getYappDailySeed(dateKey: string): number {
  return hashSeed(`yapp-daily-v1:${dateKey}`);
}

export function edgeKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export function buildWallSet(walls: ReadonlyArray<[number, number]>): Set<string> {
  const s = new Set<string>();
  for (const [a, b] of walls) {
    s.add(edgeKey(a, b));
  }
  return s;
}

export function areAdjacent(a: number, b: number, size: number): boolean {
  const ra = Math.floor(a / size);
  const ca = a % size;
  const rb = Math.floor(b / size);
  const cb = b % size;
  return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
}

function getNeighbors(cell: number, size: number): number[] {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const out: number[] = [];
  if (r > 0) out.push((r - 1) * size + c);
  if (r < size - 1) out.push((r + 1) * size + c);
  if (c > 0) out.push(r * size + (c - 1));
  if (c < size - 1) out.push(r * size + (c + 1));
  return out;
}

/**
 * Generates an organic, twisty Hamiltonian path covering an N x N grid
 * using the deterministic Backbite Markov chain (guaranteed valid 100% of the time in < 1ms).
 */
function generateHamiltonianPath(size: number, rng: () => number): number[] {
  const n = size * size;
  // Seed with a simple serpentine path (valid Hamiltonian path)
  const path: number[] = [];
  for (let r = 0; r < size; r++) {
    if (r % 2 === 0) {
      for (let c = 0; c < size; c++) path.push(r * size + c);
    } else {
      for (let c = size - 1; c >= 0; c--) path.push(r * size + c);
    }
  }

  // Position lookup for O(1) index resolution
  const pos = new Int16Array(n);
  for (let i = 0; i < n; i++) pos[path[i]] = i;

  const iterations = n * 24;
  for (let iter = 0; iter < iterations; iter++) {
    const fromHead = rng() < 0.5;
    if (fromHead) {
      const head = path[0];
      const nbrs = getNeighbors(head, size).filter((v) => v !== path[1]);
      if (nbrs.length === 0) continue;
      const v = nbrs[Math.floor(rng() * nbrs.length)];
      const k = pos[v];
      // Reverse path[0 .. k-1]
      let lo = 0;
      let hi = k - 1;
      while (lo < hi) {
        const tmp = path[lo];
        path[lo] = path[hi];
        path[hi] = tmp;
        pos[path[lo]] = lo;
        pos[path[hi]] = hi;
        lo++;
        hi--;
      }
    } else {
      const tail = path[n - 1];
      const nbrs = getNeighbors(tail, size).filter((v) => v !== path[n - 2]);
      if (nbrs.length === 0) continue;
      const v = nbrs[Math.floor(rng() * nbrs.length)];
      const k = pos[v];
      // Reverse path[k+1 .. n-1]
      let lo = k + 1;
      let hi = n - 1;
      while (lo < hi) {
        const tmp = path[lo];
        path[lo] = path[hi];
        path[hi] = tmp;
        pos[path[lo]] = lo;
        pos[path[hi]] = hi;
        lo++;
        hi--;
      }
    }
  }

  // Randomly flip direction so start isn't biased
  if (rng() < 0.5) {
    path.reverse();
  }
  return path;
}

function isTurnCell(path: number[], idx: number, size: number): boolean {
  if (idx <= 0 || idx >= path.length - 1) return false;
  const a = path[idx - 1];
  const b = path[idx];
  const c = path[idx + 1];
  const dr1 = Math.floor(b / size) - Math.floor(a / size);
  const dc1 = (b % size) - (a % size);
  const dr2 = Math.floor(c / size) - Math.floor(b / size);
  const dc2 = (c % size) - (b % size);
  return dr1 !== dr2 || dc1 !== dc2;
}

function countTurns(path: number[], size: number): number {
  let turns = 0;
  for (let i = 1; i < path.length - 1; i++) {
    if (isTurnCell(path, i, size)) turns++;
  }
  return turns;
}

function buildCandidateBoard(seed: number, tier: DifficultyTier, salt: number): {
  board: YappBoard;
  quality: number;
} {
  const spec = YAPP_TIER_CONFIG[tier];
  const size = spec.size;
  const totalCells = size * size;
  const rng = mulberry32(hashSeed(`yapp:${tier}:${seed}:${salt}`));

  const solution = generateHamiltonianPath(size, rng);

  // Position lookup along solution
  const solPos = new Int16Array(totalCells);
  for (let i = 0; i < totalCells; i++) solPos[solution[i]] = i;

  // Choose K waypoints spaced cleanly along the solution, preferring corner/turn cells
  const K = spec.waypoints;
  const chosenIndices = new Set<number>([0, totalCells - 1]);
  const wpPositions: number[] = [0];

  for (let w = 1; w < K - 1; w++) {
    const ideal = Math.round((w * (totalCells - 1)) / (K - 1));
    let bestIdx = ideal;
    let bestScore = -1e9;
    const windowRadius = size >= 7 ? 2 : 1;
    for (let d = -windowRadius; d <= windowRadius; d++) {
      const cand = ideal + d;
      if (cand <= 1 || cand >= totalCells - 2) continue;
      if (chosenIndices.has(cand)) continue;
      // Avoid placing two waypoints directly adjacent along the solution
      if (chosenIndices.has(cand - 1) || chosenIndices.has(cand + 1)) continue;
      const turnBonus = isTurnCell(solution, cand, size) ? 2.4 : 0;
      const distPenalty = Math.abs(d) * 0.65;
      const s = turnBonus - distPenalty + rng() * 0.3;
      if (s > bestScore) {
        bestScore = s;
        bestIdx = cand;
      }
    }
    chosenIndices.add(bestIdx);
    wpPositions.push(bestIdx);
  }
  wpPositions.push(totalCells - 1);
  wpPositions.sort((a, b) => a - b);

  const waypoints: YappWaypoint[] = wpPositions.map((p, i) => ({
    num: i + 1,
    cell: solution[p],
  }));

  // Build candidate barrier walls on non-solution edges
  // Prioritize edges with large path-distance gap (blocks big shortcuts & makes layout strategic)
  const pathEdges = new Set<string>();
  for (let i = 0; i < totalCells - 1; i++) {
    pathEdges.add(edgeKey(solution[i], solution[i + 1]));
  }

  interface WallCand {
    a: number;
    b: number;
    score: number;
  }
  const wallCandidates: WallCand[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const a = r * size + c;
      if (c + 1 < size) {
        const b = a + 1;
        if (!pathEdges.has(edgeKey(a, b))) {
          const gap = Math.abs(solPos[a] - solPos[b]);
          wallCandidates.push({ a, b, score: gap + rng() * 3.5 });
        }
      }
      if (r + 1 < size) {
        const b = a + size;
        if (!pathEdges.has(edgeKey(a, b))) {
          const gap = Math.abs(solPos[a] - solPos[b]);
          wallCandidates.push({ a, b, score: gap + rng() * 3.5 });
        }
      }
    }
  }
  wallCandidates.sort((x, y) => y.score - x.score);

  // Distribute walls evenly so no single cell looks overly boxed in
  const cellWallCount = new Uint8Array(totalCells);
  const walls: Array<[number, number]> = [];
  for (const cand of wallCandidates) {
    if (walls.length >= spec.walls) break;
    if (cellWallCount[cand.a] >= 2 || cellWallCount[cand.b] >= 2) continue;
    walls.push([cand.a, cand.b]);
    cellWallCount[cand.a]++;
    cellWallCount[cand.b]++;
  }
  // Backfill if strict cap left us slightly short of target wall count
  if (walls.length < spec.walls) {
    const used = buildWallSet(walls);
    for (const cand of wallCandidates) {
      if (walls.length >= spec.walls) break;
      if (used.has(edgeKey(cand.a, cand.b))) continue;
      walls.push([cand.a, cand.b]);
      used.add(edgeKey(cand.a, cand.b));
    }
  }

  const turns = countTurns(solution, size);
  const startR = Math.floor(solution[0] / size);
  const startC = solution[0] % size;
  const interiorBonus =
    startR > 0 && startR < size - 1 && startC > 0 && startC < size - 1 ? 2.5 : 0;
  const quality = turns + interiorBonus + walls.length * 0.4;

  return {
    board: {
      seed,
      tier,
      size,
      totalCells,
      waypoints,
      walls,
      solution,
    },
    quality,
  };
}

/**
 * Deterministically generates a guaranteed-solvable Y.A.P.P. puzzle for any seed and tier.
 * Evaluates 4 twisty Hamiltonian candidates and picks the highest-craft board.
 */
export function generateYappBoard(seed: number, tier: DifficultyTier): YappBoard {
  let best = buildCandidateBoard(seed, tier, 0);
  for (let salt = 1; salt < 4; salt++) {
    const cand = buildCandidateBoard(seed, tier, salt);
    if (cand.quality > best.quality) {
      best = cand;
    }
  }
  return best.board;
}

/**
 * Pure server- & client-shared verification: replays a submitted cell path against a board
 * and confirms every rule of Y.A.P.P.:
 *  - Exact length == totalCells (every cell visited once)
 *  - Starts on Waypoint 1, ends on final Waypoint K
 *  - Every consecutive step is orthogonal and unobstructed by barrier walls
 *  - Passes through Waypoints 1 .. K in strictly ascending order
 */
export function verifyYappSolution(board: YappBoard, path: readonly number[]): YappVerifyResult {
  if (!Array.isArray(path) || path.length === 0) {
    return { valid: false, solved: false, reason: 'Empty path' };
  }
  if (path.length !== board.totalCells) {
    return { valid: false, solved: false, reason: 'Path does not cover every cell' };
  }

  const wallSet = buildWallSet(board.walls);
  const wpByCell = new Map<number, number>();
  for (const wp of board.waypoints) {
    wpByCell.set(wp.cell, wp.num);
  }

  const visited = new Uint8Array(board.totalCells);
  let nextWp = 1;

  for (let i = 0; i < path.length; i++) {
    const cell = path[i];
    if (!Number.isInteger(cell) || cell < 0 || cell >= board.totalCells) {
      return { valid: false, solved: false, reason: `Invalid cell index at step ${i}` };
    }
    if (visited[cell]) {
      return { valid: false, solved: false, reason: `Revisited cell ${cell}` };
    }
    visited[cell] = 1;

    if (i > 0) {
      const prev = path[i - 1];
      if (!areAdjacent(prev, cell, board.size)) {
        return { valid: false, solved: false, reason: `Non-adjacent step ${prev} -> ${cell}` };
      }
      if (wallSet.has(edgeKey(prev, cell))) {
        return { valid: false, solved: false, reason: `Wall crossed between ${prev} and ${cell}` };
      }
    }

    const wpNum = wpByCell.get(cell);
    if (wpNum !== undefined) {
      if (wpNum !== nextWp) {
        return {
          valid: false,
          solved: false,
          reason: `Visited waypoint ${wpNum} out of order (expected ${nextWp})`,
        };
      }
      nextWp++;
    }
  }

  if (path[0] !== board.waypoints[0].cell) {
    return { valid: false, solved: false, reason: 'Path must start on waypoint 1' };
  }
  const lastWp = board.waypoints[board.waypoints.length - 1];
  if (path[path.length - 1] !== lastWp.cell) {
    return { valid: false, solved: false, reason: `Path must end on waypoint ${lastWp.num}` };
  }
  if (nextWp !== board.waypoints.length + 1) {
    return { valid: false, solved: false, reason: 'Missing waypoints' };
  }

  return { valid: true, solved: true };
}

/**
 * Returns the next expected waypoint number given a partial path.
 */
export function getNextExpectedWaypoint(board: YappBoard, path: readonly number[]): number {
  const wpByCell = new Map<number, number>();
  for (const wp of board.waypoints) wpByCell.set(wp.cell, wp.num);
  let maxHit = 0;
  for (const cell of path) {
    const n = wpByCell.get(cell);
    if (n !== undefined && n === maxHit + 1) {
      maxHit = n;
    }
  }
  return maxHit + 1;
}

/**
 * Lists all currently legal unvisited neighbor cells from the tip of `path`
 * in strict top-to-bottom, left-to-right order (non-strategic Hint support).
 */
export function listLegalNextCells(board: YappBoard, path: readonly number[]): number[] {
  if (path.length === 0 || path.length >= board.totalCells) return [];
  const head = path[path.length - 1];
  const lastWpCell = board.waypoints[board.waypoints.length - 1].cell;
  if (head === lastWpCell) return [];

  const wallSet = buildWallSet(board.walls);
  const visited = new Set(path);
  const wpByCell = new Map<number, number>();
  for (const wp of board.waypoints) wpByCell.set(wp.cell, wp.num);
  const nextWp = getNextExpectedWaypoint(board, path);
  const finalWpNum = board.waypoints.length;

  const nbrs = getNeighbors(head, board.size).sort((a, b) => a - b);
  const legal: number[] = [];

  for (const cell of nbrs) {
    if (visited.has(cell)) continue;
    if (wallSet.has(edgeKey(head, cell))) continue;
    const wpNum = wpByCell.get(cell);
    if (wpNum !== undefined) {
      if (wpNum !== nextWp) continue;
      // Don't suggest ending on final waypoint K before all cells are filled
      if (wpNum === finalWpNum && path.length + 1 < board.totalCells) continue;
    }
    legal.push(cell);
  }
  return legal;
}

/**
 * Deterministic scoring shared between client preview & server Cloud Function.
 * Rewards clean single-stroke flow (fewest trims/resets) + brisk solving + tier weight.
 */
export function calculateYappScore(params: {
  elapsedSec: number;
  backtracks: number;
  resets: number;
  tier: DifficultyTier;
}): YappScoreBreakdown {
  const spec = YAPP_TIER_CONFIG[params.tier];
  const safeSec = Math.max(1, Math.floor(params.elapsedSec));
  const safeBack = Math.max(0, Math.floor(params.backtracks));
  const safeResets = Math.max(0, Math.floor(params.resets));

  const flawless = safeBack === 0 && safeResets === 0;
  const penaltyUnits = safeBack * 180 + safeResets * 450;
  const cleanBonus = Math.max(0, spec.cleanBonus - penaltyUnits);

  // Smooth time curve: full speed bonus at or under parSec/2, graceful decay afterward
  const fastFloor = Math.max(8, Math.floor(spec.parSec * 0.45));
  const overFast = Math.max(0, safeSec - fastFloor);
  const decayRate = spec.speedBonus / (spec.parSec * 2.2);
  const speedBonus = Math.max(0, Math.round(spec.speedBonus - overFast * decayRate));

  return {
    total: spec.baseScore + cleanBonus + speedBonus,
    base: spec.baseScore,
    cleanBonus,
    speedBonus,
    flawless,
  };
}

export function buildYappShareCard(params: {
  puzzleNumber: number;
  tier: DifficultyTier;
  mode: 'daily' | 'free';
  seed: number;
  elapsedText: string;
  backtracks: number;
  resets: number;
  score: number;
}): string {
  const spec = YAPP_TIER_CONFIG[params.tier];
  const cleanTag = params.backtracks === 0 && params.resets === 0 ? ' · Flawless ★' : '';
  const header =
    params.mode === 'daily'
      ? `Y.A.P.P. Daily #${params.puzzleNumber} (${spec.label} ${spec.shortLabel})`
      : `Y.A.P.P. Free Play (${spec.label} ${spec.shortLabel} · #${params.seed})`;

  const lines = [
    header,
    `⚡ ${params.elapsedText}${cleanTag} · ${params.score.toLocaleString()} pts`,
    `🟦🟧🟨 Continuous Path Cleared`,
    `threetenlabs.com/yapp`,
  ];
  return lines.join('\n');
}
