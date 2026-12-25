import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { StudioProfileStore } from '../src/games/platform/achievements.ts';
import { DailyStore, type StorageLike } from '../src/games/platform/dailyStore.ts';
import { YadsController } from '../src/games/yads/controller.ts';
import { getYadsDailySeed } from '../src/games/yads/engine.ts';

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
  const store = new DailyStore('yads', { storage: local, now: () => clock });
  const studio = new StudioProfileStore({ storage: local, now: () => clock });
  const ctrl = new YadsController({
    dateKey: overrides?.dateKey ?? '2026-12-25',
    store,
    studio,
    localStorage: local,
    sessionStorage: session,
    sharedSeed: overrides?.sharedSeed ?? null,
    sharedTier: overrides?.sharedTier ?? null,
    now: () => clock,
    seedFactory: () => `YADS-FREE-${seedCounter++}`,
  });
  return {
    ctrl,
    local,
    session,
    store,
    studio,
    advanceSec: (s: number) => {
      clock += s * 1000;
    },
  };
}

describe('Y.A.D.S. Controller Regression Suite', () => {
  it('persists Free Play deal across reloads and restarts the exact same deal', () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();
    const first = makeHarness({ local, session });
    assert.equal(first.ctrl.mode, 'free');
    const seed = first.ctrl.deal.seed;

    // Move top card from col 0 to free slot 0
    const res = first.ctrl.performAction({ t: 'c2f', from: 0, slot: 0 });
    assert.equal(res.moved, true);
    assert.equal(first.ctrl.moveLog.length, 1);

    // Undo restores state and increments undo counter
    assert.equal(first.ctrl.undo(), true);
    assert.equal(first.ctrl.undos, 1);
    assert.equal(first.ctrl.moveLog.length, 0);

    // Move again then restart same deal -> seed unchanged, resets incremented
    first.ctrl.performAction({ t: 'c2f', from: 0, slot: 0 });
    assert.equal(first.ctrl.restartSameDeal(), true);
    assert.equal(first.ctrl.deal.seed, seed);
    assert.equal(first.ctrl.resets, 1);

    // Reloading preserves exact Free Play seed via sessionStorage
    const reloaded = makeHarness({ local, session });
    assert.equal(reloaded.ctrl.mode, 'free');
    assert.equal(reloaded.ctrl.deal.seed, seed);
  });

  it('holds Daily timer at 0:00 until Click-to-Start and resumes live timer across refresh', () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();
    let clock = 1_700_000_000_000;
    const makeAt = () => {
      const store = new DailyStore('yads', { storage: local, now: () => clock });
      return new YadsController({
        dateKey: '2026-12-25',
        store,
        localStorage: local,
        sessionStorage: session,
        now: () => clock,
      });
    };

    const ctrl = makeAt();
    ctrl.openDailyTier('easy');
    ctrl.signInPreview('google', 'MikeInTheNorth');
    assert.equal(ctrl.dailyPendingStart, true);
    assert.equal(ctrl.deal.seed, getYadsDailySeed('2026-12-25'));

    // Waiting 30s before clicking Start keeps timer at 0 and blocks moves
    clock += 30_000;
    assert.equal(ctrl.tickElapsed(), 0);
    assert.equal(ctrl.performAction({ t: 'c2f', from: 0, slot: 0 }).moved, false);

    // Clicking Start begins timer from 0 and unlocks moves
    assert.equal(ctrl.startDailyAttempt(), true);
    assert.equal(ctrl.dailyPendingStart, false);
    assert.equal(ctrl.tickElapsed(), 0);

    clock += 21_000;
    assert.equal(ctrl.tickElapsed(), 21);

    // Refreshing mid-attempt resumes live clock with no overlay reset
    const reloaded = makeAt();
    reloaded.openDailyTier('easy');
    reloaded.signInPreview('google', 'MikeInTheNorth');
    assert.equal(reloaded.dailyPendingStart, false);
    assert.equal(reloaded.tickElapsed(), 21);
    assert.equal(reloaded.performAction({ t: 'c2f', from: 0, slot: 0 }).moved, true);
  });

  it('awards Y.A.D.S. achievements and unlocks Cross-Trained when paired with Y.A.R.P.', () => {
    const local = new MemoryStorage();
    const studio = new StudioProfileStore({ storage: local });

    // Simulate completing Y.A.R.P. earlier today
    studio.recordDailyCompletion({
      gameId: 'yarp',
      dateKey: '2026-12-25',
      tier: 'easy',
      moves: 4,
      optimal: 4,
      elapsedSec: 18,
      resets: 0,
      isTripleSweep: false,
    });

    // Now complete Y.A.D.S. Hard clean & under par in 95s -> should unlock YADS badges + Cross-Trained!
    const { newlyEarned } = studio.recordDailyCompletion({
      gameId: 'yads',
      dateKey: '2026-12-25',
      tier: 'hard',
      moves: 48,
      optimal: 52,
      elapsedSec: 95,
      resets: 0,
      undos: 0,
      isTripleSweep: true,
    });
    const ids = new Set(newlyEarned.map((a) => a.id));
    assert.ok(ids.has('yads_first_seal'));
    assert.ok(ids.has('yads_under_par'));
    assert.ok(ids.has('yads_clean_table'));
    assert.ok(ids.has('yads_speed_clear'));
    assert.ok(ids.has('yads_dragon_tamer'));
    assert.ok(ids.has('yads_triple_sweep'));
    assert.ok(ids.has('studio_polymath'), 'Should unlock Cross-Trained (2x) studio badge');
  });

  it('supports deferred step-by-step auto-collect with exact parity and double-click Dragon Lock', () => {
    const { ctrl } = makeHarness();
    // Craft a clean board where double-clicking a ready Red Dragon locks all 4,
    // then deferred stepAutoCollect glides Crimson 9 up to win cleanly.
    ctrl.state = {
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

    const out = ctrl.quickMoveFromColumn(0, 0, { deferAutoCollect: true });
    assert.equal(out.moved, true);
    assert.equal(out.lockedDragon, 'red');
    assert.equal(ctrl.state.lockedDragons.red, true);
    // Crimson 9 has not vanished yet — waiting for choreographed stepAutoCollect!
    assert.equal(out.wonNow, false);
    assert.equal(ctrl.state.foundations.crimson, 8);
    assert.equal(ctrl.peekNextAutoCollect()?.toFoundation, 'crimson');

    const step = ctrl.stepAutoCollect();
    assert.equal(step.step?.toFoundation, 'crimson');
    assert.equal(step.step?.card.kind, 'num');
    assert.equal(ctrl.state.foundations.crimson, 9);
    assert.equal(step.wonNow, true);
    assert.equal(ctrl.solved, true);
  });

  it('keeps Free Play table untouched (no premature auto-collect) and clock at 0:00 until Move 1', () => {
    const { ctrl, advanceSec } = makeHarness();
    assert.equal(ctrl.mode, 'free');

    // Foundations start completely empty even if a Lotus or 1 sits at the bottom of a column
    assert.equal(ctrl.state.flowerCollected, false);
    assert.equal(ctrl.state.foundations.crimson, 0);
    assert.equal(ctrl.state.foundations.jade, 0);
    assert.equal(ctrl.state.foundations.ink, 0);

    // Clock stays cleanly at 0:00 before the player makes their first move
    advanceSec(45);
    assert.equal(ctrl.tickElapsed(), 0);

    // First move starts the clock
    const colIdx = ctrl.state.columns.findIndex((c) => c.length > 0);
    const out = ctrl.performAction({ t: 'c2f', from: colIdx, slot: 0 });
    assert.equal(out.moved, true);
    advanceSec(12);
    assert.equal(ctrl.tickElapsed(), 12);
  });
});
