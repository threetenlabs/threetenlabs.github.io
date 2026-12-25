export type DifficultyTier = 'easy' | 'medium' | 'hard';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface DailyTierCompletion {
  dateKey: string;
  tier: DifficultyTier;
  moves: number;
  optimal: number;
  elapsedSec: number;
  resets: number;
  score: number;
  completedAt: string;
  finalPositions?: [number, number, number, number];
  finalPath?: number[];
}

export interface DailyStats {
  totalSolved: number;
  perfectSolves: number;
  tripleSweeps: number;
  currentStreak: number;
  bestStreak: number;
  lastPlayedDate: string | null;
}

export interface DailyTimerWip {
  dateKey: string;
  tier: DifficultyTier;
  startedAtMs: number;
  resets: number;
}

export class DailyStore {
  private prefix: string;
  private storage: StorageLike | null;
  private now: () => number;

  constructor(
    gameId: string,
    options?: { storage?: StorageLike | null; now?: () => number }
  ) {
    this.prefix = `ttl_${gameId}_v1_`;
    this.storage =
      options && 'storage' in options
        ? (options.storage ?? null)
        : typeof localStorage !== 'undefined'
          ? localStorage
          : null;
    this.now = options?.now ?? (() => Date.now());
  }

  private getJson<T>(key: string, fallback: T): T {
    if (!this.storage) return fallback;
    try {
      const raw = this.storage.getItem(this.prefix + key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  private setJson(key: string, val: unknown): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(this.prefix + key, JSON.stringify(val));
    } catch {
      // ignore quota / private mode
    }
  }

  getCompletion(dateKey: string, tier: DifficultyTier): DailyTierCompletion | null {
    return this.getJson<DailyTierCompletion | null>(`done_${dateKey}_${tier}`, null);
  }

  getDayCompletions(dateKey: string): Record<DifficultyTier, DailyTierCompletion | null> {
    return {
      easy: this.getCompletion(dateKey, 'easy'),
      medium: this.getCompletion(dateKey, 'medium'),
      hard: this.getCompletion(dateKey, 'hard'),
    };
  }

  getWip(dateKey: string, tier: DifficultyTier): DailyTimerWip | null {
    const existing = this.getJson<DailyTimerWip | null>(`wip_${dateKey}_${tier}`, null);
    if (existing && existing.dateKey === dateKey && existing.tier === tier) {
      return existing;
    }
    return null;
  }

  getOrStartWip(dateKey: string, tier: DifficultyTier): DailyTimerWip {
    const existing = this.getWip(dateKey, tier);
    if (existing) return existing;
    const fresh: DailyTimerWip = { dateKey, tier, startedAtMs: this.now(), resets: 0 };
    this.setJson(`wip_${dateKey}_${tier}`, fresh);
    return fresh;
  }

  incrementWipReset(dateKey: string, tier: DifficultyTier): DailyTimerWip {
    const wip = this.getOrStartWip(dateKey, tier);
    wip.resets += 1;
    this.setJson(`wip_${dateKey}_${tier}`, wip);
    return wip;
  }

  saveCompletion(record: DailyTierCompletion): DailyStats {
    // Official Daily locks on the first completion of that date+tier.
    const existing = this.getCompletion(record.dateKey, record.tier);
    if (existing) return this.getStats();

    this.setJson(`done_${record.dateKey}_${record.tier}`, record);
    if (this.storage) {
      this.storage.removeItem(`${this.prefix}wip_${record.dateKey}_${record.tier}`);
    }

    const stats = this.getStats();
    stats.totalSolved += 1;
    if (record.moves === record.optimal) {
      stats.perfectSolves += 1;
    }

    if (stats.lastPlayedDate !== record.dateKey) {
      if (stats.lastPlayedDate && isConsecutiveDate(stats.lastPlayedDate, record.dateKey)) {
        stats.currentStreak += 1;
      } else {
        stats.currentStreak = 1;
      }
      stats.bestStreak = Math.max(stats.bestStreak, stats.currentStreak);
      stats.lastPlayedDate = record.dateKey;
    }

    const day = this.getDayCompletions(record.dateKey);
    if (day.easy && day.medium && day.hard) {
      stats.tripleSweeps += 1;
    }

    this.setJson('stats', stats);
    return stats;
  }

  getStats(): DailyStats {
    return this.getJson<DailyStats>('stats', {
      totalSolved: 0,
      perfectSolves: 0,
      tripleSweeps: 0,
      currentStreak: 0,
      bestStreak: 0,
      lastPlayedDate: null,
    });
  }
}

function isConsecutiveDate(prevKey: string, nextKey: string): boolean {
  const [py, pm, pd] = prevKey.split('-').map(Number);
  const [ny, nm, nd] = nextKey.split('-').map(Number);
  const diffDays = Math.round((Date.UTC(ny, nm - 1, nd) - Date.UTC(py, pm - 1, pd)) / 86400000);
  return diffDays === 1;
}
