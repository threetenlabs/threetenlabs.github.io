/**
 * Shared Three Ten Labs / Y.A.S.S. player identity helpers.
 *
 * Mirrors Y.A.S.S.'s exact privacy rule (AuthService.newProfileData &
 * helper.dart):
 *  - Never reads real displayName or photoURL from Google / Apple so a player's
 *    real name and face are never silently published to public leaderboards.
 *  - Every brand-new account starts with a fun generated handle
 *    (`nameIsGenerated: true`) and a deterministic Gravatar Robohash derived
 *    from SHA-256(uid) (`photoIsGenerated: true`).
 *  - Players customize their handle and choose from Y.A.S.S.'s 4 Gravatar
 *    styles (`robohash`, `monsterid`, `wavatar`, `retro`) in Edit Profile.
 */

export const GRAVATAR_STYLES = ['robohash', 'monsterid', 'wavatar', 'retro'] as const;
export type GravatarStyle = (typeof GRAVATAR_STYLES)[number];
export const DEFAULT_GRAVATAR_STYLE: GravatarStyle = 'robohash';

export const GRAVATAR_STYLE_LABELS: Record<GravatarStyle, string> = {
  robohash: 'Robot',
  monsterid: 'Monster',
  wavatar: 'Wavatar',
  retro: 'Retro',
};

const HANDLE_ADJECTIVES = [
  'Amber', 'Brisk', 'Calm', 'Clever', 'Cobalt', 'Crisp', 'Daring', 'Deft',
  'Eager', 'Frost', 'Gilded', 'Grand', 'Keen', 'Lively', 'Lucky', 'Maple',
  'Misty', 'Nimble', 'Noble', 'North', 'Quiet', 'Rapid', 'Ruby', 'Sharp',
  'Silver', 'Sleek', 'Solar', 'Steady', 'Stout', 'Sunny', 'Swift', 'Velvet',
  'Vivid', 'Warm', 'Wild', 'Witty',
] as const;

const HANDLE_NOUNS = [
  'Badger', 'Beacon', 'Cedar', 'Comet', 'Condor', 'Coyote', 'Crane', 'Drift',
  'Falcon', 'Finch', 'Fjord', 'Fox', 'Glacier', 'Harbor', 'Hawk', 'Heron',
  'Kestrel', 'Lantern', 'Lynx', 'Marten', 'Moose', 'Osprey', 'Otter', 'Owl',
  'Puffin', 'Quartz', 'Raven', 'Ridge', 'Robin', 'Salmon', 'Signal', 'Spruce',
  'Summit', 'Timber', 'Tundra', 'Wren',
] as const;

// Baseline profanity blocklist matching Y.A.S.S.'s username guard intent.
const BLOCKED_TERMS = [
  'anal', 'anus', 'arsehole', 'asshole', 'bastard', 'bitch', 'blowjob',
  'bollocks', 'boner', 'bullshit', 'chink', 'clit', 'cock', 'coon', 'cunt',
  'dick', 'dildo', 'dyke', 'fag', 'faggot', 'fuck', 'handjob', 'hitler',
  'jizz', 'kike', 'nazi', 'nigga', 'nigger', 'orgasm', 'penis', 'piss',
  'porn', 'prick', 'pussy', 'rape', 'rapist', 'retard', 'scrotum', 'shit',
  'slut', 'spic', 'tits', 'twat', 'vagina', 'wank', 'whore',
] as const;

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input.trim());
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Exact equivalent of Y.A.S.S.'s `avatarUrlForUid(uid, style)` in `lib/app/helper.dart`.
 */
export async function avatarUrlForUid(
  uid: string,
  style: GravatarStyle = DEFAULT_GRAVATAR_STYLE
): Promise<string> {
  const hash = await sha256Hex(uid);
  return `https://gravatar.com/avatar/${hash}?d=${style}&s=200`;
}

export function detectGravatarStyle(photoUrl: string): GravatarStyle {
  if (photoUrl.includes('monsterid')) return 'monsterid';
  if (photoUrl.includes('wavatar')) return 'wavatar';
  if (photoUrl.includes('retro')) return 'retro';
  return 'robohash';
}

export function generateRandomHandle(rng: () => number = Math.random): string {
  const adj = HANDLE_ADJECTIVES[Math.floor(rng() * HANDLE_ADJECTIVES.length) % HANDLE_ADJECTIVES.length];
  const noun = HANDLE_NOUNS[Math.floor(rng() * HANDLE_NOUNS.length) % HANDLE_NOUNS.length];
  const num = Math.floor(rng() * 90) + 10; // 10..99
  return `${adj}${noun}${num}`;
}

export type HandleValidationResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

export function validateHandle(raw: string): HandleValidationResult {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 3) {
    return { ok: false, error: 'Handle must be at least 3 characters.' };
  }
  if (cleaned.length > 25) {
    return { ok: false, error: 'Handle must be 25 characters or fewer.' };
  }
  if (!/^[a-zA-Z0-9 _.-]+$/.test(cleaned)) {
    return {
      ok: false,
      error: 'Use letters, numbers, spaces, hyphens, periods, or underscores.',
    };
  }
  const normalized = cleaned.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (BLOCKED_TERMS.some((term) => normalized.includes(term))) {
    return { ok: false, error: 'Please pick a different display name.' };
  }
  return { ok: true, value: cleaned };
}

export interface NewYassProfileDoc {
  uid: string;
  email: string;
  name: string;
  nameIsGenerated: true;
  photoUrl: string;
  photoIsGenerated: true;
  svgString: string;
}

/**
 * Pure builder mirroring Y.A.S.S.'s `AuthService.newProfileData`.
 * Deliberately accepts NO provider displayName or provider photoURL so a real
 * name or face can never arrive through this path.
 */
export function buildNewYassProfileDoc(params: {
  uid: string;
  email: string;
  generatedName: string;
  photoUrl: string;
}): NewYassProfileDoc {
  return {
    uid: params.uid,
    email: params.email,
    name: params.generatedName,
    nameIsGenerated: true,
    photoUrl: params.photoUrl,
    photoIsGenerated: true,
    svgString: '{}',
  };
}

/**
 * Mirrors Y.A.S.S.'s `UserController.updateUser` merge-patch semantics:
 * changing only the avatar leaves `nameIsGenerated` untouched, and changing
 * only the handle leaves `photoIsGenerated` untouched.
 */
export function buildProfileUpdatePatch(params: {
  currentName: string;
  currentPhotoUrl: string;
  nextName: string;
  nextPhotoUrl: string;
}): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (params.nextName !== params.currentName) {
    patch.name = params.nextName;
    patch.nameIsGenerated = false;
  }
  if (params.nextPhotoUrl !== params.currentPhotoUrl) {
    patch.photoUrl = params.nextPhotoUrl;
    patch.photoIsGenerated = false;
  }
  return patch;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
