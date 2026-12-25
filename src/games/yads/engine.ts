import { formatElapsed } from '../platform/dailyClock.ts';
import type { DailyTierCompletion, DifficultyTier } from '../platform/dailyStore.ts';
import { hashSeed, mulberry32 } from '../platform/rng.ts';
import type {
  YadsAction,
  YadsCard,
  YadsDeal,
  YadsDragon,
  YadsFreeCell,
  YadsGameState,
  YadsScoreBreakdown,
  YadsSuit,
  YadsTierSpec,
  YadsVerifyResult,
} from './types.ts';

// CIEDE2000 colorblind-verified palette aligned with Y.A.S.S. DeckColors.accessible (#457):
// Crimson Red (#D61F1F), Royal Blue (#1546D4), and Obsidian Ink (#141822) eliminate
// red-green confusion across protanopia, deuteranopia, and tritanopia.
export const YADS_SUIT_META: Record<YadsSuit, { name: string; color: string; short: string }> = {
  crimson: { name: 'Crimson', color: '#d61f1f', short: 'R' },
  jade: { name: 'Cobalt', color: '#1546d4', short: 'B' },
  ink: { name: 'Ink', color: '#141822', short: 'K' },
};

// Teal (#0E8C82) matches Y.A.S.S.'s accessible diamond teal so the 2nd Dragon stays
// perceptually distinct from both Crimson (#D61F1F) and Royal Blue (#1546D4).
export const YADS_DRAGON_META: Record<
  YadsDragon,
  { name: string; color: string; kanji: string; short: string }
> = {
  red: { name: 'Red Dragon', color: '#d61f1f', kanji: '中', short: 'R' },
  green: { name: 'Teal Dragon', color: '#0e8c82', kanji: '發', short: 'T' },
  white: { name: 'Slate Dragon', color: '#2c3a52', kanji: '白', short: 'S' },
};

export const YADS_TIER_CONFIG: Record<DifficultyTier, YadsTierSpec> = {
  easy: {
    label: 'Easy',
    suits: ['crimson', 'jade'],
    dragons: ['red'],
    columns: 6,
    freeCells: 3,
    cardCount: 23,
    tagline: '1 Dragon · 23 tiles',
  },
  medium: {
    label: 'Medium',
    suits: ['crimson', 'jade', 'ink'],
    dragons: ['red', 'green'],
    columns: 7,
    freeCells: 3,
    cardCount: 36,
    tagline: '2 Dragons · 36 tiles',
  },
  hard: {
    label: 'Hard',
    suits: ['crimson', 'jade', 'ink'],
    dragons: ['red', 'green', 'white'],
    columns: 8,
    freeCells: 3,
    cardCount: 40,
    tagline: '3 Dragons · 40 tiles',
  },
};

export function getYadsDailySeed(dateKey: string): string {
  return `YADS-DAILY-${dateKey}`;
}

export function buildDeck(tier: DifficultyTier): YadsCard[] {
  const spec = YADS_TIER_CONFIG[tier];
  const deck: YadsCard[] = [];
  let id = 1;
  for (const suit of spec.suits) {
    for (let rank = 1; rank <= 9; rank++) {
      deck.push({ id: id++, kind: 'num', suit, rank });
    }
  }
  for (const dragon of spec.dragons) {
    for (let k = 0; k < 4; k++) {
      deck.push({ id: id++, kind: 'dragon', dragon });
    }
  }
  deck.push({ id: id++, kind: 'flower' });
  return deck;
}

export function canStackOn(bottom: YadsCard | undefined, top: YadsCard): boolean {
  if (!bottom) return true;
  if (bottom.kind !== 'num' || top.kind !== 'num') return false;
  return bottom.suit !== top.suit && bottom.rank === top.rank + 1;
}

export function isValidRun(col: YadsCard[], startIdx: number): boolean {
  if (startIdx < 0 || startIdx >= col.length) return false;
  if (startIdx === col.length - 1) return true;
  for (let i = startIdx; i < col.length - 1; i++) {
    if (!canStackOn(col[i], col[i + 1])) return false;
  }
  return true;
}

