import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  setDoc,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { formatElapsed } from './dailyClock.ts';
import type { DailyTierCompletion, DifficultyTier } from './dailyStore.ts';
import type { LeaderboardEntry } from './leaderboard.ts';
import {
  avatarUrlForUid,
  buildNewYassProfileDoc,
  buildProfileUpdatePatch,
  generateRandomHandle,
  validateHandle,
} from './profile.ts';

export interface ThreeTenProfile {
  uid: string;
  email: string;
  name: string;
  photoUrl: string;
  nameIsGenerated: boolean;
  photoIsGenerated: boolean;
  provider: 'apple' | 'google' | 'other';
}

export interface PuzzleLeaderboardResponse {
  entries: LeaderboardEntry[];
  live: boolean;
  errorHint?: string;
}

export interface SubmitYarpPayload {
  gameId: 'yarp';
  dateKey: string;
  tier: DifficultyTier;
  movesLog: Array<{ puck: number; dir: 0 | 1 | 2 | 3 }>;
  elapsedSec: number;
  resets: number;
}

export type YadsActionWire =
  | { t: 'c2c'; from: number; idx: number; to: number }
  | { t: 'c2f'; from: number; slot: number }
  | { t: 'c2d'; from: number }
  | { t: 'f2c'; slot: number; to: number }
  | { t: 'f2d'; slot: number }
  | { t: 'lock'; dragon: 'red' | 'green' | 'white' };

export interface SubmitYadsPayload {
  gameId: 'yads';
  dateKey: string;
  tier: DifficultyTier;
  movesLog: YadsActionWire[];
  elapsedSec: number;
  undos: number;
  resets: number;
}

export interface SubmitYappPayload {
  gameId: 'yapp';
  dateKey: string;
  tier: DifficultyTier;
  movesLog: number[];
  elapsedSec: number;
  undos: number;
  resets: number;
}

export type SubmitPuzzlePayload = SubmitYarpPayload | SubmitYadsPayload | SubmitYappPayload;

export interface SubmitYarpResult {
  ok: boolean;
  alreadyLocked?: boolean;
  score?: number;
  rank?: number;
  error?: string;
}

const PROD_CONFIG: FirebaseOptions = {
  apiKey: 'AIzaSyCMECCylwiyBCnbsYvr7NPQwtFOTaxup20',
  appId: '1:209262180728:web:50f05d0b854a31e072708d',
  messagingSenderId: '209262180728',
  projectId: 'yass-solitaire-prod',
  authDomain: 'yass-solitaire-prod.firebaseapp.com',
  storageBucket: 'yass-solitaire-prod.firebasestorage.app',
  measurementId: 'G-DSVKHVZMT8',
};

const NONPROD_CONFIG: FirebaseOptions = {
  apiKey: 'AIzaSyBKgeBTgqqAnW8g7lDu0hn0z0a9Cia6clo',
  appId: '1:738312330924:web:1452740104da3a72c0c909',
  messagingSenderId: '738312330924',
  projectId: 'spidersolitare-a75be',
  authDomain: 'spidersolitare-a75be.firebaseapp.com',
  storageBucket: 'spidersolitare-a75be.appspot.com',
  measurementId: 'G-5VEP9FN03Y',
};

export function resolveFirebaseEnv(): 'prod' | 'nonprod' {
  if (typeof window === 'undefined') return 'prod';
  const params = new URLSearchParams(window.location.search);
  const override = params.get('fb');
  if (override === 'prod' || override === 'nonprod') return override;
  const host = window.location.hostname;
  if (host === 'www.threetenlabs.com' || host === 'threetenlabs.com') return 'prod';
  return 'nonprod';
}

function getFirebaseServices() {
  const env = resolveFirebaseEnv();
  const config = env === 'prod' ? PROD_CONFIG : NONPROD_CONFIG;
  const app = getApps().length > 0 ? getApp() : initializeApp(config);
  return {
    env,
    app,
    auth: getAuth(app),
    db: getFirestore(app),
    functions: getFunctions(app, 'us-central1'),
  };
}

function detectProvider(user: User): 'apple' | 'google' | 'other' {
  const ids = user.providerData.map((p) => p.providerId);
  if (ids.includes('apple.com')) return 'apple';
  if (ids.includes('google.com')) return 'google';
  return 'other';
}

function emailFromProvider(user: User): string {
  if (user.email) return user.email;
  for (const info of user.providerData) {
    if (info.email) return info.email;
  }
  return '';
}

