import type { DifficultyTier, StorageLike } from './dailyStore.ts';

export type AchievementCategory = 'playful' | 'difficulty' | 'milestone' | 'skill' | 'daily';

export interface AchievementDef {
  id: string;
  scope: 'studio' | 'yarp' | 'yads' | 'yapp';
  name: string;
  category: AchievementCategory;
  criteria: string;
  flavor: string;
  motif:
    | 'target'
    | 'star'
    | 'triple'
    | 'flame'
    | 'grid'
    | 'bolt'
    | 'shield'
    | 'crown'
    | 'compass'
    | 'tally'
    | 'dragon'
    | 'lotus'
    | 'path';
  cartouche?: string;
}

export interface DailyCompletionEvent {
  gameId: 'yarp' | 'yads' | 'yapp';
  dateKey: string;
  tier: DifficultyTier;
  moves: number;
  optimal: number;
  elapsedSec: number;
  resets: number;
  undos?: number;
  isTripleSweep: boolean;
}

export interface StudioState {
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  totalDailies: number;
  gamesByDate: Record<string, string[]>;
  earnedIds: Record<string, string>; // achievementId -> ISO timestamp
}

/**
 * Exact vintage-engraving palette from yass/docs/achievements.yaml so every
 * Three Ten Labs web game shares the same banknote trophy cabinet visual system.
 */
export const ACHIEVEMENT_INKS: Record<AchievementCategory, string> = {
  playful: '#2e2a55',
  difficulty: '#8c2232',
  milestone: '#2d6189',
  skill: '#387659',
  daily: '#b08232',
};

