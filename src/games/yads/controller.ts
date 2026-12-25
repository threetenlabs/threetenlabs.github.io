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
  applyYadsAction,
  calculateYadsScore,
  canLockDragon,
  canSendToFoundation,
  canStackOn,
  cloneState,
  createInitialState,
  generateYadsDeal,
  getYadsDailySeed,
  hasAnyLegalMove,
  isGameWon,
  isValidRun,
  peekSafeAutoCollect,
  runSafeAutoCollect,
  stepOneSafeAutoCollect,
  YADS_TIER_CONFIG,
  type AutoCollectStep,
} from './engine.ts';
import type { YadsAction, YadsDeal, YadsDragon, YadsGameState } from './types.ts';

const FREE_SESSION_KEY = 'ttl_yads_free_session_v1';
const SESSION_HINT_KEY = 'ttl_signed_in_hint_v1';

export interface SignedInYadsUser {
  uid?: string;
  email?: string;
  name: string;
  photoUrl?: string;
  nameIsGenerated?: boolean;
  photoIsGenerated?: boolean;
  provider: 'apple' | 'google' | 'other';
}

export type YadsSelection =
  | { zone: 'col'; col: number; idx: number }
  | { zone: 'free'; slot: number }
  | null;

interface UndoFrame {
  state: YadsGameState;
  moveLog: YadsAction[];
}

export interface YadsControllerOptions {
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

export interface YadsActionOutcome {
  moved: boolean;
  autoCollected: number;
  lockedDragon?: YadsDragon;
  wonNow: boolean;
  isUnderPar: boolean;
  newlyEarned: AchievementDef[];
}

function parseTier(t: string | null | undefined): DifficultyTier {
  return t === 'medium' || t === 'hard' ? t : 'easy';
}

/**
 * Pure, DOM-free state controller for Y.A.D.S. (Yet Another Dragon Solitaire).
 * Enforces every Three Ten Labs invariant: Click-to-Start Daily, 1-shot Daily lock,
 * zero reload flash, Free Play session persistence, undo/restart, and studio achievements.
 */
export class YadsController {
  readonly dateKey: string;
  private readonly store: DailyStore;
  private readonly studio: StudioProfileStore;
  private readonly local: StorageLike | null;
  private readonly session: StorageLike | null;
  private readonly now: () => number;
  private readonly seedFactory: () => string;

  signedInUser: SignedInYadsUser | null = null;
  mode: 'daily' | 'free';
  tier: DifficultyTier;
  deal: YadsDeal;
  state: YadsGameState;
  selection: YadsSelection = null;
  moveLog: YadsAction[] = [];
  undoStack: UndoFrame[] = [];
  undos = 0;
  resets = 0;
  solved = false;
  dailyPendingStart = false;
  lockedCompletion: DailyTierCompletion | null = null;
  freeSolvedScore: number | null = null;
  freeSolvedSec = 0;
  startMs: number;
  elapsedSec = 0;

  constructor(options: YadsControllerOptions) {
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
    this.seedFactory = options.seedFactory ?? (() => randomSeedString('YADS'));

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
        ? getYadsDailySeed(this.dateKey)
        : (sharedSeed ?? savedFree?.seed ?? this.seedFactory());

    this.deal = generateYadsDeal(initialSeed, this.tier);
    this.state = createInitialState(this.deal);
    this.startMs = this.now();
    this.loadDeal(initialSeed);
  }

  isDailyGated(): boolean {
    return this.mode === 'daily' && !this.signedInUser;
  }

  isBoardBlocked(): boolean {
    return this.isDailyGated() || this.dailyPendingStart;
  }