/**
 * Loads the player's shared Y.A.S.S. profile from `users/{uid}`.
 *
 * Follows Y.A.S.S.'s exact privacy contract: never reads `user.displayName` or
 * `user.photoURL` from Google or Apple. Brand-new non-Y.A.S.S. players receive
 * a generated fun handle (`nameIsGenerated: true`) and deterministic Gravatar
 * Robohash (`photoIsGenerated: true`), which they can customize in Edit Profile.
 */
async function loadOrCreateYassProfile(user: User): Promise<ThreeTenProfile> {
  const { db } = getFirebaseServices();
  const ref = doc(db, 'users', user.uid);
  const provider = detectProvider(user);
  const providerEmail = emailFromProvider(user);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
      const backfill: Record<string, unknown> = {};

      let existingName = typeof data.name === 'string' ? data.name.trim() : '';
      let nameIsGenerated = Boolean(data.nameIsGenerated);
      if (!existingName) {
        existingName = generateRandomHandle();
        nameIsGenerated = true;
        backfill.name = existingName;
        backfill.nameIsGenerated = true;
      }

      let existingPhoto = typeof data.photoUrl === 'string' ? data.photoUrl.trim() : '';
      let photoIsGenerated = Boolean(data.photoIsGenerated);
      if (!existingPhoto) {
        existingPhoto = await avatarUrlForUid(user.uid);
        photoIsGenerated = true;
        backfill.photoUrl = existingPhoto;
        backfill.photoIsGenerated = true;
      }

      const existingEmail = typeof data.email === 'string' ? data.email : '';
      const resolvedEmail = existingEmail || providerEmail;
      if (!existingEmail && providerEmail) {
        backfill.email = providerEmail;
      }

      if (Object.keys(backfill).length > 0) {
        await setDoc(ref, backfill, { merge: true });
      }

      return {
        uid: user.uid,
        email: resolvedEmail,
        name: existingName,
        photoUrl: existingPhoto,
        nameIsGenerated,
        photoIsGenerated,
        provider,
      };
    }

    // Brand-new player on web: match Y.A.S.S. AuthService.newProfileData exactly
    const generatedName = generateRandomHandle();
    const photoUrl = await avatarUrlForUid(user.uid);
    const newDoc = buildNewYassProfileDoc({
      uid: user.uid,
      email: providerEmail,
      generatedName,
      photoUrl,
    });
    await setDoc(ref, newDoc, { merge: true });
    return {
      uid: user.uid,
      email: newDoc.email,
      name: newDoc.name,
      photoUrl: newDoc.photoUrl,
      nameIsGenerated: true,
      photoIsGenerated: true,
      provider,
    };
  } catch {
    // Graceful offline fallback — still never exposes provider real name/photo
    const fallbackPhoto = await avatarUrlForUid(user.uid).catch(() => '');
    return {
      uid: user.uid,
      email: providerEmail,
      name: generateRandomHandle(),
      photoUrl: fallbackPhoto,
      nameIsGenerated: true,
      photoIsGenerated: true,
      provider,
    };
  }
}

/**
 * Updates the player's shared handle and/or Gravatar avatar on `users/{uid}`,
 * syncing both ways with Y.A.S.S. and all future Three Ten Labs games.
 */
export async function updateYassProfile(
  current: ThreeTenProfile,
  next: { name: string; photoUrl: string }
): Promise<ThreeTenProfile> {
  const checked = validateHandle(next.name);
  if (!checked.ok) {
    throw new Error(checked.error);
  }
  const patch = buildProfileUpdatePatch({
    currentName: current.name,
    currentPhotoUrl: current.photoUrl,
    nextName: checked.value,
    nextPhotoUrl: next.photoUrl,
  });
  if (Object.keys(patch).length > 0) {
    const { db } = getFirebaseServices();
    await setDoc(doc(db, 'users', current.uid), patch, { merge: true });
  }
  return {
    ...current,
    name: checked.value,
    photoUrl: next.photoUrl,
    nameIsGenerated: 'name' in patch ? false : current.nameIsGenerated,
    photoIsGenerated: 'photoUrl' in patch ? false : current.photoIsGenerated,
  };
}

export function subscribeAuthProfile(
  onChange: (profile: ThreeTenProfile | null, ready: boolean) => void
): () => void {
  const { auth } = getFirebaseServices();
  return onAuthStateChanged(auth, async (user) => {
    // Mirror Y.A.S.S. AuthService.isSignedIn: anonymous guests do not unlock Daily
    if (!user || user.isAnonymous) {
      onChange(null, true);
      return;
    }
    const profile = await loadOrCreateYassProfile(user);
    onChange(profile, true);
  });
}

