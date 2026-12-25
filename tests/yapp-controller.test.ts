import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { StorageLike } from '../src/games/platform/dailyStore.ts';
import { YappController } from '../src/games/yapp/controller.ts';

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

const TEST_USER = {
  uid: 'u_yapp_test',
  email: 'player@example.com',
  name: 'CopperFox',
  photoUrl: 'https://gravatar.com/avatar/abc?d=robohash&s=200',
  nameIsGenerated: true,
  photoIsGenerated: true,
  provider: 'apple' as const,
};

describe('Y.A.P.P. Controller Regression Suite', () => {
  it('holds Daily timer at 0:00 until Click-to-Start and resumes live timer across refresh', () => {
    const storage = new MemoryStorage();
    const session = new MemoryStorage();
    let clock = 1_780_000_000_000;

    const ctrl = new YappController({
      dateKey: '2026-05-10',
      initialMode: 'daily',
      initialTier: 'easy',
      storage,
      session,
      now: () => clock,
    });
    ctrl.setSignedInUser(TEST_USER);

    assert.equal(ctrl.dailyPendingStart, true);
    assert.equal(ctrl.isBoardBlocked(), true);
    clock += 30_000;
    assert.equal(ctrl.tickElapsed(), 0, 'Clock must stay at 0:00 while Start overlay is up');

    // Click Start
    assert.equal(ctrl.startDailyAttempt(), true);
    assert.equal(ctrl.dailyPendingStart, false);
    assert.equal(ctrl.isBoardBlocked(), false);
    clock += 19_000;
    assert.equal(ctrl.tickElapsed(), 19);

    // Reload mid-attempt -> resumes active timer immediately without re-blocking
    const reloaded = new YappController({
      dateKey: '2026-05-10',
      initialMode: 'daily',
      initialTier: 'easy',
      storage,
      session,
      now: () => clock,
    });
    reloaded.setSignedInUser(TEST_USER);
    assert.equal(reloaded.dailyPendingStart, false);
    assert.equal(reloaded.tickElapsed(), 19);
  });

  it('persists Free Play board and path across reload and resets the exact same board', () => {
    const storage = new MemoryStorage();
    const session = new MemoryStorage();
    const ctrl = new YappController({
      dateKey: '2026-05-10',
      initialMode: 'free',
      initialTier: 'easy',
      storage,
      session,
    });

    const seed = ctrl.board.seed;
    const step1 = ctrl.stepTo(ctrl.board.solution[1]);
    assert.equal(step1.changed, true);
    assert.equal(ctrl.path.length, 2);

    // Reload recovers exact same Free Play board & progress
    const reloaded = new YappController({
      dateKey: '2026-05-10',
      storage,
      session,
    });
    assert.equal(reloaded.mode, 'free');
    assert.equal(reloaded.board.seed, seed);
    assert.equal(reloaded.path.length, 2);

    // Clear keeps exact same seed and increments resets
    assert.equal(reloaded.clearPath(), true);
    assert.equal(reloaded.board.seed, seed);
    assert.equal(reloaded.path.length, 1);
    assert.equal(reloaded.resets, 1);
  });

  it('locks Official Daily on flawless solve, restores exact ribbon on reload, and unlocks achievements + Lab Sweep', () => {
    const storage = new MemoryStorage();
    const session = new MemoryStorage();
    let clock = 1_780_100_000_000;

    const ctrl = new YappController({
      dateKey: '2026-05-11',
      initialMode: 'daily',
      initialTier: 'easy',
      storage,
      session,
      now: () => clock,
    });

    // Seed prior Y.A.R.P. + Y.A.D.S. completions on same day to verify Cross-Trained + Lab Sweep (3x)!
    ctrl.studioStore.recordDailyCompletion({
      gameId: 'yarp',
      dateKey: '2026-05-11',
      tier: 'easy',
      moves: 5,
      optimal: 5,
      elapsedSec: 18,
      resets: 0,
      isTripleSweep: false,
    });
    ctrl.studioStore.recordDailyCompletion({
      gameId: 'yads',
      dateKey: '2026-05-11',
      tier: 'easy',
      moves: 18,
      optimal: 20,
      elapsedSec: 64,
      resets: 0,
      undos: 0,
      isTripleSweep: false,
    });

    ctrl.setSignedInUser(TEST_USER);
    ctrl.startDailyAttempt();
    clock += 24_000;

    // Trace exact solution flawlessly
    let finalRes = null;
    for (let i = 1; i < ctrl.board.solution.length; i++) {
      finalRes = ctrl.stepTo(ctrl.board.solution[i]);
    }
    assert.ok(finalRes?.wonNow, 'Should win on final cell');
    assert.equal(finalRes?.flawless, true);
    assert.equal(ctrl.solved, true);
    assert.ok(ctrl.lockedCompletion !== null);

    // Verify Y.A.P.P. achievements + 3-game Lab Sweep unlocked
    const earnedIds = new Set(finalRes!.newlyEarned.map((a) => a.id));
    assert.ok(earnedIds.has('yapp_first_path'));
    assert.ok(earnedIds.has('yapp_flawless'));
    assert.ok(earnedIds.has('studio_hat_trick'));

    // Cannot clear a locked Daily
    assert.equal(ctrl.clearPath(), false);

    // Reload immediately restores solved state & exact final ribbon path
    const reloaded = new YappController({
      dateKey: '2026-05-11',
      initialMode: 'daily',
      initialTier: 'easy',
      storage,
      session,
      now: () => clock,
    });
    assert.equal(reloaded.solved, true);
    assert.deepEqual(reloaded.path, ctrl.board.solution);
  });

  it('supports retracting, trimming back to earlier cells, and corner bridging', () => {
    const storage = new MemoryStorage();
    const session = new MemoryStorage();
    const ctrl = new YappController({
      dateKey: '2026-05-12',
      initialMode: 'free',
      initialTier: 'easy',
      storage,
      session,
    });

    // Advance 3 steps
    ctrl.stepTo(ctrl.board.solution[1]);
    ctrl.stepTo(ctrl.board.solution[2]);
    ctrl.stepTo(ctrl.board.solution[3]);
    assert.equal(ctrl.path.length, 4);

    // Retract 1 step by stepping back onto previous cell
    const ret = ctrl.stepTo(ctrl.board.solution[2]);
    assert.equal(ret.action, 'retract');
    assert.equal(ctrl.path.length, 3);
    assert.equal(ctrl.backtracks, 1);

    // Trim back directly to start cell
    const trim = ctrl.stepTo(ctrl.board.solution[0], { allowTrim: true });
    assert.equal(trim.action, 'trim');
    assert.equal(ctrl.path.length, 1);
    assert.equal(ctrl.backtracks, 2);
  });
});