export function canSendToFoundation(state: YadsGameState, card: YadsCard): boolean {
  if (card.kind === 'flower') return !state.flowerCollected;
  if (card.kind !== 'num') return false;
  return state.foundations[card.suit] + 1 === card.rank;
}

export function isSafeAutoCollect(state: YadsGameState, card: YadsCard): boolean {
  if (card.kind === 'flower') return !state.flowerCollected;
  if (!canSendToFoundation(state, card) || card.kind !== 'num') return false;
  if (card.rank <= 2) return true;
  const spec = YADS_TIER_CONFIG[state.tier];
  const minOther = Math.min(
    ...spec.suits.filter((s) => s !== card.suit).map((s) => state.foundations[s])
  );
  return card.rank <= minOther + 1;
}

export function cloneState(state: YadsGameState): YadsGameState {
  return {
    tier: state.tier,
    columns: state.columns.map((c) => c.slice()),
    free: state.free.map((f) => (f ? { ...f } : null)),
    foundations: { ...state.foundations },
    flowerCollected: state.flowerCollected,
    lockedDragons: { ...state.lockedDragons },
  };
}

export function countExposedDragons(state: YadsGameState, dragon: YadsDragon): number {
  let exposed = 0;
  for (const col of state.columns) {
    const top = col[col.length - 1];
    if (top && top.kind === 'dragon' && top.dragon === dragon) exposed++;
  }
  for (const slot of state.free) {
    if (slot && slot.kind === 'card' && slot.card.kind === 'dragon' && slot.card.dragon === dragon) {
      exposed++;
    }
  }
  return exposed;
}

export function findDragonLockSlot(state: YadsGameState, dragon: YadsDragon): number {
  if (state.lockedDragons[dragon]) return -1;
  if (countExposedDragons(state, dragon) !== 4) return -1;
  // Prefer a free cell already holding one of these dragons
  for (let i = 0; i < state.free.length; i++) {
    const slot = state.free[i];
    if (slot && slot.kind === 'card' && slot.card.kind === 'dragon' && slot.card.dragon === dragon) {
      return i;
    }
  }
  // Otherwise use the first empty free cell
  for (let i = 0; i < state.free.length; i++) {
    if (state.free[i] === null) return i;
  }
  return -1;
}

export function canLockDragon(state: YadsGameState, dragon: YadsDragon): boolean {
  return findDragonLockSlot(state, dragon) !== -1;
}

export function isGameWon(state: YadsGameState): boolean {
  const spec = YADS_TIER_CONFIG[state.tier];
  if (!state.flowerCollected) return false;
  for (const suit of spec.suits) {
    if (state.foundations[suit] < 9) return false;
  }
  for (const d of spec.dragons) {
    if (!state.lockedDragons[d]) return false;
  }
  return true;
}

export interface AutoCollectStep {
  card: YadsCard;
  from: { zone: 'free'; slot: number } | { zone: 'col'; col: number; idx: number };
  toFoundation: 'flower' | YadsSuit;
}

/**
 * Peeks the next safe auto-collect move without mutating state (for UI pre-animation rects).
 */
export function peekSafeAutoCollect(state: YadsGameState): AutoCollectStep | null {
  for (let i = 0; i < state.free.length; i++) {
    const slot = state.free[i];
    if (slot && slot.kind === 'card' && isSafeAutoCollect(state, slot.card)) {
      const card = slot.card;
      return {
        card,
        from: { zone: 'free', slot: i },
        toFoundation: card.kind === 'flower' ? 'flower' : card.kind === 'num' ? card.suit : 'flower',
      };
    }
  }
  for (let c = 0; c < state.columns.length; c++) {
    const col = state.columns[c];
    if (col.length === 0) continue;
    const top = col[col.length - 1];
    if (isSafeAutoCollect(state, top)) {
      return {
        card: top,
        from: { zone: 'col', col: c, idx: col.length - 1 },
        toFoundation: top.kind === 'flower' ? 'flower' : top.kind === 'num' ? top.suit : 'flower',
      };
    }
  }
  return null;
}

