import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decideDailyRollover } from '../src/games/platform/dailyRollover.ts';

describe('Daily Eastern Midnight Rollover Guard', () => {
  it('returns none when dateKey has not changed', () => {
    const res = decideDailyRollover({
      mountedDateKey: '2026-12-25',
      currentDateKey: '2026-12-25',
      isMidAttempt: false,
    });
    assert.equal(res.action, 'none');
  });

  it('auto-reloads when waking up on a new day while idle or already solved', () => {
    const res = decideDailyRollover({
      mountedDateKey: '2026-12-25',
      currentDateKey: '2026-12-26',
      isMidAttempt: false,
    });
    assert.equal(res.action, 'reload');
    if (res.action === 'reload') {
      assert.equal(res.newDateKey, '2026-12-26');
      assert.ok(res.newPuzzleNumber > 0);
    }
  });

  it('shows non-intrusive refresh banner when crossing midnight mid-puzzle', () => {
    const res = decideDailyRollover({
      mountedDateKey: '2026-12-25',
      currentDateKey: '2026-12-26',
      isMidAttempt: true,
    });
    assert.equal(res.action, 'banner');
    if (res.action === 'banner') {
      assert.equal(res.newDateKey, '2026-12-26');
    }
  });
});