export const ACHIEVEMENTS: ReadonlyArray<AchievementDef> = [
  // Y.A.R.P. specific
  {
    id: 'yarp_first_bank',
    scope: 'yarp',
    name: 'First Ricochet',
    category: 'milestone',
    criteria: 'Complete your first Y.A.R.P. Daily puzzle.',
    flavor: 'Off the wall and right on target.',
    motif: 'target',
    cartouche: 'I',
  },
  {
    id: 'yarp_optimal',
    scope: 'yarp',
    name: 'Dead Reckoning',
    category: 'skill',
    criteria: 'Solve any Y.A.R.P. Daily in the exact optimal moves.',
    flavor: 'Not a single wasted slide.',
    motif: 'star',
  },
  {
    id: 'yarp_clean_run',
    scope: 'yarp',
    name: 'Measured Twice',
    category: 'skill',
    criteria: 'Solve a Y.A.R.P. Daily with zero resets.',
    flavor: 'Looked ahead before touching a puck.',
    motif: 'compass',
  },
  {
    id: 'yarp_hard_clear',
    scope: 'yarp',
    name: 'Heavy Machinery',
    category: 'difficulty',
    criteria: 'Complete a Hard Y.A.R.P. Daily puzzle.',
    flavor: 'Four pucks, zero panic.',
    motif: 'shield',
    cartouche: 'H',
  },
  {
    id: 'yarp_hard_optimal',
    scope: 'yarp',
    name: 'Blueprint Perfect',
    category: 'difficulty',
    criteria: 'Solve a Hard Y.A.R.P. Daily in the exact optimal moves.',
    flavor: 'Saw the whole line before move one.',
    motif: 'crown',
    cartouche: '★',
  },
  {
    id: 'yarp_triple_sweep',
    scope: 'yarp',
    name: 'Triple Ricochet',
    category: 'daily',
    criteria: 'Complete Easy, Medium, and Hard Y.A.R.P. Dailies on the same day.',
    flavor: 'Three for three before midnight Eastern.',
    motif: 'triple',
    cartouche: '3/3',
  },
  // Y.A.D.S. specific
  {
    id: 'yads_first_seal',
    scope: 'yads',
    name: 'First Seal',
    category: 'milestone',
    criteria: 'Complete your first Y.A.D.S. Daily deal.',
    flavor: 'The dragons bow to a steady hand.',
    motif: 'lotus',
    cartouche: 'I',
  },
  {
    id: 'yads_under_par',
    scope: 'yads',
    name: 'Master of the Table',
    category: 'skill',
    criteria: 'Clear any Y.A.D.S. Daily deal at or under par moves.',
    flavor: 'Every tile placed with intent.',
    motif: 'star',
  },
  {
    id: 'yads_clean_table',
    scope: 'yads',
    name: 'No Takebacks',
    category: 'skill',
    criteria: 'Win a Y.A.D.S. Daily with zero undos and zero restarts.',
    flavor: 'Read the whole tableau before drawing.',
    motif: 'compass',
  },
  {
    id: 'yads_speed_clear',
    scope: 'yads',
    name: 'Swift Jade',
    category: 'playful',
    criteria: 'Win a Medium or Hard Y.A.D.S. Daily in under 2 minutes.',
    flavor: 'Tiles clicking like rain on stone.',
    motif: 'bolt',
    cartouche: '2M',
  },
  {
    id: 'yads_dragon_tamer',
    scope: 'yads',
    name: 'Dragon Tamer',
    category: 'difficulty',
    criteria: 'Complete a Hard (3-Dragon) Y.A.D.S. Daily deal.',
    flavor: 'All three imperial seals locked away.',
    motif: 'dragon',
    cartouche: '3🐉',
  },
  {
    id: 'yads_triple_sweep',
    scope: 'yads',
    name: 'Imperial Sweep',
    category: 'daily',
    criteria: 'Complete Easy, Medium, and Hard Y.A.D.S. Dailies on the same day.',
    flavor: 'Cleared every table before midnight Eastern.',
    motif: 'crown',
    cartouche: '3/3',
  },
  // Y.A.P.P. specific
  {
    id: 'yapp_first_path',
    scope: 'yapp',
    name: 'First Circuit',
    category: 'milestone',
    criteria: 'Complete your first Y.A.P.P. Daily puzzle.',
    flavor: 'One unbroken trace from start to finish.',
    motif: 'path',
    cartouche: 'I',
  },
  {
    id: 'yapp_flawless',
    scope: 'yapp',
    name: 'Single Stroke',
    category: 'skill',
    criteria: 'Solve any Y.A.P.P. Daily with zero backtracks and zero resets.',
    flavor: 'Never lifted the pen once.',
    motif: 'star',
  },
  {
    id: 'yapp_speed_run',
    scope: 'yapp',
    name: 'Live Wire',
    category: 'playful',
    criteria: 'Complete a Medium or Hard Y.A.P.P. Daily in under 60 seconds.',
    flavor: 'Current finds the path of least resistance.',
    motif: 'bolt',
    cartouche: '1M',
  },
  {
    id: 'yapp_hard_clear',
    scope: 'yapp',
    name: 'Master Drafter',
    category: 'difficulty',
    criteria: 'Complete a Hard (7×7) Y.A.P.P. Daily puzzle.',
    flavor: 'Forty-nine squares, ten waypoints, one line.',
    motif: 'shield',
    cartouche: '7×7',
  },
  {
    id: 'yapp_hard_flawless',
    scope: 'yapp',
    name: 'Copper Perfection',
    category: 'difficulty',
    criteria: 'Solve a Hard (7×7) Y.A.P.P. Daily with zero backtracks and zero resets.',
    flavor: 'Traced the entire blueprint in your head first.',
    motif: 'crown',
    cartouche: '★',
  },
  {
    id: 'yapp_triple_sweep',
    scope: 'yapp',
    name: 'Full Circuit',
    category: 'daily',
    criteria: 'Complete Easy, Medium, and Hard Y.A.P.P. Dailies on the same day.',
    flavor: 'Closed all three loops before midnight Eastern.',
    motif: 'triple',
    cartouche: '3/3',
  },
  // Cross-game Three Ten Studio achievements
  {
    id: 'studio_streak_3',
    scope: 'studio',
    name: 'Warming Up',
    category: 'daily',
    criteria: 'Reach a 3-day Three Ten Labs Daily streak across any games.',
    flavor: 'A morning ritual starts taking shape.',
    motif: 'flame',
    cartouche: '3D',
  },
  {
    id: 'studio_streak_7',
    scope: 'studio',
    name: 'Lab Regular',
    category: 'daily',
    criteria: 'Reach a 7-day Three Ten Labs Daily streak across any games.',
    flavor: 'Your bench in the lab stays warm.',
    motif: 'flame',
    cartouche: '7D',
  },
  {
    id: 'studio_polymath',
    scope: 'studio',
    name: 'Cross-Trained',
    category: 'playful',
    criteria: 'Complete a Daily in 2 different Three Ten games on the same day.',
    flavor: 'More than one cartridge in the slot.',
    motif: 'grid',
    cartouche: '2×',
  },
  {
    id: 'studio_hat_trick',
    scope: 'studio',
    name: 'Lab Sweep',
    category: 'daily',
    criteria: 'Complete a Daily in 3 different Three Ten web games on the same day.',
    flavor: 'Ricochet, dragons, and circuits — all in one day.',
    motif: 'crown',
    cartouche: '3×',
  },
  {
    id: 'studio_10_dailies',
    scope: 'studio',
    name: 'Double Digits',
    category: 'milestone',
    criteria: 'Complete 10 Daily puzzles across Three Ten Labs games.',
    flavor: 'Ten clean solves on the ledger.',
    motif: 'tally',
    cartouche: '10',
  },
];

