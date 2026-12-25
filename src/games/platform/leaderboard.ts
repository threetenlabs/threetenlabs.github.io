import type { DailyTierCompletion, DifficultyTier } from './dailyStore.ts';
import { formatElapsed } from './dailyClock.ts';
import { hashSeed, mulberry32 } from './rng.ts';

export interface LeaderboardEntry {
  rank: number;
  displayName: string;
  avatar?: string;
  score: number;
  detail: string;
  isCurrentUser?: boolean;
  isCreator?: boolean;
  perfect?: boolean;
}

export interface LeaderboardAdapter {
  readonly isLiveBackend: boolean;
  getPlayerName(): string;
  setPlayerName(name: string): void;
  getDailyEntries(params: {
    gameId: string;
    dateKey: string;
    tier: DifficultyTier;
    optimalMoves: number;
    playerRecord: DailyTierCompletion | null;
  }): LeaderboardEntry[];
}

const NAME_KEY = 'ttl_player_handle_v1';

const PREVIEW_REGULARS = [
  { name: 'Helf', isCreator: true },
  { name: 'RyanS', isCreator: true },
  { name: 'ClaraM', isCreator: false },
  { name: 'BramK', isCreator: false },
  { name: 'TessaW', isCreator: false },
  { name: 'NolanP', isCreator: false },
  { name: 'JulesR', isCreator: false },
];

/**
 * Local preview implementation matching Y.A.S.S.'s leaderboard card anatomy
 * (rank, handle, Creator pill, score, and time/moves detail).
 * Drop-in seam for Firebase Auth (shared Y.A.S.S. users/{uid}) + /puzzleLeaderboards/.
 */
export class LocalPreviewLeaderboardAdapter implements LeaderboardAdapter {
  readonly isLiveBackend = false;

  getPlayerName(): string {
    if (typeof localStorage === 'undefined') return 'You';
    return localStorage.getItem(NAME_KEY) || 'You';
  }

  setPlayerName(name: string): void {
    if (typeof localStorage === 'undefined') return;
    const clean = name.trim().slice(0, 16) || 'You';
    localStorage.setItem(NAME_KEY, clean);
  }

  getDailyEntries(params: {
    gameId: string;
    dateKey: string;
    tier: DifficultyTier;
    optimalMoves: number;
    playerRecord: DailyTierCompletion | null;
  }): LeaderboardEntry[] {
    const rng = mulberry32(hashSeed(`${params.gameId}::lb::${params.dateKey}::${params.tier}`));
    const baseSec = params.tier === 'easy' ? 24 : params.tier === 'medium' ? 46 : 78;

    const raw: Array<Omit<LeaderboardEntry, 'rank'>> = PREVIEW_REGULARS.map((reg, idx) => {
      const overOpt = idx === 0 ? 0 : idx <= 2 ? (rng() < 0.6 ? 0 : 1) : Math.floor(rng() * 3) + 1;
      const moves = params.optimalMoves + overOpt;
      const sec = Math.max(8, Math.round(baseSec * (0.65 + idx * 0.14 + rng() * 0.25)));
      const score = computePreviewScore(moves, params.optimalMoves, sec, params.tier);
      return {
        displayName: reg.name,
        score,
        detail: `${moves} moves · ${formatElapsed(sec)}${overOpt === 0 ? ' · Optimal' : ''}`,
        isCreator: reg.isCreator,
        perfect: overOpt === 0,
      };
    });

    if (params.playerRecord) {
      const rec = params.playerRecord;
      const over = rec.moves - rec.optimal;
      raw.push({
        displayName: this.getPlayerName(),
        score: rec.score,
        detail: `${rec.moves} moves · ${formatElapsed(rec.elapsedSec)}${over === 0 ? ' · Optimal' : ''}`,
        isCurrentUser: true,
        perfect: over === 0,
      });
    }

    raw.sort((a, b) => b.score - a.score);
    return raw.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  }
}

function computePreviewScore(
  moves: number,
  optimal: number,
  elapsedSec: number,
  tier: DifficultyTier
): number {
  const tierMult = tier === 'easy' ? 1 : tier === 'medium' ? 1.5 : 2;
  const over = Math.max(0, moves - optimal);
  const moveBonus = Math.round(5000 * Math.exp(-over * 0.32));
  const timeDecay = tier === 'easy' ? 90 : tier === 'medium' ? 160 : 260;
  const timeBonus = Math.round(3000 * Math.exp(-elapsedSec / timeDecay));
  return Math.round((4000 + moveBonus + timeBonus) * tierMult);
}
