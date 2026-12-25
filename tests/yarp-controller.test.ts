import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DailyStore, type StorageLike } from '../src/games/platform/dailyStore.ts';
import { YarpController } from '../src/games/yarp/controller.ts';
import { getDailySeed } from '../src/games/yarp/engine.ts';

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

function makeHarness(overrides?: {
  dateKey?: string;
  local?: MemoryStorage;
  session?: MemoryStorage;
  sharedSeed?: string | null;
  sharedTier?: string | null;
}) {
  let clock = 1_700_000_000_000;
  let seedCounter = 1;
  const local = overrides?.local ?? new MemoryStorage();
  const session = overrides?.session ?? new MemoryStorage();
  const store = new DailyStore('yarp', { storage: local, now: () => clock });
  const ctrl = new YarpController({
    dateKey: overrides?.dateKey ?? '2026-12-24',
    store,
    localStorage: local,
    sessionStorage: session,
    sharedSeed: overrides?.sharedSeed ?? null,
    sharedTier: overrides?.sharedTier ?? null,
    now: () => clock,
    seedFactory: () => `FREE-TEST${seedCounter++}`,
  });
  return {
    ctrl,
    local,
    session,
    store,
    advanceSec: (s: number) => {
      clock += s * 1000;
    },
  };
}

describe('Y.A.R.P. Controller Regression Suite', () => {
  it('Retry Same Board resets pucks without ever changing the Free Play board', () => {
    const { ctrl, advanceSec } = makeHarness();
    assert.equal(ctrl.mode, 'free');

    const originalSeed = ctrl.board.seed;
    const originalGoal = ctrl.board.goal;
    const originalWalls = Array.from(ctrl.board.walls);
    const originalStart = [...ctrl.board.startPositions];

    // Solve the board using optimal moves
    advanceSec(15);
    for (const mv of ctrl.board.optimalMoves) {
      const res = ctrl.slide(mv.puck, mv.dir);
      assert.equal(res.moved, true);
    }
    assert.equal(ctrl.solved, true);
    assert.ok(ctrl.freeSolvedScore !== null && ctrl.freeSolvedScore > 0);

    // Retry the exact same board
    const didReset = ctrl.resetSameBoard();
    assert.equal(didReset, true);
    assert.equal(ctrl.solved, false);
    assert.equal(ctrl.moveLog.length, 0);
    assert.equal(ctrl.board.seed, originalSeed);
    assert.equal(ctrl.board.goal, originalGoal);
    assert.deepEqual(Array.from(ctrl.board.walls), originalWalls);
    assert.deepEqual(ctrl.positions, originalStart);
  });

  it('clicking the already-active tab or tier does not replace the current board', () => {
    const { ctrl } = makeHarness();
    const seedBefore = ctrl.board.seed;
    const firstMove = ctrl.board.optimalMoves[0];
    ctrl.slide(firstMove.puck, firstMove.dir);
    const posAfterMove = [...ctrl.positions];

    assert.equal(ctrl.setMode('free'), false);
    assert.equal(ctrl.setTier(ctrl.tier), false);
    assert.equal(ctrl.board.seed, seedBefore);
    assert.deepEqual(ctrl.positions, posAfterMove);
  });

  it('persists the active Free Play board across page reloads via sessionStorage', () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();
    const first = makeHarness({ local, session });
    first.ctrl.setTier('medium');
    const savedSeed = first.ctrl.board.seed;

    // Simulate a full page reload (new controller with same sessionStorage)
    const reloaded = makeHarness({ local, session });
    assert.equal(reloaded.ctrl.mode, 'free');
    assert.equal(reloaded.ctrl.tier, 'medium');
    assert.equal(reloaded.ctrl.board.seed, savedSeed);
  });

  it('gates Official Daily behind sign-in while keeping Free Play open to guests', () => {
    const { ctrl } = makeHarness();
    assert.equal(ctrl.signedInUser, null);
    assert.equal(ctrl.mode, 'free');
    assert.equal(ctrl.isDailyGated(), false);

    // Free Play allows slides without login
    const mv = ctrl.board.optimalMoves[0];
    assert.equal(ctrl.slide(mv.puck, mv.dir).moved, true);

    // Switching to Daily while signed out blocks slides, undo, and reset
    ctrl.setMode('daily');
    assert.equal(ctrl.isDailyGated(), true);
    const dailyMv = ctrl.board.optimalMoves[0];
    assert.equal(ctrl.slide(dailyMv.puck, dailyMv.dir).moved, false);
    assert.equal(ctrl.undo(), false);
    assert.equal(ctrl.resetSameBoard(), false);
  });

  it('locks Official Daily on first solve and refuses reset or overwrite afterward', () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();
    const { ctrl, advanceSec } = makeHarness({ local, session });

    ctrl.openDailyTier('easy');
    ctrl.signInPreview('apple', 'Helf');
    assert.equal(ctrl.isDailyGated(), false);
    assert.equal(ctrl.dailyPendingStart, true);
    assert.equal(ctrl.startDailyAttempt(), true);
    assert.equal(ctrl.dailyPendingStart, false);
    assert.equal(ctrl.board.seed, getDailySeed('2026-12-24'));

    // Make a move, reset mid-attempt (resets should increment to 1), then solve cleanly
    const firstMv = ctrl.board.optimalMoves[0];
    assert.equal(ctrl.slide(firstMv.puck, firstMv.dir).moved, true);
    assert.equal(ctrl.resetSameBoard(), true);
    assert.equal(ctrl.resets, 1);

    advanceSec(22);
    for (const mv of ctrl.board.optimalMoves) {
      ctrl.slide(mv.puck, mv.dir);
    }
    assert.equal(ctrl.solved, true);
    assert.ok(ctrl.lockedCompletion !== null);
    const lockedScore = ctrl.lockedCompletion!.score;

    // Reset must be refused once Daily is completed
    assert.equal(ctrl.resetSameBoard(), false);

    // Reloading controller with restored auth restores the exact locked Official Daily completion
    const reloaded = makeHarness({ local, session });
    reloaded.ctrl.signInPreview('apple', 'Helf');
    reloaded.ctrl.openDailyTier('easy');
    assert.equal(reloaded.ctrl.solved, true);
    assert.equal(reloaded.ctrl.lockedCompletion?.score, lockedScore);
    assert.equal(reloaded.ctrl.lockedCompletion?.resets, 1);
  });

  it('supports undo accurately and respects ?seed= shared challenge links', () => {
    const { ctrl } = makeHarness({ sharedSeed: 'YARP-SHARE99', sharedTier: 'hard' });
    assert.equal(ctrl.mode, 'free');
    assert.equal(ctrl.tier, 'hard');
    assert.equal(ctrl.board.seed, 'YARP-SHARE99');

    const startPos = [...ctrl.positions];
    const mv0 = ctrl.board.optimalMoves[0];
    const mv1 = ctrl.board.optimalMoves[1];
    ctrl.slide(mv0.puck, mv0.dir);
    const posAfter1 = [...ctrl.positions];
    ctrl.slide(mv1.puck, mv1.dir);

    assert.equal(ctrl.undo(), true);
    assert.deepEqual(ctrl.positions, posAfter1);
    assert.equal(ctrl.undo(), true);
    assert.deepEqual(ctrl.positions, startPos);
    assert.equal(ctrl.undo(), false);
  });

  it('tracks Daily streaks and Triple Sweeps accurately across days', () => {
    const local = new MemoryStorage();
    const store = new DailyStore('yarp', { storage: local });

    // Complete all 3 tiers on Dec 24 -> 1 Triple Sweep, Streak 1
    for (const tier of ['easy', 'medium', 'hard'] as const) {
      store.saveCompletion({
        dateKey: '2026-12-24',
        tier,
        moves: 5,
        optimal: 5,
        elapsedSec: 20,
        resets: 0,
        score: 12000,
        completedAt: '2026-12-24T12:00:00Z',
      });
    }
    let stats = store.getStats();
    assert.equal(stats.totalSolved, 3);
    assert.equal(stats.perfectSolves, 3);
    assert.equal(stats.tripleSweeps, 1);
    assert.equal(stats.currentStreak, 1);

    // Next consecutive day Dec 25 -> Streak 2
    store.saveCompletion({
      dateKey: '2026-12-25',
      tier: 'easy',
      moves: 6,
      optimal: 5,
      elapsedSec: 30,
      resets: 0,
      score: 10000,
      completedAt: '2026-12-25T12:00:00Z',
    });
    stats = store.getStats();
    assert.equal(stats.currentStreak, 2);
    assert.equal(stats.bestStreak, 2);

    // Skip Dec 26, play Dec 27 -> currentStreak resets to 1, bestStreak stays 2
    store.saveCompletion({
      dateKey: '2026-12-27',
      tier: 'easy',
      moves: 5,
      optimal: 5,
      elapsedSec: 18,
      resets: 0,
      score: 12000,
      completedAt: '2026-12-27T12:00:00Z',
    });
    stats = store.getStats();
    assert.equal(stats.currentStreak, 1);
    assert.equal(stats.bestStreak, 2);
  });

  it('resumes directly on Daily without flashing Free Play when returning signed in', () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();
    const first = makeHarness({ local, session });
    first.ctrl.signInPreview('google', 'MikeInTheNorth');

    // Simulate full page reload before async Firebase Auth resolves
    const reloaded = makeHarness({ local, session });
    assert.equal(reloaded.ctrl.mode, 'daily');
    assert.equal(reloaded.ctrl.board.seed, getDailySeed('2026-12-24'));

    // Signing out clears the hint so next visit defaults back to Free Play
    reloaded.ctrl.signOutPreview();
    const afterSignOut = makeHarness({ local, session });
    assert.equal(afterSignOut.ctrl.mode, 'free');
  });

  it('restores solved Daily state and exact final puck positions immediately on reload', () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();
    const first = makeHarness({ local, session });
    first.ctrl.openDailyTier('easy');
    first.ctrl.signInPreview('google', 'MikeInTheNorth');

    // Solve all 3 daily tiers so reload stays on Hard (solved)
    for (const tier of ['easy', 'medium', 'hard'] as const) {
      first.ctrl.openDailyTier(tier);
      first.ctrl.startDailyAttempt();
      for (const mv of first.ctrl.board.optimalMoves) {
        first.ctrl.slide(mv.puck, mv.dir);
      }
      assert.equal(first.ctrl.solved, true);
    }
    const hardFinalPositions = [...first.ctrl.positions];

    // Reload BEFORE Firebase Auth resolves: should ALREADY be solved with exact final puck positions
    const reloaded = makeHarness({ local, session });
    assert.equal(reloaded.ctrl.mode, 'daily');
    assert.equal(reloaded.ctrl.tier, 'hard');
    assert.equal(reloaded.ctrl.solved, true);
    assert.deepEqual(reloaded.ctrl.positions, hardFinalPositions);

    // Once Firebase Auth resolves, state stays identical with zero jump
    reloaded.ctrl.signInPreview('google', 'MikeInTheNorth');
    assert.equal(reloaded.ctrl.solved, true);
    assert.deepEqual(reloaded.ctrl.positions, hardFinalPositions);
  });

  it('holds Daily timer at 0:00 until Click-to-Start, and resumes live timer across refresh', () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();
    let clock = 1_700_000_000_000;
    const makeAt = () => {
      const store = new DailyStore('yarp', { storage: local, now: () => clock });
      return new YarpController({
        dateKey: '2026-12-24',
        store,
        localStorage: local,
        sessionStorage: session,
        now: () => clock,
      });
    };

    const ctrl = makeAt();
    ctrl.openDailyTier('medium');
    ctrl.signInPreview('google', 'MikeInTheNorth');
    assert.equal(ctrl.dailyPendingStart, true);

    // Waiting 45 seconds before clicking Start keeps timer frozen at 0:00 and blocks moves
    clock += 45_000;
    assert.equal(ctrl.tickElapsed(), 0);
    const mv = ctrl.board.optimalMoves[0];
    assert.equal(ctrl.slide(mv.puck, mv.dir).moved, false);

    // Clicking Start unlocks board and begins timer from now (0:00)
    assert.equal(ctrl.startDailyAttempt(), true);
    assert.equal(ctrl.dailyPendingStart, false);
    assert.equal(ctrl.tickElapsed(), 0);

    // 18 seconds pass, then player reloads mid-attempt -> resumes straight into live timer (no overlay reset!)
    clock += 18_000;
    assert.equal(ctrl.tickElapsed(), 18);

    const reloaded = makeAt();
    reloaded.openDailyTier('medium');
    reloaded.signInPreview('google', 'MikeInTheNorth');
    assert.equal(reloaded.dailyPendingStart, false);
    assert.equal(reloaded.tickElapsed(), 18);
    assert.equal(reloaded.slide(mv.puck, mv.dir).moved, true);
  });
});