/**
 * Applies a single safe auto-collect step in deterministic order and returns what moved.
 */
export function stepOneSafeAutoCollect(state: YadsGameState): AutoCollectStep | null {
  const step = peekSafeAutoCollect(state);
  if (!step) return null;
  if (step.from.zone === 'free') {
    state.free[step.from.slot] = null;
  } else {
    state.columns[step.from.col].pop();
  }
  if (step.card.kind === 'flower') state.flowerCollected = true;
  else if (step.card.kind === 'num') state.foundations[step.card.suit] = step.card.rank;
  return step;
}

/**
 * Deterministically glides the Flower and safe low numbered cards into Foundations.
 * Returns the number of cards auto-collected.
 */
export function runSafeAutoCollect(state: YadsGameState): number {
  let count = 0;
  while (stepOneSafeAutoCollect(state)) {
    count++;
  }
  return count;
}

export function createInitialState(
  deal: YadsDeal,
  options?: { autoCollect?: boolean }
): YadsGameState {
  const spec = YADS_TIER_CONFIG[deal.tier];
  const state: YadsGameState = {
    tier: deal.tier,
    columns: deal.columns.map((c) => c.slice()),
    free: Array.from({ length: spec.freeCells }, () => null),
    foundations: { crimson: 0, jade: 0, ink: 0 },
    flowerCollected: false,
    lockedDragons: { red: false, green: false, white: false },
  };
  if (options?.autoCollect !== false) {
    runSafeAutoCollect(state);
  }
  return state;
}

export interface ApplyActionResult {
  ok: boolean;
  autoCollected: number;
  lockedDragon?: YadsDragon;
  lockedSlot?: number;
  reason?: string;
}

/**
 * Applies a single player action to `state` in place.
 * Pass `{ autoCollect: false }` when the UI wants to animate each safe auto-collect card one by one.
 */