export async function signInWithAppleWeb(): Promise<ThreeTenProfile> {
  const { auth } = getFirebaseServices();
  const provider = new OAuthProvider('apple.com');
  provider.addScope('email');
  provider.addScope('name');
  const cred = await signInWithPopup(auth, provider);
  return loadOrCreateYassProfile(cred.user);
}

export async function signInWithGoogleWeb(): Promise<ThreeTenProfile> {
  const { auth } = getFirebaseServices();
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  return loadOrCreateYassProfile(cred.user);
}

export async function signOutWeb(): Promise<void> {
  const { auth } = getFirebaseServices();
  await signOut(auth);
}

/**
 * Fetches cloud-synced Daily completions for this user & date from `users/{uid}/puzzleDaily/{game}_{dateKey}`.
 * Already permitted by Y.A.S.S.'s existing `users/{uid}/{rest=**}` owner rule.
 */
export async function fetchCloudDailyCompletions(
  uid: string,
  gameId: string,
  dateKey: string
): Promise<Partial<Record<DifficultyTier, DailyTierCompletion>>> {
  const { db } = getFirebaseServices();
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'puzzleDaily', `${gameId}_${dateKey}`));
    if (!snap.exists()) return {};
    const data = snap.data() as Record<string, unknown>;
    const out: Partial<Record<DifficultyTier, DailyTierCompletion>> = {};
    for (const tier of ['easy', 'medium', 'hard'] as DifficultyTier[]) {
      const entry = data[tier] as Partial<DailyTierCompletion> | undefined;
      if (entry && typeof entry.score === 'number' && typeof entry.moves === 'number') {
        out[tier] = {
          dateKey,
          tier,
          moves: entry.moves,
          optimal: entry.optimal ?? entry.moves,
          elapsedSec: entry.elapsedSec ?? 0,
          resets: entry.resets ?? 0,
          score: entry.score,
          completedAt: entry.completedAt ?? '',
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

interface StoredBoardRow {
  uid: string;
  displayName: string;
  avatar?: string;
  score: number;
  moves: number;
  optimal: number;
  elapsedSec: number;
  isCreator?: boolean;
}

/**
 * Reads today's live leaderboard from `puzzleLeaderboards/{gameId}_{dateKey}_{tier}`.
 * Single document read per view (stores top 50 sorted server-side by submitPuzzleScore).
 */
export async function fetchLiveDailyLeaderboard(params: {
  gameId: string;
  dateKey: string;
  tier: DifficultyTier;
  currentUid: string | null;
  forceServer?: boolean;
}): Promise<PuzzleLeaderboardResponse> {
  const { db } = getFirebaseServices();
  try {
    const boardId = `${params.gameId}_${params.dateKey}_${params.tier}`;
    const ref = doc(db, 'puzzleLeaderboards', boardId);
    const snap = params.forceServer
      ? await getDocFromServer(ref).catch(() => getDoc(ref))
      : await getDoc(ref);
    if (!snap.exists()) {
      return { entries: [], live: true };
    }
    const data = snap.data() as { top?: StoredBoardRow[] };
    const rows = Array.isArray(data.top) ? data.top : [];
    const entries: LeaderboardEntry[] = rows.map((row, idx) => {
      const over = row.moves - row.optimal;
      const isYapp = params.gameId === 'yapp';
      const detail = isYapp
        ? `${formatElapsed(row.elapsedSec)}${row.moves === 0 ? ' · Flawless' : ` · ${row.moves} ${row.moves === 1 ? 'trim' : 'trims'}`}`
        : `${row.moves} moves · ${formatElapsed(row.elapsedSec)}${over === 0 ? ' · Optimal' : ''}`;
      return {
        rank: idx + 1,
        displayName: row.displayName || 'Player',
        avatar: row.avatar || '',
        score: row.score,
        detail,
        isCurrentUser: Boolean(params.currentUid && row.uid === params.currentUid),
        isCreator: Boolean(row.isCreator),
        perfect: isYapp ? row.moves === 0 : over === 0,
      };
    });
    return { entries, live: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { entries: [], live: false, errorHint: msg };
  }
}

/**
 * Calls the isolated `submitPuzzleScore` Cloud Function (`codebase: "puzzles"`),
 * which replays movesLog server-side, verifies the solution, reads `users/{uid}`,
 * and atomically writes the 1-shot official Daily leaderboard entry.
 */
export async function submitDailyPuzzleScore(
  payload: SubmitPuzzlePayload
): Promise<SubmitYarpResult> {
  const { functions } = getFirebaseServices();
  try {
    const fn = httpsCallable<SubmitPuzzlePayload, SubmitYarpResult>(functions, 'submitPuzzleScore');
    const res = await fn(payload);
    return res.data;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to submit score';
    return { ok: false, error: msg };
  }
}
