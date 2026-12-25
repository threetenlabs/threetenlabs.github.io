import {
  StudioProfileStore,
  type AchievementDef,
  type StudioState,
} from '../platform/achievements.ts';
import type {
  DailyStats,
  DailyStore,
  DailyTierCompletion,
  DifficultyTier,
  StorageLike,
} from '../platform/dailyStore.ts';
import { randomSeedString } from '../platform/rng.ts';
import {
  BOARD_SIZE,
  calculateYarpScore,
  DIRS,
  generateBoard,
  getDailySeed,
  slidePuck,
} from './engine.ts';
import type { DirIndex, YarpBoard, YarpMove } from './types.ts';

const FREE_SESSION_KEY = 'ttl_yarp_free_session_v1';
const SESSION_HINT_KEY = 'ttl_signed_in_hint_v1';

export interface SignedInUser {
  uid?: string;
  email?: string;
  name: string;
  photoUrl?: string;
  nameIsGenerated?: boolean;
  photoIsGenerated?: boolean;
  provider: 'apple' | 'google' | 'other';
}

interface UndoSnapshot {
  positions: [number, number, number, number];
  moveLog: YarpMove[];
  selectedPuck: number;
}

export interface YarpControllerOptions {
  dateKey: string;
  store: DailyStore;
  studio?: StudioProfileStore;
  localStorage?: StorageLike | null;
  sessionStorage?: StorageLike | null;
  sharedSeed?: string | null;
  sharedTier?: string | null;
  now?: () => number;
  seedFactory?: () => string;
}

export interface SlideOutcome {
  moved: boolean;
  solvedNow: boolean;
  isPerfect: boolean;
  puck: number;
  newlyEarned: AchievementDef[];
}

function parseTier(t: string | null | undefined): DifficultyTier {
  return t === 'medium' || t === 'hard' ? t : 'easy';
}

/**
 * Pure, DOM-free state controller for Y.A.R.P.
 * Owns mode/tier transitions, Free Play session persistence, Daily 1-shot lock,
 * Daily auth gating, undo/reset, and move execution so every invariant is unit-tested.
 */
export class YarpController {
  readonly dateKey: string;
  private readonly store: DailyStore;
  private readonly studio: StudioProfileStore;
  private readonly local: StorageLike | null;
  private readonly session: StorageLike | null;
  private readonly now: () => number;
  private readonly seedFactory: () => string;

  signedInUser: SignedInUser | null = null;
  mode: 'daily' | 'free';
  tier: DifficultyTier;
  board: YarpBoard;
  positions: [number, number, number, number];
  selectedPuck = 0;
  moveLog: YarpMove[] = [];
  undoStack: UndoSnapshot[] = [];
  resets = 0;
  solved = false;
  dailyPendingStart = false;
  lockedCompletion: DailyTierCompletion | null = null;
  freeSolvedScore: number | null = null;
  freeSolvedSec = 0;
  startMs: number;
  elapsedSec = 0;

  constructor(options: YarpControllerOptions) {
    this.dateKey = options.dateKey;
    this.store = options.store;
    this.local =
      'localStorage' in options
        ? (options.localStorage ?? null)
        : typeof localStorage !== 'undefined'
          ? localStorage
          : null;
    this.session =
      'sessionStorage' in options
        ? (options.sessionStorage ?? null)
        : typeof sessionStorage !== 'undefined'
          ? sessionStorage
          : null;
    this.now = options.now ?? (() => Date.now());
    this.studio =
      options.studio ?? new StudioProfileStore({ storage: this.local, now: this.now });
    this.seedFactory = options.seedFactory ?? (() => randomSeedString('YARP'));

    const sharedSeed = options.sharedSeed || null;
    const savedFree = !sharedSeed ? this.loadSavedFreeSession() : null;
    const hasSessionHint = this.readSessionHint();

    this.mode = sharedSeed ? 'free' : hasSessionHint ? 'daily' : 'free';
    this.tier = sharedSeed
      ? parseTier(options.sharedTier)
      : this.mode === 'daily'
        ? this.pickInitialDailyTier()
        : (savedFree?.tier ?? 'easy');

    const initialSeed =
      this.mode === 'daily'
        ? getDailySeed(this.dateKey)
        : (sharedSeed ?? savedFree?.seed ?? this.seedFactory());

    this.board = generateBoard(initialSeed, this.tier);
    this.positions = [...this.board.startPositions];
    this.startMs = this.now();
    this.loadBoard(initialSeed);
  }