export const ACHIEVEMENT_BY_ID: Record<string, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a])
);

export function getAchievementsForGame(gameId: 'yarp' | 'yads' | 'yapp'): AchievementDef[] {
  return ACHIEVEMENTS.filter((a) => a.scope === gameId || a.scope === 'studio');
}

const MOTIF_PATHS: Record<AchievementDef['motif'], string> = {
  target: `<circle cx="100" cy="96" r="32" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="100" cy="96" r="16" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="100" cy="96" r="6" fill="currentColor"/><path d="M100 52V66M100 126V140M56 96H70M130 96H144" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`,
  star: `<path d="M100 54L112 82L142 85L119 105L126 135L100 119L74 135L81 105L58 85L88 82Z" fill="currentColor"/>`,
  triple: `<circle cx="72" cy="108" r="14" fill="currentColor"/><circle cx="100" cy="74" r="14" fill="currentColor"/><circle cx="128" cy="108" r="14" fill="currentColor"/><path d="M72 108L100 74L128 108" fill="none" stroke="currentColor" stroke-width="4"/>`,
  flame: `<path d="M100 52C100 52 130 78 130 105C130 122 117 136 100 136C83 136 70 122 70 105C70 92 78 80 86 72C86 84 93 88 96 86C94 72 100 52 100 52Z" fill="currentColor"/>`,
  grid: `<rect x="64" y="60" width="30" height="30" rx="4" fill="currentColor"/><rect x="106" y="60" width="30" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="5"/><rect x="64" y="102" width="30" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="5"/><rect x="106" y="102" width="30" height="30" rx="4" fill="currentColor"/>`,
  bolt: `<path d="M108 52L68 102H98L90 140L132 88H102L108 52Z" fill="currentColor"/>`,
  shield: `<path d="M100 54L134 66V98C134 118 119 132 100 140C81 132 66 118 66 98V66L100 54Z" fill="none" stroke="currentColor" stroke-width="6"/><path d="M100 68L120 75V97C120 110 111 120 100 126C89 120 80 110 80 97V75L100 68Z" fill="currentColor"/>`,
  crown: `<path d="M62 124L70 76L92 98L100 64L108 98L130 76L138 124H62Z" fill="currentColor"/><rect x="62" y="129" width="76" height="8" rx="3" fill="currentColor"/>`,
  compass: `<circle cx="100" cy="96" r="34" fill="none" stroke="currentColor" stroke-width="5"/><polygon points="100,64 111,96 100,104 89,96" fill="currentColor"/><polygon points="100,128 111,96 100,88 89,96" fill="none" stroke="currentColor" stroke-width="3.5"/>`,
  tally: `<path d="M72 64V128M90 64V128M108 64V128M126 64V128M62 114L138 78" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`,
  dragon: `<path d="M100 52C118 52 132 66 132 84C132 96 123 105 112 108C124 114 130 124 126 136C116 130 107 127 100 127C93 127 84 130 74 136C70 124 76 114 88 108C77 105 68 96 68 84C68 66 82 52 100 52Z" fill="none" stroke="currentColor" stroke-width="5.5"/><circle cx="88" cy="82" r="5" fill="currentColor"/><circle cx="112" cy="82" r="5" fill="currentColor"/><path d="M84 100Q100 110 116 100" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>`,
  lotus: `<path d="M100 54C112 72 116 90 100 114C84 90 88 72 100 54Z" fill="currentColor"/><path d="M100 114C116 96 132 88 142 94C132 112 118 122 100 122C82 122 68 112 58 94C68 88 84 96 100 114Z" fill="none" stroke="currentColor" stroke-width="5"/><path d="M74 130H126" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`,
  path: `<path d="M68 124V72H100V124H132V72" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="68" cy="124" r="10" fill="currentColor"/><circle cx="100" cy="98" r="8" fill="#f4efe4" stroke="currentColor" stroke-width="5"/><circle cx="132" cy="72" r="10" fill="currentColor"/>`,
};