  startDailyAttempt(options?: { deferOpeningAutoCollect?: boolean }): boolean {
    if (this.mode !== 'daily' || !this.signedInUser || this.solved || !this.dailyPendingStart) {
      return false;
    }
    const wip = this.store.getOrStartWip(this.dateKey, this.tier);
    this.dailyPendingStart = false;
    this.startMs = wip.startedAtMs;
    this.resets = wip.resets;
    this.elapsedSec = Math.max(0, Math.floor((this.now() - this.startMs) / 1000));
    if (!options?.deferOpeningAutoCollect) {
      runSafeAutoCollect(this.state);
    }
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
      // ignore storage errors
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

  private makeClearedState(tier: DifficultyTier): YadsGameState {
    const spec = YADS_TIER_CONFIG[tier];
    const free = Array.from({ length: spec.freeCells }, (_, i) =>
      i < spec.dragons.length ? ({ kind: 'locked', dragon: spec.dragons[i] } as const) : null
    );
    return {
      tier,
      columns: Array.from({ length: spec.columns }, () => []),
      free,
      foundations: {
        crimson: spec.suits.includes('crimson') ? 9 : 0,
        jade: spec.suits.includes('jade') ? 9 : 0,
        ink: spec.suits.includes('ink') ? 9 : 0,
      },
      flowerCollected: true,
      lockedDragons: {
        red: spec.dragons.includes('red'),
        green: spec.dragons.includes('green'),
        white: spec.dragons.includes('white'),
      },
    };
  }

  private loadDeal(seedStr: string): void {
    this.deal = generateYadsDeal(seedStr, this.tier);
    this.state = createInitialState(this.deal, { autoCollect: this.mode !== 'free' });
    this.selection = null;
    this.moveLog = [];
    this.undoStack = [];
    this.undos = 0;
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
          this.state = this.makeClearedState(this.tier);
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
            this.dailyPendingStart = true;
            this.state = createInitialState(this.deal, { autoCollect: false });
            this.startMs = 0;
            this.resets = 0;
            this.elapsedSec = 0;
          }
        } else {
          this.lockedCompletion = null;
          this.solved = false;
          this.dailyPendingStart = !this.store.getWip(this.dateKey, this.tier);
          if (this.dailyPendingStart) {
            this.state = createInitialState(this.deal, { autoCollect: false });
          }
          this.elapsedSec = 0;
          this.resets = 0;
        }
      }
    } else {
      this.lockedCompletion = null;
      this.solved = false;
      this.dailyPendingStart = false;
      this.resets = 0;
      // Hold Free Play clock at 0:00 until the player makes their first move (matches Y.A.S.S.)
      this.startMs = 0;
      this.elapsedSec = 0;
      this.saveFreeSession(this.deal.seed, this.tier);
    }
  }

  setSignedInUser(user: SignedInYadsUser | null): void {
    const prevUid = this.signedInUser?.uid ?? this.signedInUser?.name ?? null;
    const nextUid = user?.uid ?? user?.name ?? null;
    this.signedInUser = user;
    this.writeSessionHint(Boolean(user));
    if (prevUid !== nextUid && this.mode === 'daily') {
      this.loadDeal(getYadsDailySeed(this.dateKey));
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
      this.loadDeal(getYadsDailySeed(this.dateKey));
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
      this.loadDeal(getYadsDailySeed(this.dateKey));
    } else {
      const existing = this.loadSavedFreeSession();
      if (existing) {
        this.tier = existing.tier;
        this.loadDeal(existing.seed);
      } else {
        this.loadDeal(this.seedFactory());
      }
    }
    return true;
  }

  setTier(nextTier: DifficultyTier): boolean {
    if (nextTier === this.tier) return false;
    this.tier = nextTier;
    const seedStr = this.mode === 'daily' ? getYadsDailySeed(this.dateKey) : this.seedFactory();
    this.loadDeal(seedStr);
    return true;
  }

  dealNewFreeBoard(explicitSeed?: string): void {
    this.mode = 'free';
    this.loadDeal(explicitSeed ?? this.seedFactory());
  }

  openDailyTier(targetTier?: DifficultyTier): void {
    this.mode = 'daily';
    this.tier = targetTier ?? this.pickInitialDailyTier();
    this.loadDeal(getYadsDailySeed(this.dateKey));
  }

  selectColumnCard(colIdx: number, cardIdx: number): boolean {
    if (this.solved || this.isBoardBlocked()) return false;
    const col = this.state.columns[colIdx];
    if (!col || !isValidRun(col, cardIdx)) return false;
    if (
      this.selection &&
      this.selection.zone === 'col' &&
      this.selection.col === colIdx &&
      this.selection.idx === cardIdx
    ) {
      this.selection = null;
      return true;
    }
    this.selection = { zone: 'col', col: colIdx, idx: cardIdx };
    return true;
  }

  selectFreeCell(slot: number): boolean {
    if (this.solved || this.isBoardBlocked()) return false;
    const cell = this.state.free[slot];
    if (!cell || cell.kind !== 'card') return false;
    if (this.selection && this.selection.zone === 'free' && this.selection.slot === slot) {
      this.selection = null;
      return true;
    }
    this.selection = { zone: 'free', slot };
    return true;
  }

  clearSelection(): void {
    this.selection = null;
  }

  private finalizeWinIfNeeded(): {
    wonNow: boolean;
    isUnderPar: boolean;
    newlyEarned: AchievementDef[];
  } {
    if (this.solved || !isGameWon(this.state)) {
      return { wonNow: false, isUnderPar: false, newlyEarned: [] };
    }
    this.solved = true;
    this.elapsedSec =
      this.startMs > 0 ? Math.max(1, Math.floor((this.now() - this.startMs) / 1000)) : 1;
    const sc = calculateYadsScore({
      moves: this.moveLog.length,
      parMoves: this.deal.parMoves,
      elapsedSec: this.elapsedSec,
      undos: this.undos,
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
        optimal: this.deal.parMoves,
        elapsedSec: this.elapsedSec,
        resets: this.resets,
        score: sc.total,
        completedAt: new Date(this.now()).toISOString(),
      };
      this.store.saveCompletion(record);
      this.lockedCompletion = this.store.getCompletion(this.dateKey, this.tier) ?? record;

      if (!alreadyDone) {
        const day = this.store.getDayCompletions(this.dateKey);
        const sweep = Boolean(day.easy && day.medium && day.hard);
        const ach = this.studio.recordDailyCompletion({
          gameId: 'yads',
          dateKey: this.dateKey,
          tier: this.tier,
          moves: record.moves,
          optimal: record.optimal,
          elapsedSec: record.elapsedSec,
          resets: record.resets,
          undos: this.undos,
          isTripleSweep: sweep,
        });
        newlyEarned = ach.newlyEarned;
      }
    } else {
      this.freeSolvedScore = sc.total;
      this.freeSolvedSec = this.elapsedSec;
    }

    return { wonNow: true, isUnderPar: sc.isUnderPar, newlyEarned };
  }

  performAction(
    action: YadsAction,
    options?: { deferAutoCollect?: boolean }
  ): YadsActionOutcome {
    if (this.solved || this.isBoardBlocked()) {
      return { moved: false, autoCollected: 0, wonNow: false, isUnderPar: false, newlyEarned: [] };
    }
    const snapshot: UndoFrame = {
      state: cloneState(this.state),
      moveLog: this.moveLog.slice(),
    };
    const res = applyYadsAction(this.state, action, {
      autoCollect: !options?.deferAutoCollect,
    });
    if (!res.ok) {
      return { moved: false, autoCollected: 0, wonNow: false, isUnderPar: false, newlyEarned: [] };
    }

    if (this.mode === 'free' && this.startMs === 0) {
      this.startMs = this.now();
    }

    this.undoStack.push(snapshot);
    this.moveLog.push(action);
    this.selection = null;

    const win = this.finalizeWinIfNeeded();
    return {
      moved: true,
      autoCollected: res.autoCollected,
      lockedDragon: res.lockedDragon,
      wonNow: win.wonNow,
      isUnderPar: win.isUnderPar,
      newlyEarned: win.newlyEarned,
    };
  }

  peekNextAutoCollect(): AutoCollectStep | null {
    if (this.solved || this.isBoardBlocked()) return null;
    return peekSafeAutoCollect(this.state);
  }

  /**
   * Executes one safe auto-collect card for choreographed UI gliding and finalizes victory if cleared.
   */
  stepAutoCollect(): {
    step: AutoCollectStep | null;
    wonNow: boolean;
    isUnderPar: boolean;
    newlyEarned: AchievementDef[];
  } {
    if (this.solved || this.isBoardBlocked()) {
      return { step: null, wonNow: false, isUnderPar: false, newlyEarned: [] };
    }
    const step = stepOneSafeAutoCollect(this.state);
    if (!step) return { step: null, wonNow: false, isUnderPar: false, newlyEarned: [] };
    const win = this.finalizeWinIfNeeded();
    return {
      step,
      wonNow: win.wonNow,
      isUnderPar: win.isUnderPar,
      newlyEarned: win.newlyEarned,
    };
  }

  /**
   * Smart double-click quick move:
   * - Ready Dragon -> locks all 4 immediately
   * - Foundation -> compatible non-empty column -> empty free cell -> empty column
   */
  quickMoveFromColumn(
    colIdx: number,
    cardIdx: number,
    options?: { deferAutoCollect?: boolean }
  ): YadsActionOutcome {
    const col = this.state.columns[colIdx];
    if (!col || !isValidRun(col, cardIdx)) {
      return { moved: false, autoCollected: 0, wonNow: false, isUnderPar: false, newlyEarned: [] };
    }
    const isTop = cardIdx === col.length - 1;
    const card = col[cardIdx];

    if (isTop && card.kind === 'dragon' && canLockDragon(this.state, card.dragon)) {
      return this.performAction({ t: 'lock', dragon: card.dragon }, options);
    }
    if (isTop && canSendToFoundation(this.state, card)) {
      return this.performAction({ t: 'c2d', from: colIdx }, options);
    }
    for (let to = 0; to < this.state.columns.length; to++) {
      if (to === colIdx || this.state.columns[to].length === 0) continue;
      if (canStackOn(this.state.columns[to][this.state.columns[to].length - 1], card)) {
        return this.performAction({ t: 'c2c', from: colIdx, idx: cardIdx, to }, options);
      }
    }
    if (isTop) {
      const emptyFree = this.state.free.findIndex((f) => f === null);
      if (emptyFree !== -1) {
        return this.performAction({ t: 'c2f', from: colIdx, slot: emptyFree }, options);
      }
    }
    const emptyCol = this.state.columns.findIndex((c, i) => i !== colIdx && c.length === 0);
    if (emptyCol !== -1 && cardIdx > 0) {
      return this.performAction({ t: 'c2c', from: colIdx, idx: cardIdx, to: emptyCol }, options);
    }
    return { moved: false, autoCollected: 0, wonNow: false, isUnderPar: false, newlyEarned: [] };
  }

  quickMoveFromFree(
    slot: number,
    options?: { deferAutoCollect?: boolean }
  ): YadsActionOutcome {
    const cell = this.state.free[slot];
    if (!cell || cell.kind !== 'card') {
      return { moved: false, autoCollected: 0, wonNow: false, isUnderPar: false, newlyEarned: [] };
    }
    if (cell.card.kind === 'dragon' && canLockDragon(this.state, cell.card.dragon)) {
      return this.performAction({ t: 'lock', dragon: cell.card.dragon }, options);
    }
    if (canSendToFoundation(this.state, cell.card)) {
      return this.performAction({ t: 'f2d', slot }, options);
    }
    for (let to = 0; to < this.state.columns.length; to++) {
      if (this.state.columns[to].length === 0) continue;
      if (canStackOn(this.state.columns[to][this.state.columns[to].length - 1], cell.card)) {
        return this.performAction({ t: 'f2c', slot, to }, options);
      }
    }
    const emptyCol = this.state.columns.findIndex((c) => c.length === 0);
    if (emptyCol !== -1) {
      return this.performAction({ t: 'f2c', slot, to: emptyCol }, options);
    }
    return { moved: false, autoCollected: 0, wonNow: false, isUnderPar: false, newlyEarned: [] };
  }

  lockDragon(dragon: YadsDragon): YadsActionOutcome {
    return this.performAction({ t: 'lock', dragon });
  }

  undo(): boolean {
    if (this.solved || this.isBoardBlocked() || this.undoStack.length === 0) return false;
    const prev = this.undoStack.pop()!;
    this.state = prev.state;
    this.moveLog = prev.moveLog;
    this.undos += 1;
    this.selection = null;
    return true;
  }

  /**
   * Restarts the exact same deal without changing seed or unlocking a completed Official Daily.
   */
  restartSameDeal(): boolean {
    if (this.isBoardBlocked()) return false;
    if (this.solved && this.mode === 'daily') return false;
    if (!this.solved && this.moveLog.length === 0) return false;

    if (this.mode === 'daily') {
      const wip = this.store.incrementWipReset(this.dateKey, this.tier);
      this.resets = wip.resets;
    } else if (this.solved) {
      this.solved = false;
      this.freeSolvedScore = null;
      this.freeSolvedSec = 0;
      this.startMs = 0;
      this.elapsedSec = 0;
      this.resets = 0;
      this.undos = 0;
    } else {
      this.resets += 1;
    }

    this.state = createInitialState(this.deal, { autoCollect: this.mode !== 'free' });
    this.selection = null;
    this.moveLog = [];
    this.undoStack = [];
    return true;
  }

  tickElapsed(): number {
    if (!this.solved && !this.isBoardBlocked() && this.startMs > 0) {
      this.elapsedSec = Math.max(0, Math.floor((this.now() - this.startMs) / 1000));
    }
    return this.elapsedSec;
  }

  isStuck(): boolean {
    if (this.solved || this.isBoardBlocked()) return false;
    return !hasAnyLegalMove(this.state);
  }

  getValidDestinations(): {
    columns: Set<number>;
    freeSlots: Set<number>;
    foundation: boolean;
  } {
    const columns = new Set<number>();
    const freeSlots = new Set<number>();
    let foundation = false;

    if (!this.selection || this.solved || this.isBoardBlocked()) {
      return { columns, freeSlots, foundation };
    }

    if (this.selection.zone === 'col') {
      const { col, idx } = this.selection;
      const src = this.state.columns[col];
      if (!src || idx >= src.length) return { columns, freeSlots, foundation };
      const card = src[idx];
      const isTop = idx === src.length - 1;
      if (isTop && canSendToFoundation(this.state, card)) foundation = true;
      if (isTop) {
        for (let i = 0; i < this.state.free.length; i++) {
          if (this.state.free[i] === null) freeSlots.add(i);
        }
      }
      for (let to = 0; to < this.state.columns.length; to++) {
        if (to === col) continue;
        if (canStackOn(this.state.columns[to][this.state.columns[to].length - 1], card)) {
          columns.add(to);
        }
      }
    } else {
      const cell = this.state.free[this.selection.slot];
      if (!cell || cell.kind !== 'card') return { columns, freeSlots, foundation };
      if (canSendToFoundation(this.state, cell.card)) foundation = true;
      for (let to = 0; to < this.state.columns.length; to++) {
        if (canStackOn(this.state.columns[to][this.state.columns[to].length - 1], cell.card)) {
          columns.add(to);
        }
      }
    }

    return { columns, freeSlots, foundation };
  }

  getLockableDragons(): YadsDragon[] {
    if (this.solved || this.isBoardBlocked()) return [];
    return YADS_TIER_CONFIG[this.tier].dragons.filter((d) => canLockDragon(this.state, d));
  }
}
