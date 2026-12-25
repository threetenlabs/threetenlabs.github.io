import {
  StudioProfileStore,
  type AchievementDef,
  type StudioState,
} from '../platform/achievements.ts';
import { getEasternDateKey, getPreviousDateKey, getPuzzleNumber } from '../platform/dailyClock.ts';
import {
  DailyStore,
  type DailyTierCompletion,
  type DifficultyTier,
  type StorageLike,
} from '../platform/dailyStore.ts';
import {
  areAdjacent,
  buildWallSet,
  calculateYappScore,
  edgeKey,
  generateYappBoard,
  getNextExpectedWaypoint,
  getYappDailySeed,
  listLegalNextCells,
  verifyYappSolution,
} from './engine.ts';
import { YAPP_TIER_CONFIG, type YappBoard } from './types.ts';

export type YappMode = 'daily' | 'free';

export interface YappUser {
  uid: string;
  email: string;
  name: string;
  photoUrl: string;
  nameIsGenerated: boolean;
  photoIsGenerated: boolean;
  provider: 'apple' | 'google' | 'other';
}

export interface YappStepResult {
  changed: boolean;
  action: 'noop' | 'advance' | 'retract' | 'trim' | 'blocked_waypoint' | 'early_finish';
  hitWaypoint?: number;
  wonNow: boolean;
  flawless?: boolean;
  newlyEarned: AchievementDef[];
}

export interface YappControllerOptions {
  dateKey?: string;
  initialMode?: YappMode;
  initialTier?: DifficultyTier;
  urlSeed?: number | null;
  storage?: StorageLike | null;
  session?: StorageLike | null;
  now?: () => number;
}

const FREE_SESSION_KEY = 'yapp_free_session_v1';
const SIGNIN_HINT_KEY = 'ttl_signed_in_hint_v1';
const DAILY_STARTED_KEY = 'yapp_daily_started_v1';

interface SavedFreeSession {
  tier: DifficultyTier;
  seed: number;
  path: number[];
  backtracks: number;
  resets: number;
  elapsedSec: number;
  solved: boolean;
}

export class YappController {
  readonly dateKey: string;
  readonly puzzleNumber: number;
  readonly dailyStore: DailyStore;
  readonly studioStore: StudioProfileStore;

  private readonly storage: StorageLike | null;
  private readonly session: StorageLike | null;
  private readonly now: () => number;

  mode: YappMode;
  tier: DifficultyTier;
  signedInUser: YappUser | null = null;
  authResolved = false;

  board: YappBoard;
  path: number[] = [];
  backtracks = 0;
  resets = 0;
  startedAtMs = 0;
  elapsedSec = 0;
  solved = false;
  dailyPendingStart = false;
  lockedCompletion: DailyTierCompletion | null = null;
  earlyFinishNotice = false;

  private freeSeeds: Record<DifficultyTier, number>;
  private wallSet: Set<string>;
  private wpByCell: Map<number, number>;

  constructor(options: YappControllerOptions = {}) {
    this.now = options.now ?? (() => Date.now());
    this.dateKey = options.dateKey ?? getEasternDateKey(new Date(this.now()));
    this.puzzleNumber = getPuzzleNumber(this.dateKey);
    this.storage =
      options && 'storage' in options
        ? (options.storage ?? null)
        : typeof localStorage !== 'undefined'
          ? localStorage
          : null;
    this.session =
      options && 'session' in options
        ? (options.session ?? null)
        : typeof sessionStorage !== 'undefined'
          ? sessionStorage
          : null;

    this.dailyStore = new DailyStore('yapp', { storage: this.storage, now: this.now });
    this.studioStore = new StudioProfileStore({ storage: this.storage, now: this.now });

    const baseFree = Math.floor(this.now() % 899999) + 100000;
    this.freeSeeds = {
      easy: baseFree + 13,
      medium: baseFree + 29,
      hard: baseFree + 47,
    };

    this.tier = options.initialTier ?? 'easy';
    const hasSignInHint = this.readSignInHint();
    const savedFree = this.loadFreeSession();

    if (options.urlSeed && Number.isFinite(options.urlSeed) && options.urlSeed > 0) {
      this.mode = 'free';
      this.freeSeeds[this.tier] = Math.floor(options.urlSeed);
    } else if (options.initialMode) {
      this.mode = options.initialMode;
    } else if (hasSignInHint) {
      this.mode = 'daily';
    } else if (savedFree) {
      this.mode = 'free';
      this.tier = savedFree.tier;
      this.freeSeeds[savedFree.tier] = savedFree.seed;
    } else {
      this.mode = 'daily';
    }

    this.board = this.buildActiveBoard();
    this.wallSet = buildWallSet(this.board.walls);
    this.wpByCell = this.buildWaypointMap(this.board);
    this.loadBoardState(false);

    if (
      this.mode === 'free' &&
      !options.urlSeed &&
      savedFree &&
      savedFree.tier === this.tier &&
      savedFree.seed === this.board.seed
    ) {
      this.restoreFreeSnapshot(savedFree);
    }
  }