  isDailyGated(): boolean {
    return this.mode === 'daily' && !this.signedInUser;
  }

  isBoardBlocked(): boolean {
    return this.isDailyGated() || this.dailyPendingStart;
  }

  startDailyAttempt(): boolean {
    if (this.mode !== 'daily' || !this.signedInUser || this.solved || !this.dailyPendingStart) {
      return false;
    }
    const wip = this.store.getOrStartWip(this.dateKey, this.tier);
    this.dailyPendingStart = false;
    this.startMs = wip.startedAtMs;
    this.resets = wip.resets;
    this.elapsedSec = Math.max(0, Math.floor((this.now() - this.startMs) / 1000));
    return true;
  }

  pickInitialDailyTier(): DifficultyTier {
    const day = this.store.getDayCompletions(this.dateKey);
    if (!day.easy) return 'easy';
    if (!day.medium) return 'medium';
    return 'hard';
  }

  getDayCompletions(): Record<DifficultyTier, DailyTierCompletion | null> {
    return this.store.getDayCompletions(this.dateKey);
  }

  getStats(): DailyStats {
    return this.store.getStats();
  }

  getStudioState(): StudioState {
    return this.studio.getState();
  }

  private readSessionHint(): boolean {
    if (!this.local) return false;
    try {
      return this.local.getItem(SESSION_HINT_KEY) === '1';
    } catch {
      return false;
    }
  }

  private writeSessionHint(signedIn: boolean): void {
    if (!this.local) return;
    try {
      if (signedIn) this.local.setItem(SESSION_HINT_KEY, '1');
      else this.local.removeItem(SESSION_HINT_KEY);
    } catch {
      // ignore storage quota / private mode
    }
  }

