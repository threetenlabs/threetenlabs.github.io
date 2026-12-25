import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS,
  renderAchievementTokenSvg,
  StudioProfileStore,
} from '../src/games/platform/achievements.ts';
import type { StorageLike } from '../src/games/platform/dailyStore.ts';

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

describe('Three Ten Labs Achievements & Studio Streaks', () => {
  it('awards Y.A.R.P. achievements on optimal Hard solve without duplicate awards', () => {
    const store = new StudioProfileStore({ storage: new MemoryStorage() });
    const first = store.recordDailyCompletion({
      gameId: 'yarp',
      dateKey: '2026-12-25',
      tier: 'hard',
      moves: 8,
      optimal: 8,
      elapsedSec: 45,
      resets: 0,
      isTripleSweep: true,
    });
    const ids = first.newlyEarned.map((a) => a.id);
    assert.ok(ids.includes('yarp_first_bank'));
    assert.ok(ids.includes('yarp_optimal'));
    assert.ok(ids.includes('yarp_clean_run'));
    assert.ok(ids.includes('yarp_hard_clear'));
    assert.ok(ids.includes('yarp_hard_optimal'));
    assert.ok(ids.includes('yarp_triple_sweep'));

    // Repeating an event never double-awards already earned achievements
    const second = store.recordDailyCompletion({
      gameId: 'yarp',
      dateKey: '2026-12-25',
      tier: 'easy',
      moves: 4,
      optimal: 4,
      elapsedSec: 12,
      resets: 0,
      isTripleSweep: true,
    });
    assert.equal(second.newlyEarned.length, 0);
  });

  it('tracks cross-game Three Ten streaks and awards Cross-Trained when 2 games complete on one day', () => {
    const store = new StudioProfileStore({ storage: new MemoryStorage() });

    store.recordDailyCompletion({
      gameId: 'yarp',
      dateKey: '2026-12-25',
      tier: 'easy',
      moves: 5,
      optimal: 4,
      elapsedSec: 30,
      resets: 1,
      isTripleSweep: false,
    });

    // Second game on same day unlocks studio_polymath!
    const sameDay = store.recordDailyCompletion({
      gameId: 'yads',
      dateKey: '2026-12-25',
      tier: 'easy',
      moves: 40,
      optimal: 40,
      elapsedSec: 90,
      resets: 0,
      isTripleSweep: false,
    });
    assert.ok(sameDay.newlyEarned.some((a) => a.id === 'studio_polymath'));
    assert.equal(sameDay.state.currentStreak, 1);

    // Consecutive days 2 & 3 unlock studio_streak_3
    store.recordDailyCompletion({
      gameId: 'yarp',
      dateKey: '2026-12-26',
      tier: 'easy',
      moves: 5,
      optimal: 5,
      elapsedSec: 20,
      resets: 0,
      isTripleSweep: false,
    });
    const day3 = store.recordDailyCompletion({
      gameId: 'yapp',
      dateKey: '2026-12-27',
      tier: 'easy',
      moves: 25,
      optimal: 25,
      elapsedSec: 35,
      resets: 0,
      isTripleSweep: false,
    });
    assert.equal(day3.state.currentStreak, 3);
    assert.ok(day3.newlyEarned.some((a) => a.id === 'studio_streak_3'));
  });

  it('renders valid SVG tokens for all catalog achievements in earned and locked states', () => {
    for (const def of ACHIEVEMENTS) {
      const earnedSvg = renderAchievementTokenSvg(def, true);
      const lockedSvg = renderAchievementTokenSvg(def, false);
      assert.ok(earnedSvg.includes('<svg') && earnedSvg.includes('#f4efe4'));
      assert.ok(lockedSvg.includes('grayscale(1)'));
    }
  });
});