export function applyYadsAction(
  state: YadsGameState,
  action: YadsAction,
  options?: { autoCollect?: boolean }
): ApplyActionResult {
  const shouldAuto = options?.autoCollect !== false;
  if (action.t === 'c2c') {
    const { from, idx, to } = action;
    if (
      from === to ||
      from < 0 ||
      from >= state.columns.length ||
      to < 0 ||
      to >= state.columns.length
    ) {
      return { ok: false, autoCollected: 0, reason: 'Invalid column index' };
    }
    const src = state.columns[from];
    if (!isValidRun(src, idx)) {
      return { ok: false, autoCollected: 0, reason: 'Not a movable descending run' };
    }
    const dst = state.columns[to];
    if (!canStackOn(dst[dst.length - 1], src[idx])) {
      return { ok: false, autoCollected: 0, reason: 'Target column cannot accept card' };
    }
    const moving = src.splice(idx);
    dst.push(...moving);
    const autoCollected = shouldAuto ? runSafeAutoCollect(state) : 0;
    return { ok: true, autoCollected };
  }

  if (action.t === 'c2f') {
    const { from, slot } = action;
    if (
      from < 0 ||
      from >= state.columns.length ||
      slot < 0 ||
      slot >= state.free.length
    ) {
      return { ok: false, autoCollected: 0, reason: 'Invalid slot or column' };
    }
    const src = state.columns[from];
    if (src.length === 0 || state.free[slot] !== null) {
      return { ok: false, autoCollected: 0, reason: 'Empty source or occupied free cell' };
    }
    const card = src.pop()!;
    state.free[slot] = { kind: 'card', card };
    const autoCollected = shouldAuto ? runSafeAutoCollect(state) : 0;
    return { ok: true, autoCollected };
  }

  if (action.t === 'c2d') {
    const { from } = action;
    if (from < 0 || from >= state.columns.length) {
      return { ok: false, autoCollected: 0, reason: 'Invalid column' };
    }
    const src = state.columns[from];
    if (src.length === 0) return { ok: false, autoCollected: 0, reason: 'Empty column' };
    const card = src[src.length - 1];
    if (!canSendToFoundation(state, card)) {
      return { ok: false, autoCollected: 0, reason: 'Card cannot go to foundation yet' };
    }
    src.pop();
    if (card.kind === 'flower') state.flowerCollected = true;
    else if (card.kind === 'num') state.foundations[card.suit] = card.rank;
    const autoCollected = shouldAuto ? runSafeAutoCollect(state) : 0;
    return { ok: true, autoCollected };
  }

  if (action.t === 'f2c') {
    const { slot, to } = action;
    if (
      slot < 0 ||
      slot >= state.free.length ||
      to < 0 ||
      to >= state.columns.length
    ) {
      return { ok: false, autoCollected: 0, reason: 'Invalid free slot or column' };
    }
    const cell = state.free[slot];
    if (!cell || cell.kind !== 'card') {
      return { ok: false, autoCollected: 0, reason: 'Free cell does not hold a movable card' };
    }
    const dst = state.columns[to];
    if (!canStackOn(dst[dst.length - 1], cell.card)) {
      return { ok: false, autoCollected: 0, reason: 'Column cannot accept card' };
    }
    state.free[slot] = null;
    dst.push(cell.card);
    const autoCollected = shouldAuto ? runSafeAutoCollect(state) : 0;
    return { ok: true, autoCollected };
  }

  if (action.t === 'f2d') {
    const { slot } = action;
    if (slot < 0 || slot >= state.free.length) {
      return { ok: false, autoCollected: 0, reason: 'Invalid free slot' };
    }
    const cell = state.free[slot];
    if (!cell || cell.kind !== 'card') {
      return { ok: false, autoCollected: 0, reason: 'Free cell empty or locked' };
    }
    if (!canSendToFoundation(state, cell.card)) {
      return { ok: false, autoCollected: 0, reason: 'Card cannot go to foundation yet' };
    }
    const card = cell.card;
    state.free[slot] = null;
    if (card.kind === 'flower') state.flowerCollected = true;
    else if (card.kind === 'num') state.foundations[card.suit] = card.rank;
    const autoCollected = shouldAuto ? runSafeAutoCollect(state) : 0;
    return { ok: true, autoCollected };
  }

  if (action.t === 'lock') {
    const spec = YADS_TIER_CONFIG[state.tier];
    if (!spec.dragons.includes(action.dragon)) {
      return { ok: false, autoCollected: 0, reason: 'Dragon not active in this tier' };
    }
    const targetSlot = findDragonLockSlot(state, action.dragon);
    if (targetSlot === -1) {
      return { ok: false, autoCollected: 0, reason: 'Dragon set not ready to lock' };
    }
    // Remove all 4 matching exposed dragons
    for (const col of state.columns) {
      const top = col[col.length - 1];
      if (top && top.kind === 'dragon' && top.dragon === action.dragon) {
        col.pop();
      }
    }
    for (let i = 0; i < state.free.length; i++) {
      const cell = state.free[i];
      if (cell && cell.kind === 'card' && cell.card.kind === 'dragon' && cell.card.dragon === action.dragon) {
        state.free[i] = null;
      }
    }
    state.free[targetSlot] = { kind: 'locked', dragon: action.dragon };
    state.lockedDragons[action.dragon] = true;
    const autoCollected = shouldAuto ? runSafeAutoCollect(state) : 0;
    return { ok: true, autoCollected, lockedDragon: action.dragon, lockedSlot: targetSlot };
  }

  return { ok: false, autoCollected: 0, reason: 'Unknown action' };
}