  private loadSavedFreeSession(): { seed: string; tier: DifficultyTier } | null {
    if (!this.session) return null;
    try {
      const raw = this.session.getItem(FREE_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { seed?: string; tier?: string };
      if (parsed.seed) return { seed: parsed.seed, tier: parseTier(parsed.tier) };
    } catch {
      // ignore malformed storage
    }
    return null;
  }

  private saveFreeSession(seed: string, t: DifficultyTier): void {
    if (!this.session) return;
    try {
      this.session.setItem(FREE_SESSION_KEY, JSON.stringify({ seed, tier: t }));
    } catch {
      // ignore
    }
  }

  private loadBoard(seedStr: string): void {
    this.board = generateBoard(seedStr, this.tier);
    this.positions = [...this.board.startPositions];
    this.selectedPuck = 0;
    this.moveLog = [];
    this.undoStack = [];
    this.freeSolvedScore = null;
    this.freeSolvedSec = 0;

    if (this.mode === 'daily') {
      const hasKnownSession = Boolean(this.signedInUser || this.readSessionHint());
      if (!hasKnownSession) {
        this.lockedCompletion = null;
        this.solved = false;
        this.dailyPendingStart = false;
        this.elapsedSec = 0;
        this.resets = 0;
      } else {
        const done = this.store.getCompletion(this.dateKey, this.tier);
        if (done) {
          this.lockedCompletion = done;
          this.solved = true;
          this.dailyPendingStart = false;
          this.elapsedSec = done.elapsedSec;
          this.resets = done.resets;
          if (done.finalPositions && done.finalPositions.length === 4) {
            this.positions = [...done.finalPositions] as [number, number, number, number];
          } else {
            const endPos = [...this.board.startPositions] as [number, number, number, number];
            endPos[0] = this.board.goal;
            this.positions = endPos;
          }
        } else if (this.signedInUser) {
          this.lockedCompletion = null;
          this.solved = false;
          const existingWip = this.store.getWip(this.dateKey, this.tier);
          if (existingWip) {
            this.dailyPendingStart = false;
            this.startMs = existingWip.startedAtMs;
            this.resets = existingWip.resets;
            this.elapsedSec = Math.max(0, Math.floor((this.now() - this.startMs) / 1000));
          } else {
            // Require explicit click-to-start so the timer never ticks before the player is ready
            this.dailyPendingStart = true;
            this.startMs = this.now();
            this.resets = 0;
            this.elapsedSec = 0;
          }
        } else {
          // Waiting for async Firebase Auth resolution on a returning signed-in player
          this.lockedCompletion = null;
          this.solved = false;
          this.dailyPendingStart = !this.store.getWip(this.dateKey, this.tier);
          this.elapsedSec = 0;
          this.resets = 0;
        }
      }
    } else {
      this.lockedCompletion = null;
      this.solved = false;
      this.dailyPendingStart = false;
      this.resets = 0;
      this.startMs = this.now();
      this.elapsedSec = 0;
      this.saveFreeSession(this.board.seed, this.tier);
    }
  }

  setSignedInUser(user: SignedInUser | null): void {
    const prevUid = this.signedInUser?.uid ?? this.signedInUser?.name ?? null;
    const nextUid = user?.uid ?? user?.name ?? null;
    this.signedInUser = user;
    this.writeSessionHint(Boolean(user));
    if (prevUid !== nextUid && this.mode === 'daily') {
      this.loadBoard(getDailySeed(this.dateKey));
    }
  }

  hydrateCloudCompletions(
    records: Partial<Record<DifficultyTier, DailyTierCompletion>>
  ): void {
    let changed = false;
    for (const t of ['easy', 'medium', 'hard'] as DifficultyTier[]) {
      const rec = records[t];
      if (rec && !this.store.getCompletion(this.dateKey, t)) {
        this.store.saveCompletion(rec);
        changed = true;
      }
    }
    if (changed && this.mode === 'daily') {
      this.loadBoard(getDailySeed(this.dateKey));
    }
  }

  signInPreview(provider: 'apple' | 'google', name = 'Helf'): void {
    this.setSignedInUser({ uid: `test_${name}`, name, provider });
  }

  signOutPreview(): void {
    this.setSignedInUser(null);
  }

  setMode(nextMode: 'daily' | 'free'): boolean {
    if (nextMode === this.mode) return false;
    this.mode = nextMode;
    if (nextMode === 'daily') {
      this.tier = this.pickInitialDailyTier();
      this.loadBoard(getDailySeed(this.dateKey));
    } else {
      const existing = this.loadSavedFreeSession();
      if (existing) {
        this.tier = existing.tier;
        this.loadBoard(existing.seed);
      } else {
        this.loadBoard(this.seedFactory());
      }
    }
    return true;
  }

  setTier(nextTier: DifficultyTier): boolean {
    if (nextTier === this.tier) return false;
    this.tier = nextTier;
    const seedStr = this.mode === 'daily' ? getDailySeed(this.dateKey) : this.seedFactory();
    this.loadBoard(seedStr);
    return true;
  }

  dealNewFreeBoard(explicitSeed?: string): void {
    this.mode = 'free';
    this.loadBoard(explicitSeed ?? this.seedFactory());
  }

  openDailyTier(targetTier?: DifficultyTier): void {
    this.mode = 'daily';
    this.tier = targetTier ?? this.pickInitialDailyTier();
    this.loadBoard(getDailySeed(this.dateKey));
  }

  selectPuck(puckIdx: number): boolean {
    if (this.isBoardBlocked() || puckIdx < 0 || puckIdx > 3 || this.selectedPuck === puckIdx) {
      return false;
    }
    this.selectedPuck = puckIdx;
    return true;
  }

  slide(puckIdx: number, dirIdx: DirIndex): SlideOutcome {
    if (this.solved || this.isBoardBlocked()) {
      return { moved: false, solvedNow: false, isPerfect: false, puck: puckIdx, newlyEarned: [] };
    }
    const from = this.positions[puckIdx];
    const to = slidePuck(this.board.walls, this.positions, puckIdx, dirIdx);
    if (to === from) {
      return { moved: false, solvedNow: false, isPerfect: false, puck: puckIdx, newlyEarned: [] };
    }

    this.undoStack.push({
      positions: [...this.positions],
      moveLog: this.moveLog.slice(),
      selectedPuck: this.selectedPuck,
    });

    this.positions[puckIdx] = to;
    this.selectedPuck = puckIdx;
    this.moveLog.push({ puck: puckIdx, dir: dirIdx, from, to });

    if (this.positions[0] === this.board.goal) {
      this.solved = true;
      this.elapsedSec = Math.max(1, Math.floor((this.now() - this.startMs) / 1000));
      const sc = calculateYarpScore({
        moves: this.moveLog.length,
        optimal: this.board.optimalMoves.length,
        elapsedSec: this.elapsedSec,
        resets: this.resets,
        tier: this.tier,
      });

      let newlyEarned: AchievementDef[] = [];
      if (this.mode === 'daily') {
        const alreadyDone = Boolean(this.store.getCompletion(this.dateKey, this.tier));
        const record: DailyTierCompletion = {
          dateKey: this.dateKey,
          tier: this.tier,
          moves: this.moveLog.length,
          optimal: this.board.optimalMoves.length,
          elapsedSec: this.elapsedSec,
          resets: this.resets,
          score: sc.total,
          completedAt: new Date(this.now()).toISOString(),
          finalPositions: [...this.positions] as [number, number, number, number],
        };
        this.store.saveCompletion(record);
        this.lockedCompletion = this.store.getCompletion(this.dateKey, this.tier) ?? record;

        if (!alreadyDone) {
          const day = this.store.getDayCompletions(this.dateKey);
          const sweep = Boolean(day.easy && day.medium && day.hard);
          const res = this.studio.recordDailyCompletion({
            gameId: 'yarp',
            dateKey: this.dateKey,
            tier: this.tier,
            moves: record.moves,
            optimal: record.optimal,
            elapsedSec: record.elapsedSec,
            resets: record.resets,
            isTripleSweep: sweep,
          });
          newlyEarned = res.newlyEarned;
        }
      } else {
        this.freeSolvedScore = sc.total;
        this.freeSolvedSec = this.elapsedSec;
      }

      return { moved: true, solvedNow: true, isPerfect: sc.isPerfect, puck: puckIdx, newlyEarned };
    }

    return { moved: true, solvedNow: false, isPerfect: false, puck: puckIdx, newlyEarned: [] };
  }

  undo(): boolean {
    if (this.solved || this.isBoardBlocked() || this.undoStack.length === 0) return false;
    const prev = this.undoStack.pop()!;
    this.positions = prev.positions;
    this.moveLog = prev.moveLog;
    this.selectedPuck = prev.selectedPuck;
    return true;
  }

  /**
   * Resets pucks to the exact same board's starting positions.
   * Never generates a new board and never unlocks a completed Official Daily.
   */
  resetSameBoard(): boolean {
    if (this.isBoardBlocked()) return false;
    if (this.solved && this.mode === 'daily') return false;
    if (!this.solved && this.moveLog.length === 0) return false;

    if (this.mode === 'daily') {
      const wip = this.store.incrementWipReset(this.dateKey, this.tier);
      this.resets = wip.resets;
    } else if (this.solved) {
      // Retrying a solved Free Play board to beat move count on the exact same board
      this.solved = false;
      this.freeSolvedScore = null;
      this.freeSolvedSec = 0;
      this.startMs = this.now();
      this.elapsedSec = 0;
      this.resets = 0;
    } else {
      this.resets += 1;
    }

    this.positions = [...this.board.startPositions];
    this.selectedPuck = 0;
    this.moveLog = [];
    this.undoStack = [];
    return true;
  }

  tickElapsed(): number {
    if (!this.solved && !this.isBoardBlocked()) {
      this.elapsedSec = Math.max(0, Math.floor((this.now() - this.startMs) / 1000));
    }
    return this.elapsedSec;
  }

  getDestinations(): { destMap: Map<number, DirIndex>; trailSet: Set<number> } {
    const destMap = new Map<number, DirIndex>();
    const trailSet = new Set<number>();
    if (this.solved || this.isBoardBlocked()) return { destMap, trailSet };

    for (const dir of DIRS) {
      const to = slidePuck(this.board.walls, this.positions, this.selectedPuck, dir.index);
      if (to === this.positions[this.selectedPuck]) continue;
      destMap.set(to, dir.index);
      let r = Math.floor(this.positions[this.selectedPuck] / BOARD_SIZE);
      let c = this.positions[this.selectedPuck] % BOARD_SIZE;
      const tr = Math.floor(to / BOARD_SIZE);
      const tc = to % BOARD_SIZE;
      while (r !== tr || c !== tc) {
        r += dir.dr;
        c += dir.dc;
        const idx = r * BOARD_SIZE + c;
        if (idx !== to) trailSet.add(idx);
      }
    }
    return { destMap, trailSet };
  }
}
