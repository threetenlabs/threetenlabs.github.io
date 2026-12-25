import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getRemoteConfig } from 'firebase-admin/remote-config';
import { logger } from 'firebase-functions/v2';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { getEasternDateKey, getPreviousDateKey } from '../../src/games/platform/dailyClock.ts';
import type { DifficultyTier } from '../../src/games/platform/dailyStore.ts';
import {
  calculateYadsScore,
  generateYadsDeal,
  getYadsDailySeed,
  verifyYadsSolution,
} from '../../src/games/yads/engine.ts';
import type { YadsAction } from '../../src/games/yads/types.ts';
import {
  calculateYappScore,
  generateYappBoard,
  getYappDailySeed,
  verifyYappSolution,
} from '../../src/games/yapp/engine.ts';
import {
  calculateYarpScore,
  generateBoard,
  getDailySeed,
  verifySolution,
} from '../../src/games/yarp/engine.ts';
import type { DirIndex } from '../../src/games/yarp/types.ts';

initializeApp();

const db = getFirestore();
const VALID_TIERS: ReadonlySet<string> = new Set(['easy', 'medium', 'hard']);

interface StoredBoardRow {
  uid: string;
  displayName: string;
  avatar: string;
  score: number;
  moves: number;
  optimal: number;
  elapsedSec: number;
  resets: number;
  isCreator: boolean;
  submittedAt: string;
}

let cachedCreators: { uids: Set<string>; fetchedAt: number } | null = null;

