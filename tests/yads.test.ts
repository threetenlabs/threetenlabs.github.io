import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyYadsAction,
  buildDeck,
  calculateYadsScore,
  canLockDragon,
  canStackOn,
  createInitialState,
  generateYadsDeal,
  getYadsDailySeed,
  isGameWon,
  listAvailableMoves,
  solveYadsBounded,
  verifyYadsSolution,
  YADS_TIER_CONFIG,
} from '../src/games/yads/engine.ts';
import type { YadsGameState } from '../src/games/yads/types.ts';

describe('Y.A.D.S. Engine, Rules & Guaranteed-Winnable Solver', () => {
  it('builds exact deck sizes for Easy (23), Medium (36), and Hard (40)', () => {
    assert.equal(buildDeck('easy').length, 23);
    assert.equal(buildDeck('medium').length, 36);
    assert.equal(buildDeck('hard').length, 40);
  });

  it('generates byte-identical deals for the same seed and tier', () => {
    const a = generateYadsDeal('YADS-DAILY-2026-12-25', 'hard');
    const b = generateYadsDeal('YADS-DAILY-2026-12-25', 'hard');
    assert.deepEqual(a, b);
    assert.equal(a.columns.length, YADS_TIER_CONFIG.hard.columns);
  });

  it('guarantees 12 consecutive daily seeds across Easy, Medium, and Hard are proven winnable', () => {
    for (let day = 1; day <= 12; day++) {
      const dateKey = `2027-01-${String(day).padStart(2, '0')}`;
      const seed = getYadsDailySeed(dateKey);
      for (const tier of ['easy', 'medium', 'hard'] as const) {
        const deal = generateYadsDeal(seed, tier);
        const initial = createInitialState(deal);
        assert.equal(isGameWon(initial), false);
        const solvedIn = solveYadsBounded(initial, 2000);
        assert.ok(
          solvedIn !== null && solvedIn > 0,
          `Deal ${seed} (${tier}) must be proven winnable`
        );
        assert.ok(deal.parMoves >= deal.solverMoves);
      }
    }
  });

  it('enforces alternating-suit descending stacking and refuses stacking onto dragons', () => {
    const red7 = { id: 1, kind: 'num' as const, suit: 'crimson' as const, rank: 7 };
    const green6 = { id: 2, kind: 'num' as const, suit: 'jade' as const, rank: 6 };
    const red6 = { id: 3, kind: 'num' as const, suit: 'crimson' as const, rank: 6 };
    const dragon = { id: 4, kind: 'dragon' as const, dragon: 'red' as const };

    assert.equal(canStackOn(red7, green6), true);
    assert.equal(canStackOn(red7, red6), false);
    assert.equal(canStackOn(red7, dragon), false);
    assert.equal(canStackOn(dragon, green6), false);
    assert.equal(canStackOn(undefined, dragon), true);
  });

  it('locks 4 exposed matching dragons into a free cell and unlocks victory when cleared', () => {
    const state: YadsGameState = {
      tier: 'easy',
      columns: [
        [{ id: 1, kind: 'dragon', dragon: 'red' }],
        [{ id: 2, kind: 'dragon', dragon: 'red' }],
        [{ id: 3, kind: 'dragon', dragon: 'red' }],
        [{ id: 4, kind: 'num', suit: 'crimson', rank: 9 }],
        [],
        [],
      ],
      free: [{ kind: 'card', card: { id: 5, kind: 'dragon', dragon: 'red' } }, null, null],
      foundations: { crimson: 8, jade: 9, ink: 0 },
      flowerCollected: true,
      lockedDragons: { red: false, green: false, white: false },
    };

    assert.equal(canLockDragon(state, 'red'), true);
    const res = applyYadsAction(state, { t: 'lock', dragon: 'red' });
    assert.equal(res.ok, true);
    assert.equal(state.lockedDragons.red, true);
    assert.deepEqual(state.free[0], { kind: 'locked', dragon: 'red' });
    // Safe auto-collect should automatically pull crimson 9 to foundation and win!
    assert.equal(state.foundations.crimson, 9);
    assert.equal(isGameWon(state), true);
  });

  it('rejects empty or illegal move logs in verifyYadsSolution', () => {
    const deal = generateYadsDeal('YADS-VERIFY-TEST', 'easy');
    assert.equal(verifyYadsSolution(deal, []).valid, false);
    assert.equal(
      verifyYadsSolution(deal, [{ t: 'lock', dragon: 'white' }]).valid,
      false
    );
    assert.equal(
      verifyYadsSolution(deal, [{ t: 'c2c', from: 0, idx: 0, to: 99 }]).valid,
      false
    );
  });

  it('scores under-par clean runs higher than high-undo over-par runs and scales by tier', () => {
    const clean = calculateYadsScore({
      moves: 36,
      parMoves: 40,
      elapsedSec: 60,
      undos: 0,
      resets: 0,
      tier: 'medium',
    });
    const messy = calculateYadsScore({
      moves: 54,
      parMoves: 40,
      elapsedSec: 60,
      undos: 4,
      resets: 1,
      tier: 'medium',
    });
    const hard = calculateYadsScore({
      moves: 52,
      parMoves: 55,
      elapsedSec: 60,
      undos: 0,
      resets: 0,
      tier: 'hard',
    });
    assert.equal(clean.isUnderPar, true);
    assert.ok(clean.total > messy.total);
    assert.ok(hard.total > clean.total);
  });

  it('lists available legal moves strictly left-to-right for non-strategic hints', () => {
    const state: YadsGameState = {
      tier: 'easy',
      columns: [
        [{ id: 1, kind: 'num', suit: 'jade', rank: 6 }],
        [{ id: 2, kind: 'num', suit: 'crimson', rank: 7 }],
        [{ id: 3, kind: 'num', suit: 'crimson', rank: 5 }],
        [],
        [],
        [],
      ],
      free: [{ kind: 'card', card: { id: 4, kind: 'num', suit: 'crimson', rank: 1 } }, null, null],
      foundations: { crimson: 0, jade: 0, ink: 0 },
      flowerCollected: true,
      lockedDragons: { red: true, green: false, white: false },
    };

    const moves = listAvailableMoves(state);
    // Free cell 0 -> foundation should appear first (leftmost zone), then col 0 -> col 1 (Blue 6 onto Red 7), then col 2 -> col 0 (Red 5 onto Blue 6)
    assert.deepEqual(moves[0], { t: 'f2d', slot: 0 });
    assert.ok(moves.some((m) => m.t === 'c2c' && m.from === 0 && m.to === 1));
    assert.ok(moves.some((m) => m.t === 'c2c' && m.from === 2 && m.to === 0));
    const col0Idx = moves.findIndex((m) => m.t === 'c2c' && m.from === 0);
    const col2Idx = moves.findIndex((m) => m.t === 'c2c' && m.from === 2);
    assert.ok(col0Idx < col2Idx, 'Column moves should be ordered left-to-right');
  });
});