  private buildWaypointMap(board: YappBoard): Map<number, number> {
    const m = new Map<number, number>();
    for (const wp of board.waypoints) m.set(wp.cell, wp.num);
    return m;
  }

  private readSignInHint(): boolean {
    if (!this.storage) return false;
    try {
      return this.storage.getItem(SIGNIN_HINT_KEY) === '1';
    } catch {
      return false;
    }
  }

  private writeSignInHint(signedIn: boolean): void {
    if (!this.storage) return;
    try {
      if (signedIn) this.storage.setItem(SIGNIN_HINT_KEY, '1');
      else this.storage.removeItem(SIGNIN_HINT_KEY);
    } catch {
      // ignore
    }
  }

  private dailyStartKey(tier: DifficultyTier = this.tier): string {
    return `${this.dateKey}:${tier}`;
  }

  private readDailyStartMs(tier: DifficultyTier = this.tier): number | null {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(DAILY_STARTED_KEY);
      if (!raw) return null;
      const map = JSON.parse(raw) as Record<string, number>;
      const val = map[this.dailyStartKey(tier)];
      return typeof val === 'number' && Number.isFinite(val) ? val : null;
    } catch {
      return null;
    }
  }

  private writeDailyStartMs(ms: number, tier: DifficultyTier = this.tier): void {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(DAILY_STARTED_KEY);
      const map: Record<string, number> = raw ? (JSON.parse(raw) as Record<string, number>) : {};
      map[this.dailyStartKey(tier)] = ms;
      this.storage.setItem(DAILY_STARTED_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }
  }

  private loadFreeSession(): SavedFreeSession | null {
    if (!this.session) return null;
    try {
      const raw = this.session.getItem(FREE_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SavedFreeSession>;
      if (
        (parsed.tier === 'easy' || parsed.tier === 'medium' || parsed.tier === 'hard') &&
        typeof parsed.seed === 'number' &&
        Array.isArray(parsed.path)
      ) {
        return {
          tier: parsed.tier,
          seed: parsed.seed,
          path: parsed.path.filter((x): x is number => Number.isInteger(x)),
          backtracks: parsed.backtracks ?? 0,
          resets: parsed.resets ?? 0,
          elapsedSec: parsed.elapsedSec ?? 0,
          solved: Boolean(parsed.solved),
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  private saveFreeSession(): void {
    if (!this.session || this.mode !== 'free') return;
    try {
      const payload: SavedFreeSession = {
        tier: this.tier,
        seed: this.board.seed,
        path: this.path.slice(),
        backtracks: this.backtracks,
        resets: this.resets,
        elapsedSec: this.elapsedSec,
        solved: this.solved,
      };
      this.session.setItem(FREE_SESSION_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }

  private restoreFreeSnapshot(saved: SavedFreeSession): void {
    if (saved.path.length > 0 && saved.path[0] === this.board.waypoints[0].cell) {
      this.path = saved.path.slice();
    }
    this.backtracks = saved.backtracks;
    this.resets = saved.resets;
    this.elapsedSec = saved.elapsedSec;
    this.startedAtMs = this.now() - saved.elapsedSec * 1000;
    this.solved = saved.solved && verifyYappSolution(this.board, this.path).solved;
  }

  private buildActiveBoard(): YappBoard {
    const seed =
      this.mode === 'daily' ? getYappDailySeed(this.dateKey) : this.freeSeeds[this.tier];
    return generateYappBoard(seed, this.tier);
  }

  private loadBoardState(preserveFreeSnapshot = false): void {
    this.board = this.buildActiveBoard();
    this.wallSet = buildWallSet(this.board.walls);
    this.wpByCell = this.buildWaypointMap(this.board);
    this.earlyFinishNotice = false;

    const existing =
      this.mode === 'daily' ? this.dailyStore.getCompletion(this.dateKey, this.tier) : null;

    if (existing && (this.signedInUser || !this.authResolved)) {
      this.lockedCompletion = existing;
      this.solved = true;
      this.dailyPendingStart = false;
      this.backtracks = existing.moves; // stored cleanly in moves field for cloud sync parity
      this.resets = existing.resets;
      this.elapsedSec = existing.elapsedSec;
      this.path =
        Array.isArray(existing.finalPath) && existing.finalPath.length === this.board.totalCells
          ? existing.finalPath.slice()
          : this.board.solution.slice();
      return;
    }

    this.lockedCompletion = null;
    this.path = [this.board.waypoints[0].cell];
    this.backtracks = 0;
    this.resets = 0;
    this.solved = false;

    if (this.mode === 'daily') {
      const startedMs = this.readDailyStartMs(this.tier);
      if (startedMs !== null && this.signedInUser) {
        this.dailyPendingStart = false;
        this.startedAtMs = startedMs;
        this.elapsedSec = Math.max(0, Math.floor((this.now() - startedMs) / 1000));
      } else {
        this.dailyPendingStart = true;
        this.startedAtMs = 0;
        this.elapsedSec = 0;
      }
    } else {
      this.dailyPendingStart = false;
      // Hold Free Play clock at 0:00 until first trace step (matches Y.A.S.S. & Y.A.D.S.)
      this.startedAtMs = 0;
      this.elapsedSec = 0;
      if (preserveFreeSnapshot) {
        const saved = this.loadFreeSession();
        if (saved && saved.tier === this.tier && saved.seed === this.board.seed) {
          this.restoreFreeSnapshot(saved);
        }
      }
      this.saveFreeSession();
    }
  }

  isDailyGated(): boolean {
    return this.mode === 'daily' && !this.signedInUser;
  }

  isBoardBlocked(): boolean {
    return this.isDailyGated() || (this.mode === 'daily' && this.dailyPendingStart);
  }

  startDailyAttempt(): boolean {
    if (this.mode !== 'daily' || !this.signedInUser || !this.dailyPendingStart || this.solved) {
      return false;
    }
    const existingMs = this.readDailyStartMs(this.tier);
    const startMs = existingMs ?? this.now();
    if (existingMs === null) this.writeDailyStartMs(startMs, this.tier);
    this.dailyPendingStart = false;
    this.startedAtMs = startMs;
    this.elapsedSec = Math.max(0, Math.floor((this.now() - startMs) / 1000));
    return true;
  }

  setSignedInUser(user: YappUser | null): void {
    const prevUid = this.signedInUser?.uid ?? null;
    const nextUid = user?.uid ?? null;
    this.authResolved = true;
    this.signedInUser = user;
    this.writeSignInHint(Boolean(user));
    if (prevUid !== nextUid && this.mode === 'daily') {
      this.loadBoardState(false);
    }
  }

  hydrateCloudCompletions(cloudDay: Partial<Record<DifficultyTier, DailyTierCompletion>>): void {
    let updatedCurrent = false;
    for (const t of ['easy', 'medium', 'hard'] as DifficultyTier[]) {
      const comp = cloudDay[t];
      if (!comp) continue;
      if (!this.dailyStore.getCompletion(this.dateKey, t)) {
        this.dailyStore.saveCompletion(comp);
        if (this.mode === 'daily' && this.tier === t) updatedCurrent = true;
      }
    }
    if (updatedCurrent) {
      this.loadBoardState(false);
    }
  }

  setMode(nextMode: YappMode): boolean {
    if (nextMode === this.mode) return false;
    this.mode = nextMode;
    this.loadBoardState(nextMode === 'free');
    return true;
  }

  openDailyTier(tier?: DifficultyTier): void {
    this.mode = 'daily';
    if (tier) this.tier = tier;
    this.loadBoardState(false);
  }

  setTier(nextTier: DifficultyTier): boolean {
    if (nextTier === this.tier) return false;
    this.tier = nextTier;
    this.loadBoardState(this.mode === 'free');
    return true;
  }

  newFreePuzzle(): void {
    this.mode = 'free';
    this.freeSeeds[this.tier] =
      ((this.freeSeeds[this.tier] * 1664525 + 1013904223) >>> 0) % 899999 + 100000;
    this.loadBoardState(false);
  }

  clearPath(): boolean {
    if (this.isBoardBlocked()) return false;
    if (this.mode === 'daily' && this.lockedCompletion) return false;
    if (this.path.length <= 1 && !this.solved) return false;
    if (!this.solved) {
      this.resets += 1;
    } else {
      // Free play retry same board
      this.resets = 0;
      this.backtracks = 0;
      this.startedAtMs = 0;
      this.elapsedSec = 0;
      this.solved = false;
    }
    this.path = [this.board.waypoints[0].cell];
    this.earlyFinishNotice = false;
    this.saveFreeSession();
    return true;
  }

  undoStep(): boolean {
    if (this.solved || this.isBoardBlocked() || this.path.length <= 1) return false;
    this.path.pop();
    this.backtracks += 1;
    this.earlyFinishNotice = false;
    this.saveFreeSession();
    return true;
  }

  tickElapsed(): number {
    if (!this.solved && !this.isBoardBlocked() && this.startedAtMs > 0) {
      this.elapsedSec = Math.max(0, Math.floor((this.now() - this.startedAtMs) / 1000));
    }
    return this.elapsedSec;
  }

  getNextExpectedWaypoint(): number {
    return getNextExpectedWaypoint(this.board, this.path);
  }

  getLegalNextCells(): number[] {
    if (this.solved || this.isBoardBlocked()) return [];
    return listLegalNextCells(this.board, this.path);
  }

  getYesterdaySolution(): { dateKey: string; board: YappBoard } {
    const prevKey = getPreviousDateKey(this.dateKey);
    const board = generateYappBoard(getYappDailySeed(prevKey), this.tier);
    return { dateKey: prevKey, board };
  }

  /**
   * Attempts to extend, retract, or trim the active continuous path to `cellIdx`.
   * Includes smart single-corner L-turn bridging for buttery-smooth mobile finger dragging!
   */
  stepTo(cellIdx: number, options?: { allowTrim?: boolean; allowCornerBridge?: boolean }): YappStepResult {
    const noop: YappStepResult = { changed: false, action: 'noop', wonNow: false, newlyEarned: [] };
    if (this.solved || this.isBoardBlocked()) return noop;
    if (cellIdx < 0 || cellIdx >= this.board.totalCells) return noop;

    const head = this.path[this.path.length - 1];
    if (cellIdx === head) return noop;

    // 1. Retract one step by moving back onto the previous cell
    if (this.path.length >= 2 && cellIdx === this.path[this.path.length - 2]) {
      this.path.pop();
      this.backtracks += 1;
      this.earlyFinishNotice = false;
      this.saveFreeSession();
      return { changed: true, action: 'retract', wonNow: false, newlyEarned: [] };
    }

    // 2. Tap/click an earlier visited cell to trim back to that branch point
    const existingIdx = this.path.indexOf(cellIdx);
    if (existingIdx !== -1) {
      if (options?.allowTrim) {
        this.path = this.path.slice(0, existingIdx + 1);
        this.backtracks += 1;
        this.earlyFinishNotice = false;
        this.saveFreeSession();
        return { changed: true, action: 'trim', wonNow: false, newlyEarned: [] };
      }
      return noop;
    }

    // 3. Direct orthogonal advance
    if (areAdjacent(head, cellIdx, this.board.size)) {
      return this.tryAdvanceSingle(cellIdx);
    }

    // 4. Smart L-corner bridge when fast finger drag cuts a 1-cell diagonal corner
    if (options?.allowCornerBridge) {
      const size = this.board.size;
      const r1 = Math.floor(head / size);
      const c1 = head % size;
      const r2 = Math.floor(cellIdx / size);
      const c2 = cellIdx % size;
      if (Math.abs(r1 - r2) === 1 && Math.abs(c1 - c2) === 1) {
        const candA = r1 * size + c2;
        const candB = r2 * size + c1;
        const canBridgeVia = (mid: number): boolean => {
          if (this.path.includes(mid)) return false;
          if (this.wallSet.has(edgeKey(head, mid)) || this.wallSet.has(edgeKey(mid, cellIdx))) {
            return false;
          }
          const nextWp = this.getNextExpectedWaypoint();
          const midWp = this.wpByCell.get(mid);
          if (midWp !== undefined && midWp !== nextWp) return false;
          const afterMidWp = midWp === nextWp ? nextWp + 1 : nextWp;
          const endWp = this.wpByCell.get(cellIdx);
          if (endWp !== undefined && endWp !== afterMidWp) return false;
          return true;
        };
        const okA = canBridgeVia(candA);
        const okB = canBridgeVia(candB);
        if (okA !== okB) {
          const mid = okA ? candA : candB;
          const rStep1 = this.tryAdvanceSingle(mid);
          if (rStep1.changed && !rStep1.wonNow) {
            return this.tryAdvanceSingle(cellIdx);
          }
          return rStep1;
        }
      }
    }

    return noop;
  }

  private tryAdvanceSingle(cellIdx: number): YappStepResult {
    const noop: YappStepResult = { changed: false, action: 'noop', wonNow: false, newlyEarned: [] };
    const head = this.path[this.path.length - 1];
    if (this.wallSet.has(edgeKey(head, cellIdx))) return noop;

    // Cannot extend past the final waypoint if currently sitting on it
    const finalWp = this.board.waypoints[this.board.waypoints.length - 1];
    if (head === finalWp.cell) return noop;

    const nextWp = this.getNextExpectedWaypoint();
    const wpNum = this.wpByCell.get(cellIdx);
    if (wpNum !== undefined && wpNum !== nextWp) {
      return { changed: false, action: 'blocked_waypoint', wonNow: false, newlyEarned: [] };
    }

    if (this.mode === 'free' && this.startedAtMs === 0) {
      this.startedAtMs = this.now();
    }

    this.path.push(cellIdx);
    const isEndWp = wpNum === finalWp.num;

    if (this.path.length === this.board.totalCells && isEndWp) {
      const verified = verifyYappSolution(this.board, this.path);
      if (verified.solved) {
        this.earlyFinishNotice = false;
        return this.finalizeWin(wpNum);
      }
    }

    // Player reached final waypoint K early with unvisited squares left — show helpful nudge!
    if (isEndWp && this.path.length < this.board.totalCells) {
      this.earlyFinishNotice = true;
      this.saveFreeSession();
      return {
        changed: true,
        action: 'early_finish',
        hitWaypoint: wpNum,
        wonNow: false,
        newlyEarned: [],
      };
    }

    this.earlyFinishNotice = false;
    this.saveFreeSession();
    return {
      changed: true,
      action: 'advance',
      hitWaypoint: wpNum,
      wonNow: false,
      newlyEarned: [],
    };
  }

  private finalizeWin(hitWaypoint?: number): YappStepResult {
    this.solved = true;
    this.tickElapsed();
    const safeSec = Math.max(1, this.elapsedSec);
    const breakdown = calculateYappScore({
      elapsedSec: safeSec,
      backtracks: this.backtracks,
      resets: this.resets,
      tier: this.tier,
    });

    let newlyEarned: AchievementDef[] = [];

    if (this.mode === 'daily' && this.signedInUser && !this.lockedCompletion) {
      const comp: DailyTierCompletion = {
        dateKey: this.dateKey,
        tier: this.tier,
        moves: this.backtracks,
        optimal: 0,
        elapsedSec: safeSec,
        resets: this.resets,
        score: breakdown.total,
        completedAt: new Date(this.now()).toISOString(),
        finalPath: this.path.slice(),
      };
      this.dailyStore.saveCompletion(comp);
      this.lockedCompletion = comp;

      const isTripleSweep = this.getSweepCount() === 3;
      const studioRes = this.studioStore.recordDailyCompletion({
        gameId: 'yapp',
        dateKey: this.dateKey,
        tier: this.tier,
        moves: this.backtracks,
        optimal: 0,
        elapsedSec: safeSec,
        resets: this.resets,
        undos: this.backtracks,
        isTripleSweep,
      });
      newlyEarned = studioRes.newlyEarned;
    }

    this.saveFreeSession();
    return {
      changed: true,
      action: 'advance',
      hitWaypoint,
      wonNow: true,
      flawless: breakdown.flawless,
      newlyEarned,
    };
  }

  getScorePreview() {
    const sec = this.lockedCompletion?.elapsedSec ?? Math.max(1, this.elapsedSec);
    const back = this.lockedCompletion?.moves ?? this.backtracks;
    const resets = this.lockedCompletion?.resets ?? this.resets;
    return calculateYappScore({
      elapsedSec: sec,
      backtracks: back,
      resets,
      tier: this.tier,
    });
  }

  getStudioState(): StudioState {
    return this.studioStore.getState();
  }

  getDayCompletions(): Partial<Record<DifficultyTier, DailyTierCompletion>> {
    return this.dailyStore.getDayCompletions(this.dateKey);
  }

  getSweepCount(): number {
    const day = this.dailyStore.getDayCompletions(this.dateKey);
    return (day.easy ? 1 : 0) + (day.medium ? 1 : 0) + (day.hard ? 1 : 0);
  }

  getNextUnfinishedDailyTier(): DifficultyTier | null {
    const day = this.getDayCompletions();
    for (const t of ['easy', 'medium', 'hard'] as DifficultyTier[]) {
      if (!day[t]) return t;
    }
    return null;
  }

  getSpec() {
    return YAPP_TIER_CONFIG[this.tier];
  }
}