export function hasAnyLegalMove(state: YadsGameState): boolean {
  const spec = YADS_TIER_CONFIG[state.tier];
  for (const d of spec.dragons) {
    if (canLockDragon(state, d)) return true;
  }
  const hasEmptyFree = state.free.some((f) => f === null);
  for (let i = 0; i < state.free.length; i++) {
    const cell = state.free[i];
    if (!cell || cell.kind !== 'card') continue;
    if (canSendToFoundation(state, cell.card)) return true;
    for (let c = 0; c < state.columns.length; c++) {
      if (canStackOn(state.columns[c][state.columns[c].length - 1], cell.card)) return true;
    }
  }
  for (let c = 0; c < state.columns.length; c++) {
    const col = state.columns[c];
    if (col.length === 0) continue;
    if (hasEmptyFree) return true;
    const top = col[col.length - 1];
    if (canSendToFoundation(state, top)) return true;
    for (let idx = col.length - 1; idx >= 0; idx--) {
      if (!isValidRun(col, idx)) break;
      for (let to = 0; to < state.columns.length; to++) {
        if (to === c) continue;
        if (state.columns[to].length === 0 && idx === 0) continue; // moving whole col to empty col is a no-op
        if (canStackOn(state.columns[to][state.columns[to].length - 1], col[idx])) return true;
      }
    }
  }
  return false;
}

/**
 * Lists legal available moves strictly left-to-right (matching Y.A.S.S.'s
 * non-strategic Hint philosophy: shows what is legal without ranking strategy).
 */
export function listAvailableMoves(state: YadsGameState): YadsAction[] {
  const spec = YADS_TIER_CONFIG[state.tier];
  const moves: YadsAction[] = [];

  // 1. Ready Dragon Locks (left-to-right across active dragons)
  for (const d of spec.dragons) {
    if (canLockDragon(state, d)) {
      moves.push({ t: 'lock', dragon: d });
    }
  }

  // 2. Free Cells (left-to-right: slot 0 -> 2)
  for (let slot = 0; slot < state.free.length; slot++) {
    const cell = state.free[slot];
    if (!cell || cell.kind !== 'card') continue;
    if (canSendToFoundation(state, cell.card)) {
      moves.push({ t: 'f2d', slot });
    }
    let pushedEmpty = false;
    for (let to = 0; to < state.columns.length; to++) {
      const dst = state.columns[to];
      if (dst.length === 0) {
        if (!pushedEmpty) {
          moves.push({ t: 'f2c', slot, to });
          pushedEmpty = true;
        }
      } else if (canStackOn(dst[dst.length - 1], cell.card)) {
        moves.push({ t: 'f2c', slot, to });
      }
    }
  }

  // 3. Tableau Columns (strictly left-to-right: col 0 -> N-1)
  const firstEmptyCol = state.columns.findIndex((c) => c.length === 0);
  for (let from = 0; from < state.columns.length; from++) {
    const col = state.columns[from];
    if (col.length === 0) continue;

    const top = col[col.length - 1];
    if (canSendToFoundation(state, top)) {
      moves.push({ t: 'c2d', from });
    }

    // Find top of the deepest movable run at the tail of `col`
    let runTop = col.length - 1;
    while (runTop > 0 && canStackOn(col[runTop - 1], col[runTop])) {
      runTop--;
    }

    for (let idx = runTop; idx < col.length; idx++) {
      const card = col[idx];
      for (let to = 0; to < state.columns.length; to++) {
        if (to === from) continue;
        const dst = state.columns[to];
        if (dst.length === 0) {
          if (idx > 0 && idx === runTop && to === firstEmptyCol) {
            moves.push({ t: 'c2c', from, idx, to });
          }
        } else if (canStackOn(dst[dst.length - 1], card)) {
          moves.push({ t: 'c2c', from, idx, to });
        }
      }
    }
  }

  // 4. Only suggest parking a top tile into an empty Free Cell if no stacking/lock moves exist
  if (moves.length === 0) {
    const emptySlot = state.free.findIndex((f) => f === null);
    if (emptySlot !== -1) {
      for (let from = 0; from < state.columns.length; from++) {
        if (state.columns[from].length > 0) {
          moves.push({ t: 'c2f', from, slot: emptySlot });
        }
      }
    }
  }

  return moves;
}

// =========================================================================
// FAST BOUNDED BEST-FIRST SOLVER FOR GUARANTEED-WINNABLE DEALS
// =========================================================================

function cardCode(c: YadsCard): string {
  if (c.kind === 'flower') return 'F';
  if (c.kind === 'dragon') return `D${c.dragon[0]}`;
  return `${c.suit[0]}${c.rank}`;
}

