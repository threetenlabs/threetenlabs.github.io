import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { DifficultyTier } from '../src/games/platform/dailyStore.ts';
import {
  buildYappShareCard,
  calculateYappScore,
  generateYappBoard,
  getYappDailySeed,
  listLegalNextCells,
  verifyYappSolution,
} from '../src/games/yapp/engine.ts';
import { YAPP_TIER_CONFIG } from '../src/games/yapp/types.ts';

describe('Y.A.P.P. Engine, Hamiltonian Generator & Solution Verifier', () => {
  it('generates byte-identical boards for the same seed and tier', () => {
    const seed = getYappDailySeed('2026-05-01');
    const a = generateYappBoard(seed, 'medium');
    const b = generateYappBoard(seed, 'medium');
    assert.deepEqual(a, b);
    assert.equal(a.size, 6);
    assert.equal(a.totalCells, 36);
    assert.equal(a.waypoints.length, YAPP_TIER_CONFIG.medium.waypoints);
    assert.equal(a.walls.length, YAPP_TIER_CONFIG.medium.walls);
  });

  it('guarantees 15 consecutive daily seeds across Easy, Medium, and Hard are valid Hamiltonian circuits', () => {
    const tiers: DifficultyTier[] = ['easy', 'medium', 'hard'];
    for (let day = 1; day <= 15; day++) {
      const dateKey = `2026-06-${String(day).padStart(2, '0')}`;
      const seed = getYappDailySeed(dateKey);
      for (const tier of tiers) {
        const board = generateYappBoard(seed, tier);
        const res = verifyYappSolution(board, board.solution);
        assert.equal(
          res.valid && res.solved,
          true,
          `Expected valid solution for ${dateKey}/${tier}: ${res.reason ?? ''}`
        );
      }
    }
  });

  it('rejects incomplete paths, revisited cells, wall crossings, and out-of-order waypoints', () => {
    const board = generateYappBoard(getYappDailySeed('2026-05-04'), 'easy');

    // Incomplete path
    assert.equal(verifyYappSolution(board, board.solution.slice(0, 10)).valid, false);

    // Revisited cell
    const dup = board.solution.slice();
    dup[dup.length - 1] = dup[0];
    assert.equal(verifyYappSolution(board, dup).valid, false);

    // Reversed path (wrong waypoint order)
    const rev = board.solution.slice().reverse();
    assert.equal(verifyYappSolution(board, rev).valid, false);

    // Wall crossing on a minimal 2x2 board
    const wallBoard = {
      ...board,
      size: 2,
      totalCells: 4,
      waypoints: [
        { num: 1, cell: 0 },
        { num: 2, cell: 3 },
      ],
      walls: [[0, 1] as [number, number]],
      solution: [0, 2, 3, 1],
    };
    const wallCheck = verifyYappSolution(wallBoard, [0, 1, 3, 2]);
    assert.equal(wallCheck.valid, false);
    assert.match(wallCheck.reason ?? '', /Wall crossed/i);
  });

  it('lists legal unvisited next cells in strict index order for non-strategic hints', () => {
    const board = generateYappBoard(getYappDailySeed('2026-05-08'), 'easy');
    const legal = listLegalNextCells(board, [board.solution[0]]);
    assert.ok(legal.length >= 1, 'Start node should have at least 1 legal neighbor');
    assert.ok(legal.includes(board.solution[1]), 'True next solution step must be in legal moves');
    for (let i = 1; i < legal.length; i++) {
      assert.ok(legal[i] > legal[i - 1], 'Legal moves must be sorted top-to-bottom, left-to-right');
    }
  });

  it('rewards flawless fast solves over high-trim slow runs and scales by tier', () => {
    const flawlessEasy = calculateYappScore({
      elapsedSec: 20,
      backtracks: 0,
      resets: 0,
      tier: 'easy',
    });
    const messyEasy = calculateYappScore({
      elapsedSec: 95,
      backtracks: 10,
      resets: 2,
      tier: 'easy',
    });
    const flawlessHard = calculateYappScore({
      elapsedSec: 45,
      backtracks: 0,
      resets: 0,
      tier: 'hard',
    });
    assert.equal(flawlessEasy.flawless, true);
    assert.equal(messyEasy.flawless, false);
    assert.ok(flawlessEasy.total > messyEasy.total);
    assert.ok(flawlessHard.total > flawlessEasy.total);
  });

  it('builds a spoiler-free share card', () => {
    const card = buildYappShareCard({
      puzzleNumber: 25,
      tier: 'medium',
      mode: 'daily',
      seed: 12345,
      elapsedText: '0:42',
      backtracks: 0,
      resets: 0,
      score: 16240,
    });
    assert.match(card, /Y\.A\.P\.P\. Daily #25/);
    assert.match(card, /Flawless/);
    assert.match(card, /16,240 pts/);
  });
});