/**
 * Renders a circular vintage-engraving token matching yass/docs/achievements.yaml:
 * bone paper #f4efe4, category ink rim & silhouette, grayscale 50% opacity when locked.
 */
export function renderAchievementTokenSvg(def: AchievementDef, earned: boolean, size = 56): string {
  const ink = ACHIEVEMENT_INKS[def.category];
  const style = earned
    ? `color:${ink};`
    : `color:${ink};filter:grayscale(1);opacity:0.46;`;
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 200 200" style="${style}" aria-hidden="true">
      <circle cx="100" cy="100" r="95" fill="${ink}"/>
      <circle cx="100" cy="100" r="88" fill="none" stroke="#f4efe4" stroke-width="3" stroke-dasharray="3 6.2"/>
      <circle cx="100" cy="100" r="80" fill="#f4efe4"/>
      <circle cx="100" cy="100" r="74" fill="none" stroke="${ink}" stroke-width="1.8" opacity="0.65"/>
      <g>${MOTIF_PATHS[def.motif]}</g>
      ${
        def.cartouche
          ? `<rect x="74" y="152" width="52" height="22" rx="11" fill="#f4efe4" stroke="${ink}" stroke-width="2.2"/>
             <text x="100" y="167.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" font-weight="800" fill="${ink}">${def.cartouche}</text>`
          : ''
      }
    </svg>
  `;
}

export class StudioProfileStore {
  private readonly key = 'ttl_studio_profile_v1';
  private readonly storage: StorageLike | null;
  private readonly now: () => number;

  constructor(options?: { storage?: StorageLike | null; now?: () => number }) {
    this.storage =
      options && 'storage' in options
        ? (options.storage ?? null)
        : typeof localStorage !== 'undefined'
          ? localStorage
          : null;
    this.now = options?.now ?? (() => Date.now());
  }

  getState(): StudioState {
    if (!this.storage) return defaultStudioState();
    try {
      const raw = this.storage.getItem(this.key);
      if (!raw) return defaultStudioState();
      const parsed = JSON.parse(raw) as Partial<StudioState>;
      return {
        currentStreak: parsed.currentStreak ?? 0,
        bestStreak: parsed.bestStreak ?? 0,
        lastActiveDate: parsed.lastActiveDate ?? null,
        totalDailies: parsed.totalDailies ?? 0,
        gamesByDate: parsed.gamesByDate ?? {},
        earnedIds: parsed.earnedIds ?? {},
      };
    } catch {
      return defaultStudioState();
    }
  }

  private saveState(state: StudioState): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(this.key, JSON.stringify(state));
    } catch {
      // ignore storage failure
    }
  }

  /**
   * Records a Daily completion from any Three Ten Labs game, updates the shared
   * Three Ten Streak, and returns any newly earned AchievementDefs.
   */
  recordDailyCompletion(event: DailyCompletionEvent): {
    state: StudioState;
    newlyEarned: AchievementDef[];
  } {
    const state = this.getState();
    const stamp = new Date(this.now()).toISOString();

    state.totalDailies += 1;

    // Update studio-wide cross-game streak
    if (state.lastActiveDate !== event.dateKey) {
      if (state.lastActiveDate && isNextCalendarDay(state.lastActiveDate, event.dateKey)) {
        state.currentStreak += 1;
      } else {
        state.currentStreak = 1;
      }
      state.bestStreak = Math.max(state.bestStreak, state.currentStreak);
      state.lastActiveDate = event.dateKey;
    }

    // Track distinct games completed on this date (for cross-game badges)
    const todayGames = new Set(state.gamesByDate[event.dateKey] ?? []);
    todayGames.add(event.gameId);
    state.gamesByDate[event.dateKey] = Array.from(todayGames);

    // Evaluate achievements
    const candidates: string[] = [];
    if (event.gameId === 'yarp') {
      candidates.push('yarp_first_bank');
      if (event.moves === event.optimal) candidates.push('yarp_optimal');
      if (event.resets === 0) candidates.push('yarp_clean_run');
      if (event.tier === 'hard') candidates.push('yarp_hard_clear');
      if (event.tier === 'hard' && event.moves === event.optimal) {
        candidates.push('yarp_hard_optimal');
      }
      if (event.isTripleSweep) candidates.push('yarp_triple_sweep');
    } else if (event.gameId === 'yads') {
      candidates.push('yads_first_seal');
      if (event.moves <= event.optimal) candidates.push('yads_under_par');
      if (event.resets === 0 && (event.undos ?? 0) === 0) candidates.push('yads_clean_table');
      if ((event.tier === 'medium' || event.tier === 'hard') && event.elapsedSec < 120) {
        candidates.push('yads_speed_clear');
      }
      if (event.tier === 'hard') candidates.push('yads_dragon_tamer');
      if (event.isTripleSweep) candidates.push('yads_triple_sweep');
    } else if (event.gameId === 'yapp') {
      candidates.push('yapp_first_path');
      const flawless = event.resets === 0 && (event.undos ?? event.moves) === 0;
      if (flawless) candidates.push('yapp_flawless');
      if ((event.tier === 'medium' || event.tier === 'hard') && event.elapsedSec < 60) {
        candidates.push('yapp_speed_run');
      }
      if (event.tier === 'hard') candidates.push('yapp_hard_clear');
      if (event.tier === 'hard' && flawless) candidates.push('yapp_hard_flawless');
      if (event.isTripleSweep) candidates.push('yapp_triple_sweep');
    }

    if (state.currentStreak >= 3) candidates.push('studio_streak_3');
    if (state.currentStreak >= 7) candidates.push('studio_streak_7');
    if (todayGames.size >= 2) candidates.push('studio_polymath');
    if (todayGames.size >= 3) candidates.push('studio_hat_trick');
    if (state.totalDailies >= 10) candidates.push('studio_10_dailies');

    const newlyEarned: AchievementDef[] = [];
    for (const id of candidates) {
      if (!state.earnedIds[id] && ACHIEVEMENT_BY_ID[id]) {
        state.earnedIds[id] = stamp;
        newlyEarned.push(ACHIEVEMENT_BY_ID[id]);
      }
    }

    this.saveState(state);
    return { state, newlyEarned };
  }
}

function defaultStudioState(): StudioState {
  return {
    currentStreak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    totalDailies: 0,
    gamesByDate: {},
    earnedIds: {},
  };
}

function isNextCalendarDay(prevKey: string, nextKey: string): boolean {
  const [py, pm, pd] = prevKey.split('-').map(Number);
  const [ny, nm, nd] = nextKey.split('-').map(Number);
  return Math.round((Date.UTC(ny, nm - 1, nd) - Date.UTC(py, pm - 1, pd)) / 86400000) === 1;
}