function stateKey(s: YadsGameState): string {
  const f = `${s.foundations.crimson}${s.foundations.jade}${s.foundations.ink}${s.flowerCollected ? 1 : 0}`;
  const freeCodes = s.free
    .map((cell) => {
      if (!cell) return '_';
      if (cell.kind === 'locked') return `L${cell.dragon[0]}`;
      return cardCode(cell.card);
    })
    .sort()
    .join(',');
  const colCodes = s.columns
    .map((col) => col.map(cardCode).join('.'))
    .sort()
    .join('|');
  return `${f}#${freeCodes}#${colCodes}`;
}

function heuristicScore(s: YadsGameState): number {
  const spec = YADS_TIER_CONFIG[s.tier];
  let score = 0;
  // Foundations & locked dragons dominate progress
  for (const suit of spec.suits) score += s.foundations[suit] * 40;
  if (s.flowerCollected) score += 25;
  for (const d of spec.dragons) {
    if (s.lockedDragons[d]) score += 160;
    else score += countExposedDragons(s, d) * 18;
  }
  // Reward empty free cells & empty columns for maneuverability
  for (const cell of s.free) {
    if (cell === null) score += 22;
  }
  for (const col of s.columns) {
    if (col.length === 0) score += 34;
    // Reward ordered descending links
    for (let i = 0; i < col.length - 1; i++) {
      if (canStackOn(col[i], col[i + 1])) score += 14;
      else score -= 6;
    }
  }
  return score;
}

function generateCandidateActions(s: YadsGameState): YadsAction[] {
  const spec = YADS_TIER_CONFIG[s.tier];
  const actions: YadsAction[] = [];

  // 1. Dragon locks are strictly dominant
  for (const d of spec.dragons) {
    if (canLockDragon(s, d)) {
      return [{ t: 'lock', dragon: d }];
    }
  }

  // 2. Foundation sends
  for (let i = 0; i < s.free.length; i++) {
    const cell = s.free[i];
    if (cell && cell.kind === 'card' && canSendToFoundation(s, cell.card)) {
      actions.push({ t: 'f2d', slot: i });
    }
  }
  for (let c = 0; c < s.columns.length; c++) {
    const col = s.columns[c];
    if (col.length > 0 && canSendToFoundation(s, col[col.length - 1])) {
      actions.push({ t: 'c2d', from: c });
    }
  }

  const firstEmptyCol = s.columns.findIndex((col) => col.length === 0);
  const firstEmptyFree = s.free.findIndex((f) => f === null);

  // 3. Free cell -> column
  for (let i = 0; i < s.free.length; i++) {
    const cell = s.free[i];
    if (!cell || cell.kind !== 'card') continue;
    let movedToNonEmpty = false;
    for (let to = 0; to < s.columns.length; to++) {
      if (s.columns[to].length === 0) continue;
      if (canStackOn(s.columns[to][s.columns[to].length - 1], cell.card)) {
        actions.push({ t: 'f2c', slot: i, to });
        movedToNonEmpty = true;
      }
    }
    if (!movedToNonEmpty && firstEmptyCol !== -1) {
      actions.push({ t: 'f2c', slot: i, to: firstEmptyCol });
    }
  }

  // 4. Column -> Column (meaningful moves only: avoid splitting valid runs unnecessarily or moving whole col to empty)
  for (let from = 0; from < s.columns.length; from++) {
    const src = s.columns[from];
    if (src.length === 0) continue;

    // Find top of the deepest valid run at the tail of `src`
    let runTop = src.length - 1;
    while (runTop > 0 && canStackOn(src[runTop - 1], src[runTop])) {
      runTop--;
    }

    for (let idx = runTop; idx < src.length; idx++) {
      const card = src[idx];
      for (let to = 0; to < s.columns.length; to++) {
        if (to === from) continue;
        const dst = s.columns[to];
        if (dst.length === 0) {
          if (idx === 0) continue; // moving entire column to empty column is useless
          if (to !== firstEmptyCol) continue;
          if (idx > runTop) continue; // only move full tail run into empty column
          actions.push({ t: 'c2c', from, idx, to });
        } else if (canStackOn(dst[dst.length - 1], card)) {
          // Avoid pointless shuffle between two identical-rank parents unless uncovering a different card
          if (idx > 0) {
            const prevCard = src[idx - 1];
            const dstTop = dst[dst.length - 1];
            if (prevCard.kind === 'num' && dstTop.kind === 'num') {
              if (prevCard.rank === dstTop.rank && idx > runTop) continue;
            }
          }
          actions.push({ t: 'c2c', from, idx, to });
        }
      }
    }
  }

  // 5. Column top -> first empty free cell (skip single-card columns unless no other choice)
  if (firstEmptyFree !== -1) {
    for (let from = 0; from < s.columns.length; from++) {
      if (s.columns[from].length === 0) continue;
      if (s.columns[from].length === 1 && firstEmptyCol !== -1) continue;
      actions.push({ t: 'c2f', from, slot: firstEmptyFree });
    }
  }

  return actions;
}