async function getCreatorUids(): Promise<Set<string>> {
  const now = Date.now();
  if (cachedCreators && now - cachedCreators.fetchedAt < 5 * 60 * 1000) {
    return cachedCreators.uids;
  }
  try {
    const template = await getRemoteConfig().getTemplate();
    const raw =
      (template.parameters?.leaderboard_creator_uids?.defaultValue as { value?: string } | undefined)
        ?.value ?? '';
    const uids = new Set(
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
    cachedCreators = { uids, fetchedAt: now };
    return uids;
  } catch {
    return cachedCreators?.uids ?? new Set();
  }
}

function isAllowedDateKey(dateKey: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
  const today = getEasternDateKey();
  // Allow today ET (plus a 1-day grace window around midnight ET rollover)
  return dateKey === today || dateKey === getPreviousDateKey(today);
}

/**
 * Isolated `puzzles` codebase callable function.
 * - Rejects guests/anonymous accounts (Daily requires Apple or Google sign-in, matching Y.A.S.S.).
 * - Deterministically replays movesLog against the exact daily board to verify the solve server-side.
 * - Reads player's shared Y.A.S.S. profile (`users/{uid}`) for displayName & avatar.
 * - Atomically enforces 1-shot Official Daily lock & maintains top-50 board + user's cloud daily sync.
 */
export const submitPuzzleScore = onCall({ enforceAppCheck: false }, async (request) => {
  const auth = request.auth;
  if (!auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in to submit an Official Daily score.');
  }
  if (auth.token.firebase?.sign_in_provider === 'anonymous') {
    throw new HttpsError('permission-denied', 'Sign in with Apple or Google to post Daily scores.');
  }

  const { gameId, dateKey, tier, movesLog, elapsedSec, undos, resets } = (request.data ?? {}) as {
    gameId?: string;
    dateKey?: string;
    tier?: string;
    movesLog?: unknown[];
    elapsedSec?: number;
    undos?: number;
    resets?: number;
  };

  if (gameId !== 'yarp' && gameId !== 'yads' && gameId !== 'yapp') {
    throw new HttpsError('invalid-argument', `Unsupported gameId: ${String(gameId)}`);
  }
  if (typeof dateKey !== 'string' || !isAllowedDateKey(dateKey)) {
    throw new HttpsError('invalid-argument', `Invalid or closed daily date: ${String(dateKey)}`);
  }
  if (typeof tier !== 'string' || !VALID_TIERS.has(tier)) {
    throw new HttpsError('invalid-argument', `Invalid tier: ${String(tier)}`);
  }
  const maxMoves = gameId === 'yads' ? 600 : gameId === 'yapp' ? 64 : 250;
  if (!Array.isArray(movesLog) || movesLog.length === 0 || movesLog.length > maxMoves) {
    throw new HttpsError('invalid-argument', 'Invalid move log length.');
  }

  const safeElapsed =
    typeof elapsedSec === 'number' && Number.isFinite(elapsedSec)
      ? Math.max(1, Math.min(86400, Math.floor(elapsedSec)))
      : 1;
  const safeUndos =
    typeof undos === 'number' && Number.isFinite(undos)
      ? Math.max(0, Math.min(500, Math.floor(undos)))
      : 0;
  const safeResets =
    typeof resets === 'number' && Number.isFinite(resets)
      ? Math.max(0, Math.min(500, Math.floor(resets)))
      : 0;

  const typedTier = tier as DifficultyTier;
  let verifiedMoves = 0;
  let optimalOrPar = 0;
  let totalScore = 0;

  if (gameId === 'yarp') {
    const board = generateBoard(getDailySeed(dateKey), typedTier);
    const verification = verifySolution(
      board,
      movesLog as Array<{ puck: number; dir: DirIndex }>
    );
    if (!verification.valid || !verification.solved) {
      logger.warn('Rejected invalid Y.A.R.P. solution', {
        uid: auth.uid,
        dateKey,
        tier,
        reason: verification.reason,
      });
      throw new HttpsError('invalid-argument', 'Submitted moves do not solve this board.');
    }
    const optimal = board.optimalMoves.length;
    if (verification.moveCount < optimal) {
      throw new HttpsError('invalid-argument', 'Move count below mathematical optimum.');
    }
    verifiedMoves = verification.moveCount;
    optimalOrPar = optimal;
    totalScore = calculateYarpScore({
      moves: verifiedMoves,
      optimal,
      elapsedSec: safeElapsed,
      resets: safeResets,
      tier: typedTier,
    }).total;
  } else if (gameId === 'yads') {
    const deal = generateYadsDeal(getYadsDailySeed(dateKey), typedTier);
    const verification = verifyYadsSolution(deal, movesLog as YadsAction[]);
    if (!verification.valid || !verification.won) {
      logger.warn('Rejected invalid Y.A.D.S. solution', {
        uid: auth.uid,
        dateKey,
        tier,
        reason: verification.reason,
      });
      throw new HttpsError('invalid-argument', 'Submitted moves do not clear this deal.');
    }
    verifiedMoves = verification.moveCount;
    optimalOrPar = deal.parMoves;
    totalScore = calculateYadsScore({
      moves: verifiedMoves,
      parMoves: deal.parMoves,
      elapsedSec: safeElapsed,
      undos: safeUndos,
      resets: safeResets,
      tier: typedTier,
    }).total;
  } else {
    const board = generateYappBoard(getYappDailySeed(dateKey), typedTier);
    const verification = verifyYappSolution(board, movesLog as number[]);
    if (!verification.valid || !verification.solved) {
      logger.warn('Rejected invalid Y.A.P.P. solution', {
        uid: auth.uid,
        dateKey,
        tier,
        reason: verification.reason,
      });
      throw new HttpsError('invalid-argument', 'Submitted path does not solve this puzzle.');
    }
    verifiedMoves = safeUndos; // tracks trims/backtracks cleanly for leaderboard detail
    optimalOrPar = 0;
    totalScore = calculateYappScore({
      elapsedSec: safeElapsed,
      backtracks: safeUndos,
      resets: safeResets,
      tier: typedTier,
    }).total;
  }

  // Read player's shared Y.A.S.S. profile from users/{uid}
  const userSnap = await db.collection('users').doc(auth.uid).get();
  const userData = userSnap.exists ? (userSnap.data() as Record<string, unknown>) : {};
  const displayName =
    typeof userData.name === 'string' && userData.name.trim().length > 0
      ? userData.name.trim().slice(0, 24)
      : 'Player';
  const avatar = typeof userData.photoUrl === 'string' ? userData.photoUrl : '';
  const creators = await getCreatorUids();
  const isCreator = creators.has(auth.uid);

  const boardId = `${gameId}_${dateKey}_${typedTier}`;
  const boardRef = db.collection('puzzleLeaderboards').doc(boardId);
  const scoreRef = boardRef.collection('scores').doc(auth.uid);
  const userDailyRef = db
    .collection('users')
    .doc(auth.uid)
    .collection('puzzleDaily')
    .doc(`${gameId}_${dateKey}`);

  const submittedAt = new Date().toISOString();
  const row: StoredBoardRow = {
    uid: auth.uid,
    displayName,
    avatar,
    score: totalScore,
    moves: verifiedMoves,
    optimal: optimalOrPar,
    elapsedSec: safeElapsed,
    resets: safeResets,
    isCreator,
    submittedAt,
  };

  const txResult = await db.runTransaction(async (tx) => {
    const existingScore = await tx.get(scoreRef);
    if (existingScore.exists) {
      const prev = existingScore.data() as StoredBoardRow;
      return { alreadyLocked: true, score: prev.score, rank: 0 };
    }

    const boardSnap = await tx.get(boardRef);
    const currentTop: StoredBoardRow[] = boardSnap.exists
      ? (((boardSnap.data() as { top?: StoredBoardRow[] }).top ?? []) as StoredBoardRow[])
      : [];

    const merged = currentTop.filter((r) => r.uid !== auth.uid);
    merged.push(row);
    merged.sort((a, b) => b.score - a.score || a.moves - b.moves || a.elapsedSec - b.elapsedSec);
    const top50 = merged.slice(0, 50);
    const rank = top50.findIndex((r) => r.uid === auth.uid) + 1;

    tx.set(scoreRef, row);
    tx.set(
      boardRef,
      {
        gameId,
        dateKey,
        tier: typedTier,
        optimal: optimalOrPar,
        top: top50,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    tx.set(
      userDailyRef,
      {
        dateKey,
        gameId,
        [typedTier]: {
          dateKey,
          tier: typedTier,
          moves: row.moves,
          optimal: row.optimal,
          elapsedSec: row.elapsedSec,
          resets: row.resets,
          score: row.score,
          completedAt: submittedAt,
        },
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return { alreadyLocked: false, score: row.score, rank };
  });

  return {
    ok: true,
    ...txResult,
  };
});
