import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateYarpScore,
  generateBoard,
  getDailySeed,
  solveExact,
  TIER_CONFIG,
  verifySolution,
} from '../src/games/yarp/engine.ts';
import type { DifficultyTier } from '../src/games/platform/dailyStore.ts';
import { getPreviousDateKey, getPuzzleNumber } from '../src/games/platform/dailyClock.ts';

describe('Y.A.R.P. Engine & Exact BFS Solver', () => {
  it('generates byte-identical boards for the same seed and tier', () => {
    const a = generateBoard('YARP-2026-12-24', 'medium');
    const b = generateBoard('YARP-2026-12-24', 'medium');
    assert.deepEqual(Array.from(a.walls), Array.from(b.walls));
    assert.deepEqual(a.startPositions, b.startPositions);
    assert.equal(a.goal, b.goal);
    assert.deepEqual(a.optimalMoves, b.optimalMoves);
  });

  it('guarantees 20 consecutive daily seeds across Easy, Medium, and Hard are solvable and optimal', () => {
    const tiers: DifficultyTier[] = ['easy', 'medium', 'hard'];
    for (let day = 1; day <= 20; day++) {
      const dateKey = `2026-12-${String(day).padStart(2, '0')}`;
      const seed = getDailySeed(dateKey);
      for (const tier of tiers) {
        const board = generateBoard(seed, tier);
        const cfg = TIER_CONFIG[tier];
        assert.ok(
          board.optimalMoves.length >= cfg.minOptimal &&
            board.optimalMoves.length <= cfg.maxOptimal,
          `${dateKey} ${tier}: got ${board.optimalMoves.length} moves`
        );

        // Verify replay matches board goal
        const check = verifySolution(board, board.optimalMoves);
        assert.equal(check.valid, true);
        assert.equal(check.solved, true);
        assert.equal(check.moveCount, board.optimalMoves.length);

        // Verify no shorter solution exists (exact optimality)
        const shorter = solveExact(
          board.walls,
          board.startPositions,
          board.goal,
          board.optimalMoves.length - 1
        );
        assert.equal(shorter, null, `${dateKey} ${tier} should have no shorter solution`);
      }
    }
  });

  it('rejects invalid or no-op moves in verifySolution', () => {
    const board = generateBoard('YARP-2026-12-24', 'easy');
    const badPuck = verifySolution(board, [{ puck: 9, dir: 0 }]);
    assert.equal(badPuck.valid, false);
    assert.equal(badPuck.solved, false);
  });

  it('scores optimal runs strictly higher than extra-move runs and scales by tier', () => {
    const optEasy = calculateYarpScore({ moves: 5, optimal: 5, elapsedSec: 25, resets: 0, tier: 'easy' });
    const overEasy = calculateYarpScore({ moves: 7, optimal: 5, elapsedSec: 25, resets: 0, tier: 'easy' });
    const optHard = calculateYarpScore({ moves: 9, optimal: 9, elapsedSec: 25, resets: 0, tier: 'hard' });
    assert.equal(optEasy.isPerfect, true);
    assert.equal(overEasy.isPerfect, false);
    assert.ok(optEasy.total > overEasy.total);
    assert.ok(optHard.total > optEasy.total);
  });

  it('computes daily puzzle numbers monotonically from epoch', () => {
    assert.equal(getPuzzleNumber('2026-12-01'), 1);
    assert.equal(getPuzzleNumber('2026-12-24'), 24);
  });

  it('computes yesterday date key accurately across month, year, and leap-year boundaries', () => {
    assert.equal(getPreviousDateKey('2026-12-25'), '2026-12-24');
    assert.equal(getPreviousDateKey('2026-01-01'), '2025-12-31');
    assert.equal(getPreviousDateKey('2024-03-01'), '2024-02-29'); // leap year
    assert.equal(getPreviousDateKey('2026-03-01'), '2026-02-28'); // non-leap year

    // Guarantee yesterday's Daily seed is strictly distinct from today's
    const today = generateBoard(getDailySeed('2026-12-25'), 'medium');
    const yesterday = generateBoard(getDailySeed(getPreviousDateKey('2026-12-25')), 'medium');
    assert.notEqual(today.seed, yesterday.seed);
  });
});