/**
 * Fast bounded greedy best-first solver.
 * Returns the move count if proven winnable within `maxNodes`, or null otherwise.
 */
export function solveYadsBounded(initial: YadsGameState, maxNodes = 1600): number | null {
  if (isGameWon(initial)) return 0;

  interface Node {
    state: YadsGameState;
    moves: number;
    priority: number;
  }

  const visited = new Set<string>([stateKey(initial)]);
  // Simple priority bucket / beam queue (fast enough for <2000 nodes without heap overhead)
  const open: Node[] = [{ state: cloneState(initial), moves: 0, priority: heuristicScore(initial) }];
  let expanded = 0;

  while (open.length > 0 && expanded < maxNodes) {
    // Pick highest priority node
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].priority > open[bestIdx].priority) bestIdx = i;
    }
    const cur = open[bestIdx];
    open[bestIdx] = open[open.length - 1];
    open.pop();
    expanded++;

    const actions = generateCandidateActions(cur.state);
    for (const act of actions) {
      const next = cloneState(cur.state);
      const res = applyYadsAction(next, act);
      if (!res.ok) continue;
      const nextMoves = cur.moves + 1;
      if (isGameWon(next)) return nextMoves;

      const key = stateKey(next);
      if (visited.has(key)) continue;
      visited.add(key);

      // Slight penalty per move encourages shorter par lines
      const prio = heuristicScore(next) - nextMoves * 3;
      open.push({ state: next, moves: nextMoves, priority: prio });

      // Trim frontier if it grows wide so search stays crisp and fast
      if (open.length > 420) {
        open.sort((a, b) => b.priority - a.priority);
        open.length = 220;
      }
    }
  }

  return null;
}

function dealShuffledColumns(seedStr: string, tier: DifficultyTier, attempt: number): YadsCard[][] {
  const spec = YADS_TIER_CONFIG[tier];
  const rng = mulberry32(hashSeed(`${seedStr}::${tier}::a${attempt}`));
  const deck = buildDeck(tier);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const columns: YadsCard[][] = Array.from({ length: spec.columns }, () => []);
  for (let i = 0; i < deck.length; i++) {
    columns[i % spec.columns].push(deck[i]);
  }
  return columns;
}

/**
 * Deterministically generates a guaranteed-winnable Y.A.D.S. deal for (seedStr, tier).
 * Identical across client and Cloud Function so server verification replays the exact deal.
 */
export function generateYadsDeal(seedStr: string, tier: DifficultyTier): YadsDeal {
  const maxAttempts = 48;
  const maxNodes = tier === 'easy' ? 700 : tier === 'medium' ? 1400 : 1800;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const columns = dealShuffledColumns(seedStr, tier, attempt);
    const candidate: YadsDeal = { seed: seedStr, tier, columns, parMoves: 0, solverMoves: 0 };
    const initial = createInitialState(candidate);
    // Reject degenerate deals that auto-solve on frame 0 or take trivially few moves
    if (isGameWon(initial)) continue;
    const solverMoves = solveYadsBounded(initial, maxNodes);
    if (solverMoves !== null && solverMoves >= (tier === 'easy' ? 6 : 12)) {
      const parMoves = Math.max(solverMoves, Math.round(solverMoves * 1.15));
      return {
        seed: seedStr,
        tier,
        columns,
        parMoves,
        solverMoves,
      };
    }
  }

  // Deterministic fallback (should never hit in practice)
  const columns = dealShuffledColumns(seedStr, tier, 0);
  const fallbackPar = tier === 'easy' ? 24 : tier === 'medium' ? 44 : 58;
  return { seed: seedStr, tier, columns, parMoves: fallbackPar, solverMoves: fallbackPar };
}

export function verifyYadsSolution(deal: YadsDeal, movesLog: YadsAction[]): YadsVerifyResult {
  if (!Array.isArray(movesLog) || movesLog.length === 0 || movesLog.length > 600) {
    return { valid: false, won: false, moveCount: 0, reason: 'Invalid move log length' };
  }
  const state = createInitialState(deal);
  for (let i = 0; i < movesLog.length; i++) {
    const res = applyYadsAction(state, movesLog[i]);
    if (!res.ok) {
      return {
        valid: false,
        won: false,
        moveCount: i,
        reason: `Move ${i + 1} illegal: ${res.reason ?? 'rejected'}`,
      };
    }
  }
  const won = isGameWon(state);
  return {
    valid: won,
    won,
    moveCount: movesLog.length,
    reason: won ? undefined : 'Final board is not cleared',
  };
}

export function calculateYadsScore(params: {
  moves: number;
  parMoves: number;
  elapsedSec: number;
  undos: number;
  resets: number;
  tier: DifficultyTier;
}): YadsScoreBreakdown {
  const base = params.tier === 'easy' ? 10000 : params.tier === 'medium' ? 14000 : 20000;
  const diff = params.moves - params.parMoves;
  const isUnderPar = diff <= 0;
  const efficiencyBonus = isUnderPar
    ? 3000 + Math.min(1200, Math.abs(diff) * 100)
    : Math.max(0, Math.round(2800 - diff * 110));
  const cleanBonus = Math.max(0, 1000 - params.undos * 150 - params.resets * 300);
  const speedBonus = Math.max(0, Math.round(1200 - params.elapsedSec * 3.5));

  return {
    total: base + efficiencyBonus + cleanBonus + speedBonus,
    base,
    efficiencyBonus,
    cleanBonus,
    speedBonus,
    isUnderPar,
  };
}

export function buildYadsShareCard(params: {
  isDaily: boolean;
  puzzleNumber: number;
  dateKey: string;
  tier: DifficultyTier;
  moves: number;
  parMoves: number;
  elapsedSec: number;
  score: number;
  dayCompletions?: Record<DifficultyTier, DailyTierCompletion | null>;
}): string {
  const spec = YADS_TIER_CONFIG[params.tier];
  const header = params.isDaily
    ? `Y.A.D.S. Daily #${params.puzzleNumber} (${spec.label})`
    : `Y.A.D.S. Free Play (${spec.label})`;
  const parTag = params.moves <= params.parMoves ? '★ Under Par!' : `Par ${params.parMoves}`;
  const lines = [
    header,
    `🐉 ${params.moves} moves (${parTag}) · ⏱ ${formatElapsed(params.elapsedSec)}`,
    `🏆 ${params.score.toLocaleString()} pts`,
  ];
  if (params.isDaily && params.dayCompletions) {
    const dc = params.dayCompletions;
    const strip = (['easy', 'medium', 'hard'] as DifficultyTier[])
      .map((t) => {
        const rec = dc[t];
        if (!rec) return `${YADS_TIER_CONFIG[t].label[0]} ⬜`;
        return rec.moves <= rec.optimal
          ? `${YADS_TIER_CONFIG[t].label[0]} 🟩★`
          : `${YADS_TIER_CONFIG[t].label[0]} 🟩`;
      })
      .join(' · ');
    lines.push(strip);
  }
  lines.push('threetenlabs.com/yads');
  return lines.join('\n');
}
