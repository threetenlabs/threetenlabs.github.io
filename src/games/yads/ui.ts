import {
  ACHIEVEMENTS,
  getAchievementsForGame,
  renderAchievementTokenSvg,
  type AchievementDef,
} from '../platform/achievements.ts';
import { puzzleAudio } from '../platform/audio.ts';
import {
  formatCountdown,
  formatElapsed,
  getEasternDateKey,
  getMsUntilNextEasternMidnight,
  getPuzzleNumber,
} from '../platform/dailyClock.ts';
import { watchDailyRollover } from '../platform/dailyRollover.ts';
import { DailyStore, type DifficultyTier } from '../platform/dailyStore.ts';
import {
  fetchCloudDailyCompletions,
  fetchLiveDailyLeaderboard,
  resolveFirebaseEnv,
  signInWithAppleWeb,
  signInWithGoogleWeb,
  signOutWeb,
  submitDailyPuzzleScore,
  subscribeAuthProfile,
  updateYassProfile,
  type ThreeTenProfile,
} from '../platform/firebase.ts';
import {
  CHEVRON_DOWN_SVG,
  renderGameSwitcherMenu,
  renderSoundIconSvg,
} from '../platform/gameChrome.ts';
import { renderHeaderAuth } from '../platform/headerAuth.ts';
import type { LeaderboardEntry } from '../platform/leaderboard.ts';
import {
  avatarUrlForUid,
  detectGravatarStyle,
  escapeHtml,
  generateRandomHandle,
  GRAVATAR_STYLE_LABELS,
  GRAVATAR_STYLES,
  validateHandle,
  type GravatarStyle,
} from '../platform/profile.ts';
import { renderTutorialModal } from '../platform/tutorial.ts';
import { YadsController } from './controller.ts';
import {
  buildYadsShareCard,
  canLockDragon,
  countExposedDragons,
  findDragonLockSlot,
  isValidRun,
  listAvailableMoves,
  YADS_DRAGON_META,
  YADS_SUIT_META,
  YADS_TIER_CONFIG,
} from './engine.ts';
import type { YadsAction, YadsCard, YadsDragon, YadsSuit } from './types.ts';

// Crisp inline SVG emblems (zero OS emoji drift)
const SUIT_SVGS: Record<YadsSuit, string> = {
  // Crimson circular coin-seal
  crimson: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="8.5" y="8.5" width="7" height="7" rx="1" fill="currentColor"/></svg>`,
  // Jade twin bamboo stalks
  jade: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="3.5" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="6.5" y="13" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="3.5" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="13" width="4" height="7.5" rx="2" fill="currentColor"/></svg>`,
  // Obsidian faceted diamond emblem
  ink: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5L20.5 12L12 21.5L3.5 12L12 2.5Z"/><circle cx="12" cy="12" r="3.2" fill="#fbf8f0"/></svg>`,
};

const DRAGON_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C16.2 3 19.5 6.1 19.5 10C19.5 12.7 17.5 14.8 14.9 15.5C17.5 16.7 18.8 18.8 17.9 21.2C15.8 20 13.7 19.4 12 19.4C10.3 19.4 8.2 20 6.1 21.2C5.2 18.8 6.5 16.7 9.1 15.5C6.5 14.8 4.5 12.7 4.5 10C4.5 6.1 7.8 3 12 3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9.2" cy="9.6" r="1.4" fill="currentColor"/><circle cx="14.8" cy="9.6" r="1.4" fill="currentColor"/><path d="M8.5 13.2Q12 15.4 15.5 13.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;

const FLOWER_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3.5C14.2 7.2 14.8 10.6 12 15C9.2 10.6 9.8 7.2 12 3.5Z"/><path fill="currentColor" opacity="0.82" d="M12 15C15 11.4 18.2 10 20.5 11.2C18.6 14.8 15.6 16.8 12 16.8C8.4 16.8 5.4 14.8 3.5 11.2C5.8 10 9 11.4 12 15Z"/><path d="M7.5 19.2H16.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

const HINT_BULB_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2h6c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/></svg>`;

function renderCardInnerHtml(card: YadsCard): string {
  if (card.kind === 'flower') {
    return `
      <div class="yc-head"><span class="yc-rank">✦</span><span class="yc-suit-sm">${FLOWER_SVG}</span></div>
      <div class="yc-mid">${FLOWER_SVG}</div>
      <div class="yc-foot">LOTUS</div>
    `;
  }
  if (card.kind === 'dragon') {
    const meta = YADS_DRAGON_META[card.dragon];
    return `
      <div class="yc-head"><span class="yc-rank">${meta.kanji}</span><span class="yc-suit-sm">${DRAGON_SVG}</span></div>
      <div class="yc-mid">${DRAGON_SVG}</div>
      <div class="yc-foot">${meta.short}</div>
    `;
  }
  const suitSvg = SUIT_SVGS[card.suit];
  return `
    <div class="yc-head"><span class="yc-rank">${card.rank}</span><span class="yc-suit-sm">${suitSvg}</span></div>
    <div class="yc-mid">${suitSvg}</div>
    <div class="yc-foot">${card.rank}</div>
  `;
}

function cardClasses(card: YadsCard): string {
  if (card.kind === 'flower') return 'yads-card s-flower';
  if (card.kind === 'dragon') return `yads-card is-dragon d-${card.dragon}`;
  return `yads-card s-${card.suit}`;
}

export function mountYadsApp(root: HTMLElement): void {
  const store = new DailyStore('yads');
  const dateKey = getEasternDateKey();
  const puzzleNumber = getPuzzleNumber(dateKey);
  const urlParams = new URLSearchParams(window.location.search);

  const ctrl = new YadsController({
    dateKey,
    store,
    sharedSeed: urlParams.get('seed'),
    sharedTier: urlParams.get('tier'),
  });

  // Live Firebase & Profile state
  let authReady = false;
  let authBusy = false;
  let authError: string | null = null;
  let activeProfile: ThreeTenProfile | null = null;
  let liveEntries: LeaderboardEntry[] = [];
  let lbLoading = true;
  let lbLive = false;
  let lbReqSeq = 0;
  let submitStatus: string | null = null;
  let victoryOverlayOpen = false;
  let isAnimating = false;
  let flashingSealSlot: number | null = null;

  // Profile Modal state
  let profileOpen = false;
  let profileDraftName = '';
  let profileDraftStyle: GravatarStyle = 'robohash';
  let profileStyleUrls: Partial<Record<GravatarStyle, string>> = {};
  let profileSaving = false;
  let profileError: string | null = null;

  // Achievements Cabinet & Toast state
  let cabinetOpen = false;
  let cabinetTab: 'yads' | 'all' = 'yads';
  let tutorialOpen = false;
  let tutorialStep = 0;
  let switcherOpen = false;
  let toastQueue: AchievementDef[] = [];
  let toastTimer: number | null = null;

  // Timer flash & left-to-right Hint animation state (matches Y.A.S.S. sequential hint tour)
  let timerFlashing = false;
  let timerFlashHandle: number | null = null;
  let activeHint: YadsAction | null = null;
  let hintPlaying = false;
  let hintSeqId = 0;
  let hintGhosts: HTMLElement[] = [];
  let hintNoMovesMsg: string | null = null;
  let hintNoMovesTimer: number | null = null;

  function removeHintGhosts() {
    for (const g of hintGhosts) {
      g.getAnimations?.().forEach((a) => a.cancel());
      g.remove();
    }
    hintGhosts = [];
  }

  function clearHint(rerender = false) {
    const wasActive = activeHint !== null || hintPlaying || hintGhosts.length > 0;
    hintSeqId++;
    activeHint = null;
    hintPlaying = false;
    removeHintGhosts();
    if (!wasActive) return;
    if (rerender) {
      render();
    } else {
      // Strip classes in-place so an in-progress pointerdown/drag never loses its DOM target
      root.querySelectorAll('.hint-src').forEach((el) => el.classList.remove('hint-src'));
      root.querySelectorAll('.hint-dst').forEach((el) => el.classList.remove('hint-dst'));
      const btn = root.querySelector('#btnHint');
      if (btn) btn.classList.remove('is-hinting');
    }
  }

  function resolveHintLandingRect(action: YadsAction): {
    flights: Array<{ cards: YadsCard[]; fromRect: DOMRect; toRect: DOMRect }>;
  } {
    const flights: Array<{ cards: YadsCard[]; fromRect: DOMRect; toRect: DOMRect }> = [];

    const colLandingRect = (toCol: number): DOMRect | null => {
      const col = ctrl.state.columns[toCol];
      if (col && col.length > 0) {
        const topEl = root.querySelector<HTMLElement>(
          `[data-card-col="${toCol}"][data-card-idx="${col.length - 1}"]`
        );
        if (topEl) {
          const r = topEl.getBoundingClientRect();
          const overlap = Math.min(28, Math.max(18, r.height * 0.28));
          return new DOMRect(r.left, r.top + overlap, r.width, r.height);
        }
      }
      const colEl = root.querySelector<HTMLElement>(`[data-col="${toCol}"]`);
      if (!colEl) return null;
      const r = colEl.getBoundingClientRect();
      return new DOMRect(r.left + 4, r.top + 4, Math.max(40, r.width - 8), Math.max(56, (r.width - 8) * 1.38));
    };

    if (action.t === 'lock') {
      const targetSlot = findDragonLockSlot(ctrl.state, action.dragon);
      const dstEl =
        targetSlot !== -1
          ? root.querySelector<HTMLElement>(`[data-free-slot="${targetSlot}"]`)
          : root.querySelector<HTMLElement>(`[data-lock-dragon="${action.dragon}"]`);
      const toRect = dstEl?.getBoundingClientRect();
      if (toRect) {
        for (let c = 0; c < ctrl.state.columns.length; c++) {
          const col = ctrl.state.columns[c];
          const top = col[col.length - 1];
          if (top && top.kind === 'dragon' && top.dragon === action.dragon) {
            const el = root.querySelector<HTMLElement>(`[data-card-col="${c}"][data-card-idx="${col.length - 1}"]`);
            if (el) flights.push({ cards: [top], fromRect: el.getBoundingClientRect(), toRect });
          }
        }
        for (let s = 0; s < ctrl.state.free.length; s++) {
          const cell = ctrl.state.free[s];
          if (cell && cell.kind === 'card' && cell.card.kind === 'dragon' && cell.card.dragon === action.dragon) {
            const el = root.querySelector<HTMLElement>(`[data-free-card="${s}"]`);
            if (el) flights.push({ cards: [cell.card], fromRect: el.getBoundingClientRect(), toRect });
          }
        }
      }
    } else if (action.t === 'c2c') {
      const col = ctrl.state.columns[action.from];
      const cards = col ? col.slice(action.idx) : [];
      const srcEl = root.querySelector<HTMLElement>(`[data-card-col="${action.from}"][data-card-idx="${action.idx}"]`);
      const toRect = colLandingRect(action.to);
      if (cards.length > 0 && srcEl && toRect) {
        flights.push({ cards, fromRect: srcEl.getBoundingClientRect(), toRect });
      }
    } else if (action.t === 'c2f') {
      const col = ctrl.state.columns[action.from];
      const top = col?.[col.length - 1];
      const srcEl = col
        ? root.querySelector<HTMLElement>(`[data-card-col="${action.from}"][data-card-idx="${col.length - 1}"]`)
        : null;
      const dstEl = root.querySelector<HTMLElement>(`[data-free-slot="${action.slot}"]`);
      if (top && srcEl && dstEl) {
        flights.push({ cards: [top], fromRect: srcEl.getBoundingClientRect(), toRect: dstEl.getBoundingClientRect() });
      }
    } else if (action.t === 'c2d') {
      const col = ctrl.state.columns[action.from];
      const top = col?.[col.length - 1];
      const srcEl = col
        ? root.querySelector<HTMLElement>(`[data-card-col="${action.from}"][data-card-idx="${col.length - 1}"]`)
        : null;
      const fKey = top?.kind === 'flower' ? 'flower' : top?.kind === 'num' ? top.suit : 'flower';
      const dstEl = root.querySelector<HTMLElement>(`[data-foundation="${fKey}"]`);
      if (top && srcEl && dstEl) {
        flights.push({ cards: [top], fromRect: srcEl.getBoundingClientRect(), toRect: dstEl.getBoundingClientRect() });
      }
    } else if (action.t === 'f2c') {
      const cell = ctrl.state.free[action.slot];
      const srcEl = root.querySelector<HTMLElement>(`[data-free-card="${action.slot}"]`);
      const toRect = colLandingRect(action.to);
      if (cell?.kind === 'card' && srcEl && toRect) {
        flights.push({ cards: [cell.card], fromRect: srcEl.getBoundingClientRect(), toRect });
      }
    } else if (action.t === 'f2d') {
      const cell = ctrl.state.free[action.slot];
      const srcEl = root.querySelector<HTMLElement>(`[data-free-card="${action.slot}"]`);
      const fKey =
        cell?.kind === 'card'
          ? cell.card.kind === 'flower'
            ? 'flower'
            : cell.card.kind === 'num'
              ? cell.card.suit
              : 'flower'
          : 'flower';
      const dstEl = root.querySelector<HTMLElement>(`[data-foundation="${fKey}"]`);
      if (cell?.kind === 'card' && srcEl && dstEl) {
        flights.push({ cards: [cell.card], fromRect: srcEl.getBoundingClientRect(), toRect: dstEl.getBoundingClientRect() });
      }
    }

    return { flights };
  }

  function animateHintStep(action: YadsAction, mySeq: number): Promise<void> {
    const { flights } = resolveHintLandingRect(action);
    if (flights.length === 0) {
      return new Promise((resolve) => window.setTimeout(resolve, 420));
    }

    const promises = flights.map(({ cards, fromRect, toRect }) => {
      return new Promise<void>((resolve) => {
        if (mySeq !== hintSeqId) {
          resolve();
          return;
        }
        const wrap = document.createElement('div');
        wrap.className = 'yads-hint-ghost';
        wrap.style.left = `${fromRect.left}px`;
        wrap.style.top = `${fromRect.top}px`;
        wrap.style.width = `${fromRect.width}px`;
        wrap.innerHTML = cards
          .map(
            (c, i) =>
              `<div class="${cardClasses(c)}" style="${i > 0 ? 'margin-top: -66%;' : ''} height: ${fromRect.height}px;">${renderCardInnerHtml(c)}</div>`
          )
          .join('');
        document.body.appendChild(wrap);
        hintGhosts.push(wrap);

        const dx = toRect.left - fromRect.left;
        const dy = toRect.top - fromRect.top;

        if (typeof wrap.animate === 'function') {
          const anim = wrap.animate(
            [
              { transform: 'translate(0px, 0px) scale(1)', opacity: 1, offset: 0 },
              { transform: `translate(${dx}px, ${dy}px) scale(1.03)`, opacity: 1, offset: 0.44 },
              { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 1, offset: 0.72 },
              { transform: 'translate(0px, 0px) scale(1)', opacity: 1, offset: 1 },
            ],
            { duration: 1400, easing: 'cubic-bezier(0.25, 0.9, 0.3, 1)', fill: 'forwards' }
          );
          const cleanup = () => {
            wrap.remove();
            hintGhosts = hintGhosts.filter((g) => g !== wrap);
            resolve();
          };
          anim.onfinish = cleanup;
          anim.oncancel = cleanup;
        } else {
          window.setTimeout(() => {
            wrap.remove();
            hintGhosts = hintGhosts.filter((g) => g !== wrap);
            resolve();
          }, 900);
        }
      });
    });

    return Promise.all(promises).then(() => undefined);
  }

  async function playAllHints() {
    if (ctrl.solved || ctrl.isBoardBlocked() || isAnimating) return;

    // Tap again while hints are playing to cancel immediately (matches Y.A.S.S.)
    if (hintPlaying) {
      clearHint(true);
      return;
    }

    const moves = listAvailableMoves(ctrl.state);
    if (moves.length === 0) {
      clearHint(false);
      puzzleAudio.play('undo');
      hintNoMovesMsg = 'No legal moves left — try Undo or Restart';
      if (hintNoMovesTimer !== null) window.clearTimeout(hintNoMovesTimer);
      hintNoMovesTimer = window.setTimeout(() => {
        hintNoMovesMsg = null;
        hintNoMovesTimer = null;
        render();
      }, 2400);
      render();
      return;
    }

    const mySeq = ++hintSeqId;
    hintPlaying = true;
    hintNoMovesMsg = null;
    puzzleAudio.play('select');

    for (let i = 0; i < moves.length; i++) {
      if (mySeq !== hintSeqId) return;
      activeHint = moves[i];
      render();

      await animateHintStep(moves[i], mySeq);
      if (mySeq !== hintSeqId) return;

      if (i < moves.length - 1) {
        await new Promise((r) => window.setTimeout(r, 240));
      }
    }

    if (mySeq === hintSeqId) {
      activeHint = null;
      hintPlaying = false;
      removeHintGhosts();
      render();
    }
  }

  // Drag-and-drop state
  let dragInfo: {
    pointerId: number;
    zone: 'col' | 'free';
    col: number;
    idx: number;
    slot: number;
    cards: YadsCard[];
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    width: number;
    active: boolean;
    ghostEl: HTMLElement | null;
  } | null = null;

  function showAchievementToasts(earned: AchievementDef[]) {
    if (earned.length === 0) return;
    toastQueue = [...toastQueue, ...earned];
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastQueue = [];
      toastTimer = null;
      render();
    }, 4600);
  }

  async function triggerStartDaily() {
    if (!ctrl.startDailyAttempt({ deferOpeningAutoCollect: true })) return;
    puzzleAudio.play('tile');
    timerFlashing = true;
    if (timerFlashHandle !== null) window.clearTimeout(timerFlashHandle);
    timerFlashHandle = window.setTimeout(() => {
      timerFlashing = false;
      timerFlashHandle = null;
      const clock = document.getElementById('yadsClock');
      if (clock) clock.classList.remove('timer-flash');
    }, 1150);
    render();
    // Visibly glide any initially exposed Flower / 1 tiles up after Start Daily reveals the table
    if (ctrl.peekNextAutoCollect()) {
      isAnimating = true;
      try {
        await new Promise((r) => window.setTimeout(r, 220));
        await drainAutoCollectAnimated();
      } finally {
        isAnimating = false;
        render();
      }
    }
  }

  async function openProfileModal() {
    if (!activeProfile) return;
    profileDraftName = activeProfile.name;
    profileDraftStyle = detectGravatarStyle(activeProfile.photoUrl);
    profileError = null;
    profileSaving = false;
    profileOpen = true;
    render();
    const pairs = await Promise.all(
      GRAVATAR_STYLES.map(async (s) => [s, await avatarUrlForUid(activeProfile!.uid, s)] as const)
    );
    profileStyleUrls = Object.fromEntries(pairs);
    render();
  }

  async function refreshLeaderboard(forceServer = false) {
    const reqId = ++lbReqSeq;
    lbLoading = true;
    render();
    const res = await fetchLiveDailyLeaderboard({
      gameId: 'yads',
      dateKey,
      tier: ctrl.tier,
      currentUid: ctrl.signedInUser?.uid ?? null,
      forceServer,
    });
    if (reqId !== lbReqSeq) return;
    liveEntries = res.entries;
    lbLive = res.live;
    lbLoading = false;
    render();
  }

  subscribeAuthProfile(async (profile, ready) => {
    authReady = ready;
    activeProfile = profile;
    ctrl.setSignedInUser(
      profile
        ? {
            uid: profile.uid,
            email: profile.email,
            name: profile.name,
            photoUrl: profile.photoUrl,
            nameIsGenerated: profile.nameIsGenerated,
            photoIsGenerated: profile.photoIsGenerated,
            provider: profile.provider,
          }
        : null
    );
    if (profile) {
      const cloudDay = await fetchCloudDailyCompletions(profile.uid, 'yads', dateKey);
      ctrl.hydrateCloudCompletions(cloudDay);
      if (!urlParams.get('seed') && ctrl.mode === 'free' && ctrl.moveLog.length === 0) {
        ctrl.setMode('daily');
      }
    } else {
      profileOpen = false;
    }
    await refreshLeaderboard();
  });

  function handleWinSideEffects(
    isUnderPar: boolean,
    newlyEarned: AchievementDef[]
  ) {
    victoryOverlayOpen = true;
    puzzleAudio.play(isUnderPar ? 'perfect' : 'win');
    showAchievementToasts(newlyEarned);

    if (ctrl.mode === 'daily' && ctrl.signedInUser?.uid) {
      const solvedTier = ctrl.tier;
      submitStatus = 'Posting verified score...';
      render();
      submitDailyPuzzleScore({
        gameId: 'yads',
        dateKey,
        tier: solvedTier,
        movesLog: ctrl.moveLog,
        elapsedSec: ctrl.lockedCompletion?.elapsedSec ?? ctrl.elapsedSec,
        undos: ctrl.undos,
        resets: ctrl.resets,
      }).then(async (res) => {
        submitStatus = res.ok
          ? res.rank
            ? `Posted to Daily Board · Rank #${res.rank}`
            : 'Posted to Daily Board'
          : `Saved locally (${res.error || 'offline'})`;
        if (ctrl.tier === solvedTier) {
          await refreshLeaderboard(true);
          if (res.ok && liveEntries.length === 0) {
            window.setTimeout(() => {
              if (ctrl.tier === solvedTier) refreshLeaderboard(true);
            }, 400);
          }
        }
      });
    }
  }

  function animateFlyingCards(
    flights: Array<{ card: YadsCard; fromRect: DOMRect; toRect: DOMRect; durationMs?: number }>
  ): Promise<void> {
    if (flights.length === 0 || typeof document === 'undefined') return Promise.resolve();
    const promises = flights.map(({ card, fromRect, toRect, durationMs = 260 }) => {
      return new Promise<void>((resolve) => {
        const el = document.createElement('div');
        el.className = `${cardClasses(card)} yads-fly-card`;
        el.innerHTML = renderCardInnerHtml(card);
        el.style.left = `${fromRect.left}px`;
        el.style.top = `${fromRect.top}px`;
        el.style.width = `${fromRect.width}px`;
        el.style.height = `${fromRect.height}px`;
        document.body.appendChild(el);

        const dx = toRect.left - fromRect.left;
        const dy = toRect.top - fromRect.top;
        const sx = toRect.width / Math.max(1, fromRect.width);
        const sy = toRect.height / Math.max(1, fromRect.height);

        if (typeof el.animate === 'function') {
          const anim = el.animate(
            [
              { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
              { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0.98 },
            ],
            { duration: durationMs, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
          );
          anim.onfinish = () => {
            el.remove();
            resolve();
          };
          anim.oncancel = () => {
            el.remove();
            resolve();
          };
        } else {
          el.remove();
          resolve();
        }
      });
    });
    return Promise.all(promises).then(() => undefined);
  }

  async function drainAutoCollectAnimated() {
    while (true) {
      const next = ctrl.peekNextAutoCollect();
      if (!next) break;

      const srcSel =
        next.from.zone === 'free'
          ? `[data-free-card="${next.from.slot}"]`
          : `[data-card-col="${next.from.col}"][data-card-idx="${next.from.idx}"]`;
      const srcEl = root.querySelector<HTMLElement>(srcSel);
      const dstEl = root.querySelector<HTMLElement>(`[data-foundation="${next.toFoundation}"]`);
      const fromRect = srcEl?.getBoundingClientRect();
      const toRect = dstEl?.getBoundingClientRect();

      // Pause briefly so the player sees the newly uncovered tile before it glides up
      await new Promise((r) => window.setTimeout(r, 95));

      const stepRes = ctrl.stepAutoCollect();
      if (!stepRes.step) break;
      render();
      puzzleAudio.play('collect');

      if (fromRect && toRect) {
        await animateFlyingCards([{ card: stepRes.step.card, fromRect, toRect, durationMs: 260 }]);
      }

      if (stepRes.wonNow) {
        handleWinSideEffects(stepRes.isUnderPar, stepRes.newlyEarned);
        render();
        break;
      }
    }
  }

  async function executeAction(action: YadsAction, fromDrag = false) {
    if (isAnimating) return;
    clearHint();

    // Capture source rects BEFORE mutating state for smooth visible card glides
    let dragonFlights: Array<{ card: YadsCard; fromRect: DOMRect; toRect: DOMRect; durationMs: number }> = [];
    let targetLockSlot = -1;
    let moveFlight: { card: YadsCard; fromRect: DOMRect; toRect: DOMRect; durationMs: number } | null = null;

    if (action.t === 'lock') {
      targetLockSlot = findDragonLockSlot(ctrl.state, action.dragon);
      const dstEl =
        targetLockSlot !== -1
          ? root.querySelector<HTMLElement>(`[data-free-slot="${targetLockSlot}"]`)
          : null;
      const toRect = dstEl?.getBoundingClientRect();
      if (toRect) {
        for (let c = 0; c < ctrl.state.columns.length; c++) {
          const col = ctrl.state.columns[c];
          const top = col[col.length - 1];
          if (top && top.kind === 'dragon' && top.dragon === action.dragon) {
            const el = root.querySelector<HTMLElement>(`[data-card-col="${c}"][data-card-idx="${col.length - 1}"]`);
            if (el) {
              dragonFlights.push({ card: top, fromRect: el.getBoundingClientRect(), toRect, durationMs: 340 });
            }
          }
        }
        for (let s = 0; s < ctrl.state.free.length; s++) {
          const cell = ctrl.state.free[s];
          if (cell && cell.kind === 'card' && cell.card.kind === 'dragon' && cell.card.dragon === action.dragon) {
            const el = root.querySelector<HTMLElement>(`[data-free-card="${s}"]`);
            if (el) {
              dragonFlights.push({ card: cell.card, fromRect: el.getBoundingClientRect(), toRect, durationMs: 340 });
            }
          }
        }
      }
    } else if (!fromDrag) {
      let srcEl: HTMLElement | null = null;
      let dstEl: HTMLElement | null = null;
      let card: YadsCard | null = null;
      if (action.t === 'c2c') {
        card = ctrl.state.columns[action.from]?.[action.idx] ?? null;
        srcEl = root.querySelector<HTMLElement>(`[data-card-col="${action.from}"][data-card-idx="${action.idx}"]`);
        dstEl = root.querySelector<HTMLElement>(`[data-col="${action.to}"]`);
      } else if (action.t === 'c2f') {
        const col = ctrl.state.columns[action.from];
        card = col?.[col.length - 1] ?? null;
        srcEl = col ? root.querySelector<HTMLElement>(`[data-card-col="${action.from}"][data-card-idx="${col.length - 1}"]`) : null;
        dstEl = root.querySelector<HTMLElement>(`[data-free-slot="${action.slot}"]`);
      } else if (action.t === 'c2d') {
        const col = ctrl.state.columns[action.from];
        card = col?.[col.length - 1] ?? null;
        srcEl = col ? root.querySelector<HTMLElement>(`[data-card-col="${action.from}"][data-card-idx="${col.length - 1}"]`) : null;
        const fKey = card?.kind === 'flower' ? 'flower' : card?.kind === 'num' ? card.suit : 'flower';
        dstEl = root.querySelector<HTMLElement>(`[data-foundation="${fKey}"]`);
      } else if (action.t === 'f2c') {
        const cell = ctrl.state.free[action.slot];
        card = cell?.kind === 'card' ? cell.card : null;
        srcEl = root.querySelector<HTMLElement>(`[data-free-card="${action.slot}"]`);
        dstEl = root.querySelector<HTMLElement>(`[data-col="${action.to}"]`);
      } else if (action.t === 'f2d') {
        const cell = ctrl.state.free[action.slot];
        card = cell?.kind === 'card' ? cell.card : null;
        srcEl = root.querySelector<HTMLElement>(`[data-free-card="${action.slot}"]`);
        const fKey = card?.kind === 'flower' ? 'flower' : card?.kind === 'num' ? card.suit : 'flower';
        dstEl = root.querySelector<HTMLElement>(`[data-foundation="${fKey}"]`);
      }
      if (card && srcEl && dstEl) {
        moveFlight = { card, fromRect: srcEl.getBoundingClientRect(), toRect: dstEl.getBoundingClientRect(), durationMs: 210 };
      }
    }

    const out = ctrl.performAction(action, { deferAutoCollect: true });
    if (!out.moved) return;

    isAnimating = true;
    try {
      if (out.lockedDragon) {
        puzzleAudio.play('gong');
        flashingSealSlot = targetLockSlot;
        render();
        if (dragonFlights.length > 0) {
          await animateFlyingCards(dragonFlights);
        }
        window.setTimeout(() => {
          flashingSealSlot = null;
        }, 550);
      } else {
        puzzleAudio.play(action.t === 'c2d' || action.t === 'f2d' ? 'collect' : 'tile');
        render();
        if (moveFlight) {
          await animateFlyingCards([moveFlight]);
        }
      }

      if (out.wonNow) {
        handleWinSideEffects(out.isUnderPar, out.newlyEarned);
        render();
      } else {
        await drainAutoCollectAnimated();
      }
    } finally {
      isAnimating = false;
      render();
    }
  }

  async function executeQuick(zone: 'col' | 'free', colOrSlot: number, cardIdx = 0) {
    if (isAnimating) return;

    // Resolve which action quickMove would take so it runs through our animated executeAction pipeline!
    if (zone === 'col') {
      const col = ctrl.state.columns[colOrSlot];
      if (!col || !isValidRun(col, cardIdx)) return;
      const isTop = cardIdx === col.length - 1;
      const card = col[cardIdx];
      if (isTop && card.kind === 'dragon' && canLockDragon(ctrl.state, card.dragon)) {
        await executeAction({ t: 'lock', dragon: card.dragon });
        return;
      }
      const out = ctrl.quickMoveFromColumn(colOrSlot, cardIdx, { deferAutoCollect: true });
      if (!out.moved) return;
      isAnimating = true;
      try {
        puzzleAudio.play('tile');
        render();
        if (out.wonNow) {
          handleWinSideEffects(out.isUnderPar, out.newlyEarned);
          render();
        } else {
          await drainAutoCollectAnimated();
        }
      } finally {
        isAnimating = false;
        render();
      }
    } else {
      const cell = ctrl.state.free[colOrSlot];
      if (cell && cell.kind === 'card' && cell.card.kind === 'dragon' && canLockDragon(ctrl.state, cell.card.dragon)) {
        await executeAction({ t: 'lock', dragon: cell.card.dragon });
        return;
      }
      const out = ctrl.quickMoveFromFree(colOrSlot, { deferAutoCollect: true });
      if (!out.moved) return;
      isAnimating = true;
      try {
        puzzleAudio.play('tile');
        render();
        if (out.wonNow) {
          handleWinSideEffects(out.isUnderPar, out.newlyEarned);
          render();
        } else {
          await drainAutoCollectAnimated();
        }
      } finally {
        isAnimating = false;
        render();
      }
    }
  }

  function renderProfileModal(): string {
    if (!profileOpen || !activeProfile) return '';
    const previewUrl = profileStyleUrls[profileDraftStyle] || activeProfile.photoUrl;
    return `
      <div class="yads-modal-backdrop" id="profileBackdrop" role="dialog" aria-modal="true" aria-label="Edit Three Ten Labs Profile">
        <div class="yads-modal-card" style="max-width:440px;">
          <div class="yads-modal-head">
            <div>
              <span class="tag">Three Ten Labs Profile</span>
              <h2>Edit Handle &amp; Avatar</h2>
            </div>
            <button class="yd-btn" id="btnCloseProfile" style="padding:5px 10px;">Close</button>
          </div>

          <div class="yads-profile-hero">
            ${
              previewUrl
                ? `<img class="yads-profile-avatar-lg" src="${previewUrl}" alt="" width="64" height="64" referrerpolicy="no-referrer" />`
                : `<div class="yads-profile-avatar-lg"></div>`
            }
            <div>
              <div class="yads-profile-preview-name">${escapeHtml(profileDraftName || activeProfile.name)}</div>
              <div class="yads-profile-hint">Shared across Y.A.S.S., Y.A.R.P., and Y.A.D.S. leaderboards.</div>
            </div>
          </div>

          <label class="yads-field-label" for="inputProfileName">Leaderboard Handle</label>
          <div class="yads-name-row">
            <input
              id="inputProfileName"
              class="yads-text-input"
              type="text"
              maxlength="25"
              autocomplete="off"
              value="${escapeHtml(profileDraftName)}"
              placeholder="3–25 characters"
            />
            <button class="yd-btn" id="btnRandomHandle" type="button">Random</button>
          </div>
          ${
            profileError
              ? `<div class="yads-field-error">${escapeHtml(profileError)}</div>`
              : `<div class="yads-field-note">3–25 characters. We never pull your real name or photo from Apple or Google.</div>`
          }

          <div class="yads-field-label" style="margin-top:14px;">Avatar Style</div>
          <div class="yads-avatar-grid">
            ${GRAVATAR_STYLES.map((style) => {
              const url = profileStyleUrls[style] || '';
              return `
                <button
                  type="button"
                  class="yads-avatar-choice ${profileDraftStyle === style ? 'active' : ''}"
                  data-avatar-style="${style}"
                >
                  ${
                    url
                      ? `<img src="${url}" alt="${GRAVATAR_STYLE_LABELS[style]}" width="48" height="48" referrerpolicy="no-referrer" />`
                      : `<span>...</span>`
                  }
                  <span>${GRAVATAR_STYLE_LABELS[style]}</span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="yads-profile-actions">
            <button class="yd-btn" id="btnCancelProfile" type="button">Cancel</button>
            <button class="yd-btn yd-btn-primary" id="btnSaveProfile" type="button" ${profileSaving ? 'disabled' : ''}>
              ${profileSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderAchievementsModal(): string {
    if (!cabinetOpen) return '';
    const studio = ctrl.getStudioState();
    const list = cabinetTab === 'yads' ? getAchievementsForGame('yads') : [...ACHIEVEMENTS];
    const earnedCount = list.filter((a) => Boolean(studio.earnedIds[a.id])).length;

    return `
      <div class="yads-modal-backdrop" id="cabinetBackdrop" role="dialog" aria-modal="true" aria-label="Three Ten Labs Achievements">
        <div class="yads-modal-card">
          <div class="yads-modal-head">
            <div>
              <span class="tag">Three Ten Trophy Cabinet · ${earnedCount}/${list.length}</span>
              <h2>Achievements</h2>
            </div>
            <button class="yd-btn" id="btnCloseCabinet" style="padding:5px 10px;">Close</button>
          </div>
          <div class="yads-mode-tabs" style="margin-bottom:12px;">
            <button class="yads-mode-tab ${cabinetTab === 'yads' ? 'active' : ''}" id="cabTabYads">Y.A.D.S. + Studio</button>
            <button class="yads-mode-tab ${cabinetTab === 'all' ? 'active' : ''}" id="cabTabAll">All Three Ten (${ACHIEVEMENTS.length})</button>
          </div>
          <div class="yads-ach-list">
            ${list
              .map((def) => {
                const earned = Boolean(studio.earnedIds[def.id]);
                const scopeTag =
                  def.scope === 'studio'
                    ? 'All Games'
                    : def.scope === 'yarp'
                      ? 'Y.A.R.P.'
                      : def.scope === 'yads'
                        ? 'Y.A.D.S.'
                        : '';
                return `
                  <div class="yads-ach-row ${earned ? 'earned' : 'locked'}">
                    <div style="flex:none;display:inline-flex;">${renderAchievementTokenSvg(def, earned, 48)}</div>
                    <div>
                      <div class="yads-ach-name">
                        <span>${def.name}</span>
                        ${scopeTag ? `<span class="yads-scope-pill">${scopeTag}</span>` : ''}
                      </div>
                      <div class="yads-ach-desc">${earned ? def.flavor : def.criteria}</div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderAchievementToast(): string {
    if (toastQueue.length === 0) return '';
    const latest = toastQueue[0];
    const extra = toastQueue.length > 1 ? ` (+${toastQueue.length - 1} more)` : '';
    return `
      <div class="yads-toast" role="status" aria-live="polite">
        <div style="flex:none;display:inline-flex;">${renderAchievementTokenSvg(latest, true, 42)}</div>
        <div>
          <div class="yads-toast-kicker">Achievement Unlocked${extra}</div>
          <div class="yads-toast-title">${latest.name}</div>
          <div class="yads-toast-sub">${latest.flavor}</div>
        </div>
      </div>
    `;
  }

  function render() {
    const spec = YADS_TIER_CONFIG[ctrl.tier];
    const dayComp = ctrl.getDayCompletions();
    const stats = ctrl.getStats();
    const studio = ctrl.getStudioState();
    const yadsBadges = getAchievementsForGame('yads');
    const valid = ctrl.getValidDestinations();
    const lockableSet = new Set(ctrl.getLockableDragons());
    const gated = ctrl.isDailyGated();
    const pendingStart = ctrl.dailyPendingStart && !gated;
    const boardBlocked = ctrl.isBoardBlocked();
    const stuck = ctrl.isStuck();

    const parMoves = ctrl.deal.parMoves;
    const shownMoves = ctrl.lockedCompletion ? ctrl.lockedCompletion.moves : ctrl.moveLog.length;
    const shownSec = ctrl.lockedCompletion
      ? ctrl.lockedCompletion.elapsedSec
      : ctrl.solved
        ? ctrl.freeSolvedSec
        : ctrl.elapsedSec;
    const shownScore = ctrl.lockedCompletion
      ? ctrl.lockedCompletion.score
      : (ctrl.freeSolvedScore ?? 0);
    const isUnderPar = ctrl.solved && shownMoves <= parMoves;

    const nextDailyTier: DifficultyTier | null =
      ctrl.mode === 'daily' && ctrl.signedInUser
        ? !dayComp.easy
          ? 'easy'
          : !dayComp.medium
            ? 'medium'
            : !dayComp.hard
              ? 'hard'
              : null
        : null;

    renderHeaderAuth({
      user: ctrl.signedInUser
        ? {
            name: ctrl.signedInUser.name,
            photoUrl: ctrl.signedInUser.photoUrl,
            nameIsGenerated: ctrl.signedInUser.nameIsGenerated,
          }
        : null,
      onSignIn: () => {
        authError = null;
        ctrl.openDailyTier();
        render();
      },
      onOpenProfile: () => openProfileModal(),
      onSignOut: async () => {
        await signOutWeb();
      },
    });

    const showPersonalDaily = Boolean(ctrl.signedInUser || (!authReady && ctrl.mode === 'daily'));
    const sweepCount = showPersonalDaily ? Object.values(dayComp).filter(Boolean).length : 0;

    root.innerHTML = `
      <div class="yads-head">
        <div class="yads-head-title">
          <div class="ttl-switcher-wrap">
            <button type="button" class="ttl-switcher-trigger" id="btnGameSwitcher" aria-haspopup="menu" aria-expanded="${switcherOpen ? 'true' : 'false'}" title="Switch Three Ten Labs game">
              <img class="yads-head-icon" src="/img/yads/icon.svg" alt="Y.A.D.S. icon" width="46" height="46" />
              <div>
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>03 / Daily Solitaire</span>
                <div class="ttl-switcher-title-row"><h1>Y.A.D.S.</h1>${CHEVRON_DOWN_SVG}</div>
              </div>
            </button>
            ${renderGameSwitcherMenu('yads', switcherOpen)}
          </div>
          <p class="yads-subtitle">Yet Another Dragon Solitaire · Stack descending different colors, lock matching Dragons into Free Cells, and clear 1–9.</p>
        </div>
        <div class="yads-head-tools">
          <button class="yd-btn" id="btnOpenTutorial">? How to Play</button>
          ${
            ctrl.mode === 'free'
              ? `<button class="yd-btn" id="btnNewFree">New Deal</button>`
              : ''
          }
          <button class="yd-btn" id="btnMute" aria-label="${puzzleAudio.isMuted() ? 'Unmute sound' : 'Mute sound'}" title="${puzzleAudio.isMuted() ? 'Sound off' : 'Sound on'}">${renderSoundIconSvg(puzzleAudio.isMuted())}</button>
        </div>
      </div>

      <div class="ttl-mobile-switcher" aria-label="Mode and difficulty">
        <div class="ttl-ms-top">
          <div class="ttl-ms-modes" role="tablist">
            <button type="button" class="ttl-ms-mode ${ctrl.mode === 'daily' ? 'active' : ''}" data-mode="daily">${ctrl.signedInUser ? '' : '🔒 '}Daily #${puzzleNumber}</button>
            <button type="button" class="ttl-ms-mode ${ctrl.mode === 'free' ? 'active' : ''}" data-mode="free">Free Play</button>
          </div>
          <span class="ttl-ms-meta">${ctrl.mode === 'daily' ? `Sweep ${sweepCount}/3` : `Seed ${ctrl.deal.seed}`}</span>
        </div>
        <div class="ttl-ms-tiers">
          ${(['easy', 'medium', 'hard'] as DifficultyTier[])
            .map((t) => {
              const comp = ctrl.mode === 'daily' && showPersonalDaily ? dayComp[t] : null;
              return `
                <button type="button" class="ttl-ms-tier ${ctrl.tier === t ? 'active' : ''} ${comp ? 'done' : ''}" data-tier="${t}">
                  <span>${YADS_TIER_CONFIG[t].label}</span>
                  ${comp ? `<span>✓</span>` : ''}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>

      <div class="yads-shell">
        <section class="yads-stage" aria-label="Y.A.D.S. solitaire table">
          <div class="yads-goal-strip">
            <span><strong>Stack</strong> descending different colors · <strong>Expose 4</strong> matching Dragons to lock a Free Cell · <strong>Clear 1–9</strong></span>
          </div>

          <div class="yads-stage-bar">
            <div class="yads-metrics">
              <div class="yads-metric">
                <span class="yads-metric-label">Moves</span>
                <span class="yads-metric-val">${shownMoves}</span>
              </div>
              <div class="yads-metric">
                <span class="yads-metric-label">Par</span>
                <span class="yads-metric-val gold">${parMoves}</span>
              </div>
              <div class="yads-metric">
                <span class="yads-metric-label">Time</span>
                <span class="yads-metric-val ${timerFlashing ? 'timer-flash' : ''}" id="yadsClock">${formatElapsed(shownSec)}</span>
              </div>
            </div>
            <div class="yads-stage-actions">
              <button class="yd-stage-btn ${hintPlaying ? 'is-hinting' : ''}" id="btnHint" ${ctrl.solved || boardBlocked ? 'disabled' : ''} title="${hintPlaying ? 'Stop hint preview (Key H)' : 'Animate all available moves left to right (Key H)'}">${HINT_BULB_SVG} ${hintPlaying ? 'Stop' : 'Hint'}</button>
              <button class="yd-stage-btn" id="btnUndo" ${ctrl.solved || boardBlocked || ctrl.undoStack.length === 0 ? 'disabled' : ''}>↶ Undo</button>
              <button class="yd-stage-btn" id="btnRestart" ${boardBlocked || (ctrl.solved && ctrl.mode === 'daily') || (ctrl.moveLog.length === 0 && !ctrl.solved) ? 'disabled' : ''}>↺ Restart</button>
            </div>
          </div>
          ${hintNoMovesMsg ? `<div class="yads-hint-toast">${hintNoMovesMsg}</div>` : ''}

          <div class="yads-table-body ${pendingStart || (gated && authReady) ? 'is-masked' : ''}">
            ${
              lockableSet.size > 0 && !boardBlocked && !ctrl.solved
                ? Array.from(lockableSet)
                    .slice(0, 1)
                    .map((d) => {
                      const meta = YADS_DRAGON_META[d];
                      return `
                        <div class="yads-dragon-banner">
                          <span><strong>4/4 ${meta.name}s uncovered!</strong> Click Lock (or drag a Dragon onto the Lock button) to seal them into a Free Cell.</span>
                          <button class="yd-btn yd-btn-gold" data-lock-dragon="${d}" style="padding:5px 11px;font-size:0.78rem;">🔒 Lock ${meta.kanji} ${meta.name}s</button>
                        </div>
                      `;
                    })
                    .join('')
                : ''
            }
            <div class="yads-top-row ${spec.suits.length === 2 ? 'suits-2' : ''}">
              ${ctrl.state.free
                .map((cell, i) => {
                  if (cell && cell.kind === 'locked') {
                    const meta = YADS_DRAGON_META[cell.dragon];
                    return `
                      <div class="yads-slot locked ${flashingSealSlot === i ? 'seal-flash' : ''}" data-free-slot="${i}" title="${meta.name} set locked">
                        <div class="yads-locked-seal" style="color:#f6d58e;">
                          <div style="width:28px;height:28px;">${DRAGON_SVG}</div>
                          <span>${meta.kanji} Locked</span>
                        </div>
                      </div>
                    `;
                  }
                  const isSel =
                    ctrl.selection?.zone === 'free' && ctrl.selection.slot === i;
                  const isDragonReady =
                    cell?.kind === 'card' &&
                    cell.card.kind === 'dragon' &&
                    lockableSet.has(cell.card.dragon);
                  const isHintSrc =
                    (activeHint?.t === 'f2c' && activeHint.slot === i) ||
                    (activeHint?.t === 'f2d' && activeHint.slot === i) ||
                    (activeHint?.t === 'lock' &&
                      cell?.kind === 'card' &&
                      cell.card.kind === 'dragon' &&
                      cell.card.dragon === activeHint.dragon);
                  const isHintDst = activeHint?.t === 'c2f' && activeHint.slot === i;
                  return `
                    <div class="yads-slot ${valid.freeSlots.has(i) ? 'valid-dest' : ''} ${isHintDst ? 'hint-dst' : ''}" data-free-slot="${i}">
                      ${
                        cell && cell.kind === 'card'
                          ? `<div class="${cardClasses(cell.card)} movable ${isSel ? 'selected' : ''} ${isDragonReady ? 'dragon-ready' : ''} ${isHintSrc ? 'hint-src' : ''}" data-free-card="${i}">${renderCardInnerHtml(cell.card)}</div>`
                          : `<span class="yads-slot-label">Free</span>`
                      }
                    </div>
                  `;
                })
                .join('')}

              <div class="yads-dragon-panel">
                ${spec.dragons
                  .map((d) => {
                    const meta = YADS_DRAGON_META[d];
                    const done = ctrl.state.lockedDragons[d];
                    const ready = !done && canLockDragon(ctrl.state, d);
                    const exposed = done ? 4 : countExposedDragons(ctrl.state, d);
                    const isHintLock = activeHint?.t === 'lock' && activeHint.dragon === d;
                    return `
                      <button
                        class="yads-dragon-btn d-${d} ${done ? 'done' : ready ? 'ready' : ''} ${isHintLock ? 'hint-dst' : ''}"
                        data-lock-dragon="${d}"
                        ${ready && !boardBlocked ? '' : 'disabled'}
                        title="${
                          done
                            ? `${meta.name} locked`
                            : ready
                              ? `Click to lock all 4 ${meta.name}s into a Free Cell!`
                              : `Expose all 4 ${meta.name}s (${exposed}/4 exposed)`
                        }"
                      >
                        <span>${meta.kanji}</span>
                        <span>${done ? '✓' : ready ? 'LOCK' : `${exposed}/4`}</span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>

              <div class="yads-slot" data-foundation="flower" title="Lotus Flower sanctuary">
                ${
                  ctrl.state.flowerCollected
                    ? `<div class="yads-card s-flower unmovable">${renderCardInnerHtml({ id: 0, kind: 'flower' })}</div>`
                    : `<span class="yads-slot-label"><span style="width:20px;height:20px;display:block;">${FLOWER_SVG}</span><span>Lotus</span></span>`
                }
              </div>

              ${spec.suits
                .map((suit) => {
                  const rank = ctrl.state.foundations[suit];
                  const meta = YADS_SUIT_META[suit];
                  const canDropHere =
                    valid.foundation &&
                    (() => {
                      const sel = ctrl.selection;
                      if (!sel) return false;
                      const card =
                        sel.zone === 'col'
                          ? ctrl.state.columns[sel.col]?.[sel.idx]
                          : ctrl.state.free[sel.slot]?.kind === 'card'
                            ? (ctrl.state.free[sel.slot] as { kind: 'card'; card: YadsCard }).card
                            : null;
                      return card?.kind === 'num' && card.suit === suit;
                    })();
                  const isHintFoundDst = (() => {
                    if (activeHint?.t === 'c2d') {
                      const col = ctrl.state.columns[activeHint.from];
                      const c = col?.[col.length - 1];
                      return c?.kind === 'num' && c.suit === suit;
                    }
                    if (activeHint?.t === 'f2d') {
                      const cell = ctrl.state.free[activeHint.slot];
                      return cell?.kind === 'card' && cell.card.kind === 'num' && cell.card.suit === suit;
                    }
                    return false;
                  })();
                  return `
                    <div class="yads-slot ${canDropHere ? 'valid-dest' : ''} ${isHintFoundDst ? 'hint-dst' : ''}" data-foundation="${suit}" title="${meta.name} foundation (1–9)">
                      ${
                        rank > 0
                          ? `<div class="yads-card s-${suit} unmovable">${renderCardInnerHtml({ id: 0, kind: 'num', suit, rank })}</div>`
                          : `<span class="yads-slot-label"><span style="width:22px;height:22px;display:block;">${SUIT_SVGS[suit]}</span><span>1–9</span></span>`
                      }
                    </div>
                  `;
                })
                .join('')}
            </div>

            <div class="yads-tableau cols-${spec.columns}">
              ${ctrl.state.columns
                .map((col, ci) => {
                  const isColHintDst =
                    (activeHint?.t === 'c2c' && activeHint.to === ci) ||
                    (activeHint?.t === 'f2c' && activeHint.to === ci);
                  return `
                    <div class="yads-col ${valid.columns.has(ci) ? 'valid-dest' : ''} ${isColHintDst ? 'hint-dst' : ''}" data-col="${ci}">
                      ${col
                        .map((card, idx) => {
                          const movable = !ctrl.solved && !boardBlocked && isValidRun(col, idx);
                          const isSel =
                            ctrl.selection?.zone === 'col' &&
                            ctrl.selection.col === ci &&
                            idx >= ctrl.selection.idx;
                          const isTop = idx === col.length - 1;
                          const isDragonReady =
                            isTop && card.kind === 'dragon' && lockableSet.has(card.dragon);
                          const isHintSrc =
                            (activeHint?.t === 'c2c' && activeHint.from === ci && idx >= activeHint.idx) ||
                            (activeHint?.t === 'c2f' && activeHint.from === ci && isTop) ||
                            (activeHint?.t === 'c2d' && activeHint.from === ci && isTop) ||
                            (activeHint?.t === 'lock' && isTop && card.kind === 'dragon' && card.dragon === activeHint.dragon);
                          return `
                            <div
                              class="${cardClasses(card)} ${movable ? 'movable' : 'unmovable'} ${isSel ? 'selected' : ''} ${isDragonReady ? 'dragon-ready' : ''} ${isHintSrc ? 'hint-src' : ''}"
                              data-card-col="${ci}"
                              data-card-idx="${idx}"
                            >${renderCardInnerHtml(card)}</div>
                          `;
                        })
                        .join('')}
                    </div>
                  `;
                })
                .join('')}
            </div>

            ${
              stuck
                ? `<div class="yads-stuck-bar">
                     <span>No legal moves left on the table.</span>
                     <div style="display:flex;gap:6px;">
                       <button class="yd-stage-btn" id="btnUndoStuck">↶ Undo</button>
                       <button class="yd-stage-btn" id="btnRestartStuck">↺ Restart Deal</button>
                     </div>
                   </div>`
                : ''
            }
          </div>

          ${
            gated && authReady
              ? `
            <div class="yads-gate-overlay">
              <div class="yads-overlay-box">
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>Daily #${puzzleNumber}</span>
                <h2>Sign in for the Daily</h2>
                <p>
                  Three guaranteed-winnable daily deals, one official clear per tier, ranked on the global board.
                  Sign in with your Three Ten / Y.A.S.S. account to carry your handle &amp; studio streak.
                </p>
                ${authError ? `<p style="color:#c83e2b;font-size:0.8rem;margin:-6px 0 12px;">${escapeHtml(authError)}</p>` : ''}
                <div class="yads-auth-stack">
                  <button class="yads-auth-btn yads-auth-apple" id="btnSignInApple" ${authBusy ? 'disabled' : ''}>${authBusy ? 'Signing in...' : 'Sign in with Apple'}</button>
                  <button class="yads-auth-btn yads-auth-google" id="btnSignInGoogle" ${authBusy ? 'disabled' : ''}>${authBusy ? 'Signing in...' : 'Sign in with Google'}</button>
                  <button class="yd-btn" id="btnGoFreeFromGate">Play Free Play without signing in</button>
                </div>
                <div class="yads-gate-foot">Free Play never requires an account. We never sell your data.</div>
              </div>
            </div>
          `
              : pendingStart && authReady
                ? `
            <div class="yads-start-overlay">
              <div class="yads-overlay-box">
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>Daily #${puzzleNumber} · ${spec.label}</span>
                <h2>Ready to deal?</h2>
                <p>
                  <strong>${spec.tagline}</strong> · Guaranteed winnable (Par <strong>${parMoves} moves</strong>).
                  The clock stays at <strong>0:00</strong> until you reveal the table.
                </p>
                <button class="yd-btn yd-btn-primary" id="btnStartDaily" style="width:100%;padding:12px 18px;font-size:0.95rem;">▶ Start ${spec.label} Daily</button>
                <div class="yads-gate-foot">One official win locks in for today's leaderboard · Press Enter or click to begin</div>
              </div>
            </div>
          `
                : ctrl.solved && victoryOverlayOpen
                  ? `
            <div class="yads-victory-overlay">
              <div class="yads-victory-box ${isUnderPar ? 'perfect' : ''}">
                <span class="tag" style="color:${isUnderPar ? '#f6c963' : '#6ee7b7'};">
                  ${isUnderPar ? '★ Table Cleared Under Par!' : 'Table Cleared!'}
                </span>
                <div class="yads-score-big">${shownScore.toLocaleString()} pts</div>
                <div class="yads-victory-meta">
                  <span>Moves ${shownMoves} (Par ${parMoves})</span>
                  <span>Time ${formatElapsed(shownSec)}</span>
                </div>
                ${
                  submitStatus && ctrl.mode === 'daily'
                    ? `<div class="yads-victory-status">${escapeHtml(submitStatus)}</div>`
                    : ''
                }
                <div class="yads-victory-actions">
                  ${
                    nextDailyTier
                      ? `<button class="yd-btn yd-btn-gold" id="btnVictoryNextDaily">Play ${YADS_TIER_CONFIG[nextDailyTier].label} →</button>`
                      : ctrl.mode === 'free'
                        ? `<button class="yd-btn yd-btn-gold" id="btnVictoryNextFree">New Deal →</button>`
                        : ''
                  }
                  <button class="yd-dark-btn" id="btnVictoryCopy">Copy Result</button>
                  <button class="yd-dark-btn" id="btnDismissVictory">View Table</button>
                </div>
              </div>
            </div>
          `
                  : ''
          }
        </section>

        <aside class="yads-side">
          <div class="yads-card-panel ttl-desktop-only-switcher">
            <div class="yads-mode-tabs" role="tablist">
              <button class="yads-mode-tab ${ctrl.mode === 'daily' ? 'active' : ''}" data-mode="daily" role="tab">
                ${ctrl.signedInUser ? '' : '🔒 '}Daily #${puzzleNumber}
              </button>
              <button class="yads-mode-tab ${ctrl.mode === 'free' ? 'active' : ''}" data-mode="free" role="tab">Free Play</button>
            </div>

            <div class="yads-tier-grid">
              ${(['easy', 'medium', 'hard'] as DifficultyTier[])
                .map((t) => {
                  const showPersonal = Boolean(ctrl.signedInUser || (!authReady && ctrl.mode === 'daily'));
                  const comp = ctrl.mode === 'daily' && showPersonal ? dayComp[t] : null;
                  const tSpec = YADS_TIER_CONFIG[t];
                  const sub = comp ? `✓ ${comp.moves}m` : `${tSpec.dragons.length} Dragon${tSpec.dragons.length > 1 ? 's' : ''}`;
                  return `
                    <button class="yads-tier-btn ${ctrl.tier === t ? 'active' : ''} ${comp ? 'done' : ''}" data-tier="${t}">
                      <span class="yads-tier-name">${tSpec.label}</span>
                      <span class="yads-tier-sub">${sub}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>

            <div class="yads-daily-foot">
              ${
                ctrl.mode === 'daily'
                  ? `<span>Sweep: <strong>${ctrl.signedInUser || !authReady ? Object.values(dayComp).filter(Boolean).length : 0}/3</strong></span>
                     <span class="mono">Next in <strong id="yadsCountdown">${formatCountdown(getMsUntilNextEasternMidnight())}</strong></span>`
                  : `<span class="mono">Seed: <strong>${ctrl.deal.seed}</strong></span>
                     <span>Guaranteed winnable</span>`
              }
            </div>
          </div>

          ${
            ctrl.solved
              ? `
            <div class="yads-card-panel yads-result-card ${isUnderPar ? 'perfect' : ''}">
              <span class="tag" style="color:${isUnderPar ? '#f6c963' : '#6ee7b7'};">
                ${isUnderPar ? '★ Table Cleared Under Par!' : 'Table Cleared!'}
              </span>
              <div class="yads-score-big">${shownScore.toLocaleString()} pts</div>
              <div class="yads-result-meta">
                <span>Moves: ${shownMoves} (Par ${parMoves})</span>
                <span>Time: ${formatElapsed(shownSec)}</span>
              </div>
              ${
                submitStatus && ctrl.mode === 'daily'
                  ? `<div style="font-size:0.76rem;color:#93c5fd;margin:-4px 0 10px;">${submitStatus}</div>`
                  : ''
              }
              <div class="yads-result-actions">
                <button class="yd-btn yd-btn-gold" id="btnCopyShare">Copy Result</button>
                ${
                  nextDailyTier
                    ? `<button class="yd-dark-btn" id="btnNextDaily">Play ${YADS_TIER_CONFIG[nextDailyTier].label} →</button>`
                    : ctrl.mode === 'free'
                      ? `<button class="yd-dark-btn" id="btnRestartFree">↺ Replay Deal</button>
                         <button class="yd-dark-btn" id="btnNextFree">New Deal →</button>`
                      : ''
                }
              </div>
            </div>
          `
              : ''
          }

          ${
            ctrl.mode === 'daily'
              ? `
          <div class="yads-card-panel">
            <div class="yads-card-head">
              <h3>Daily #${puzzleNumber} · ${spec.label}</h3>
              <span class="tag">${lbLive ? `Global · ${resolveFirebaseEnv()}` : 'Offline'}</span>
            </div>
            <div class="yads-lb-list">
              ${
                lbLoading
                  ? `<p style="margin:4px 0;font-size:0.84rem;color:var(--muted);">Loading standings...</p>`
                  : !lbLive
                    ? `<p style="margin:4px 0;font-size:0.82rem;color:var(--muted);">Deploy <code>functions:puzzles</code> to post live standings.</p>`
                    : liveEntries.length === 0
                      ? `<p style="margin:4px 0;font-size:0.84rem;color:var(--muted);">No clears on today's ${spec.label} table yet—be the first!</p>`
                      : liveEntries
                          .map(
                            (e) => `
                          <div class="yads-lb-row ${e.isCurrentUser ? 'me' : ''}">
                            <div class="yads-lb-rank ${e.rank <= 3 ? `r${e.rank}` : ''}">${e.rank}</div>
                            <div class="yads-lb-player">
                              ${
                                e.avatar
                                  ? `<img class="yads-lb-avatar" src="${e.avatar}" alt="" width="24" height="24" referrerpolicy="no-referrer" />`
                                  : ''
                              }
                              <div>
                                <div class="yads-lb-name-line">
                                  <span>${escapeHtml(e.displayName)}</span>
                                  ${e.isCreator ? '<span class="yads-creator-pill">Creator</span>' : ''}
                                </div>
                                <div class="yads-lb-detail">${e.detail}</div>
                              </div>
                            </div>
                            <div class="yads-lb-score">${e.score.toLocaleString()}</div>
                          </div>
                        `
                          )
                          .join('')
              }
            </div>
          </div>`
              : `
          <div class="yads-card-panel ttl-free-hook">
            <div class="yads-card-head" style="margin-bottom:2px;">
              <h3>Free Play (Unranked)</h3>
              <span class="tag">Seed ${ctrl.deal.seed}</span>
            </div>
            <p>Practice unlimited guaranteed-winnable tables at your own pace. Ready to compete? <strong>Daily #${puzzleNumber}</strong> has 3 ranked tiers (${sweepCount}/3 done).</p>
            <div class="ttl-free-hook-actions">
              <button class="yd-btn yd-btn-primary" data-mode="daily">Play Daily #${puzzleNumber} →</button>
              <button class="yd-btn" id="btnShareLink">Copy Challenge Link</button>
            </div>
          </div>`
          }

          <div class="yads-card-panel">
            <div class="yads-card-head">
              <h3>Your Daily Stats</h3>
              <button class="yd-btn" id="btnOpenCabinet" style="padding:4px 9px;font-size:0.74rem;">
                Badges ${yadsBadges.filter((a) => Boolean(studio.earnedIds[a.id])).length}/${yadsBadges.length}
              </button>
            </div>
            <div class="yads-stats-grid">
              <div class="yads-stat-cell"><div class="yads-stat-num">${studio.currentStreak}</div><div class="yads-stat-lbl">Studio Streak</div></div>
              <div class="yads-stat-cell"><div class="yads-stat-num">${stats.totalSolved}</div><div class="yads-stat-lbl">Cleared</div></div>
              <div class="yads-stat-cell"><div class="yads-stat-num">${stats.perfectSolves}</div><div class="yads-stat-lbl">Under Par</div></div>
              <div class="yads-stat-cell"><div class="yads-stat-num">${stats.tripleSweeps}</div><div class="yads-stat-lbl">Sweeps</div></div>
            </div>
            <div class="yads-token-strip" id="tokenStrip" title="Click to open Three Ten Trophy Cabinet">
              ${yadsBadges
                .slice(0, 6)
                .map((def) => {
                  const earned = Boolean(studio.earnedIds[def.id]);
                  return `<span class="yads-mini-token" title="${def.name}: ${earned ? def.flavor : def.criteria}">${renderAchievementTokenSvg(def, earned, 38)}</span>`;
                })
                .join('')}
            </div>
          </div>

          <div class="yads-card-panel">
            <details class="yads-rules">
              <summary>How to play Y.A.D.S. <span>+</span></summary>
              <p>
                <strong>Stacking:</strong> Drag or click numbered tiles (1–9) onto a higher tile of a <strong>different suit color</strong>
                (e.g. Jade 6 onto Crimson 7 or Ink 7). Valid alternating runs move together.<br /><br />
                <strong>Dragons:</strong> Dragon tiles cannot be stacked on anything. Once all <strong>4 matching Dragons</strong> are uncovered
                and a Free Cell is empty (or holds one), click the glowing <strong>LOCK</strong> button to seal all 4 permanently into one Free Cell.<br /><br />
                <strong>Tip:</strong> Double-click any tile to quick-place it, or press <code>Z</code> to undo. Every deal is solver-verified winnable!
              </p>
            </details>
          </div>
        </aside>
      </div>
      ${renderAchievementsModal()}
      ${renderProfileModal()}
      ${renderTutorialModal({ gameId: 'yads', open: tutorialOpen, step: tutorialStep })}
      ${renderAchievementToast()}
    `;

    bindEvents();
  }

  function cleanupDragGhost() {
    if (dragInfo?.ghostEl) {
      dragInfo.ghostEl.remove();
    }
    // Belt-and-suspenders: never leave an orphaned ghost node behind
    document.querySelectorAll('.yads-drag-ghost').forEach((el) => el.remove());
    root.querySelectorAll('.dragging-source').forEach((el) => el.classList.remove('dragging-source'));
    root.querySelectorAll('.drop-hover').forEach((el) => el.classList.remove('drop-hover'));
    root.querySelectorAll('.drop-target-active').forEach((el) => el.classList.remove('drop-target-active'));
    dragInfo = null;
  }

  function cancelActiveDrag() {
    if (!dragInfo) return;
    const wasActive = dragInfo.active;
    cleanupDragGhost();
    if (wasActive) {
      ctrl.clearSelection();
      render();
    }
  }

  function bindEvents() {
    // Column cards: drag-and-drop, click-to-select/move, double-click quick move
    root.querySelectorAll<HTMLElement>('[data-card-col]').forEach((el) => {
      const ci = Number(el.dataset.cardCol);
      const idx = Number(el.dataset.cardIdx);

      el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        if (ctrl.solved || ctrl.isBoardBlocked()) return;
        executeQuick('col', ci, idx);
      });

      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        cancelActiveDrag();
      });

      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        clearHint(false);
        cleanupDragGhost();
        if (ctrl.solved || ctrl.isBoardBlocked()) return;

        // If user already selected something else and clicks a valid destination column, move immediately!
        if (
          ctrl.selection &&
          !(ctrl.selection.zone === 'col' && ctrl.selection.col === ci) &&
          ctrl.getValidDestinations().columns.has(ci)
        ) {
          if (ctrl.selection.zone === 'col') {
            executeAction({ t: 'c2c', from: ctrl.selection.col, idx: ctrl.selection.idx, to: ci });
          } else {
            executeAction({ t: 'f2c', slot: ctrl.selection.slot, to: ci });
          }
          return;
        }

        const col = ctrl.state.columns[ci];
        if (!col || !isValidRun(col, idx)) return;
        const rect = el.getBoundingClientRect();
        dragInfo = {
          pointerId: e.pointerId,
          zone: 'col',
          col: ci,
          idx,
          slot: -1,
          cards: col.slice(idx),
          startX: e.clientX,
          startY: e.clientY,
          offsetX: e.clientX - rect.left,
          offsetY: e.clientY - rect.top,
          width: rect.width,
          active: false,
          ghostEl: null,
        };
      });
    });

    // Free cell cards
    root.querySelectorAll<HTMLElement>('[data-free-card]').forEach((el) => {
      const slot = Number(el.dataset.freeCard);

      el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        if (ctrl.solved || ctrl.isBoardBlocked()) return;
        executeQuick('free', slot);
      });

      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        cancelActiveDrag();
      });

      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        clearHint(false);
        cleanupDragGhost();
        if (ctrl.solved || ctrl.isBoardBlocked()) return;
        const cell = ctrl.state.free[slot];
        if (!cell || cell.kind !== 'card') return;
        const rect = el.getBoundingClientRect();
        dragInfo = {
          pointerId: e.pointerId,
          zone: 'free',
          col: -1,
          idx: -1,
          slot,
          cards: [cell.card],
          startX: e.clientX,
          startY: e.clientY,
          offsetX: e.clientX - rect.left,
          offsetY: e.clientY - rect.top,
          width: rect.width,
          active: false,
          ghostEl: null,
        };
      });
    });

    // Empty columns / column background clicks for click-to-move
    root.querySelectorAll<HTMLElement>('[data-col]').forEach((el) => {
      const ci = Number(el.dataset.col);
      el.addEventListener('click', () => {
        if (!ctrl.selection || ctrl.solved || ctrl.isBoardBlocked()) return;
        if (ctrl.selection.zone === 'col') {
          if (ctrl.selection.col === ci) {
            ctrl.clearSelection();
            render();
            return;
          }
          executeAction({ t: 'c2c', from: ctrl.selection.col, idx: ctrl.selection.idx, to: ci });
        } else {
          executeAction({ t: 'f2c', slot: ctrl.selection.slot, to: ci });
        }
      });
    });

    // Empty free cell clicks
    root.querySelectorAll<HTMLElement>('[data-free-slot]').forEach((el) => {
      const slot = Number(el.dataset.freeSlot);
      el.addEventListener('click', () => {
        if (!ctrl.selection || ctrl.solved || ctrl.isBoardBlocked()) return;
        if (ctrl.selection.zone === 'col') {
          const col = ctrl.state.columns[ctrl.selection.col];
          if (col && ctrl.selection.idx === col.length - 1) {
            executeAction({ t: 'c2f', from: ctrl.selection.col, slot });
          }
        }
      });
    });

    // Foundation clicks
    root.querySelectorAll<HTMLElement>('[data-foundation]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!ctrl.selection || ctrl.solved || ctrl.isBoardBlocked()) return;
        if (ctrl.selection.zone === 'col') {
          executeAction({ t: 'c2d', from: ctrl.selection.col });
        } else {
          executeAction({ t: 'f2d', slot: ctrl.selection.slot });
        }
      });
    });

    // Dragon Lock buttons
    root.querySelectorAll<HTMLElement>('[data-lock-dragon]').forEach((el) => {
      el.addEventListener('click', () => {
        executeAction({ t: 'lock', dragon: el.dataset.lockDragon as YadsDragon });
      });
    });

    // Stage buttons
    const doUndo = () => {
      clearHint();
      if (ctrl.undo()) {
        puzzleAudio.play('undo');
        render();
      }
    };
    const doRestart = () => {
      clearHint();
      if (ctrl.restartSameDeal()) {
        puzzleAudio.play('undo');
        render();
      }
    };
    root.querySelector('#btnHint')?.addEventListener('click', playAllHints);
    root.querySelector('#btnUndo')?.addEventListener('click', doUndo);
    root.querySelector('#btnUndoStuck')?.addEventListener('click', doUndo);
    root.querySelector('#btnRestart')?.addEventListener('click', doRestart);
    root.querySelector('#btnRestartStuck')?.addEventListener('click', doRestart);
    root.querySelector('#btnRestartFree')?.addEventListener('click', doRestart);
    root.querySelector('#btnStartDaily')?.addEventListener('click', triggerStartDaily);

    root.querySelector('#btnGameSwitcher')?.addEventListener('click', (e) => {
      e.stopPropagation();
      switcherOpen = !switcherOpen;
      render();
    });

    root.querySelector('#btnMute')?.addEventListener('click', () => {
      puzzleAudio.toggleMute();
      render();
    });

    // Auth & Profile controls
    root.querySelector('#btnQuickSignIn')?.addEventListener('click', () => {
      authError = null;
      ctrl.openDailyTier();
      render();
    });
    root.querySelector('#btnSignInApple')?.addEventListener('click', async () => {
      authBusy = true;
      authError = null;
      render();
      try {
        await signInWithAppleWeb();
      } catch (err) {
        authError = err instanceof Error ? err.message : 'Apple sign-in failed.';
      } finally {
        authBusy = false;
        render();
      }
    });
    root.querySelector('#btnSignInGoogle')?.addEventListener('click', async () => {
      authBusy = true;
      authError = null;
      render();
      try {
        await signInWithGoogleWeb();
      } catch (err) {
        authError = err instanceof Error ? err.message : 'Google sign-in failed.';
      } finally {
        authBusy = false;
        render();
      }
    });
    root.querySelector('#btnSignOut')?.addEventListener('click', async () => {
      await signOutWeb();
    });
    root.querySelector('#btnGoFreeFromGate')?.addEventListener('click', () => {
      ctrl.setMode('free');
      render();
    });

    // Profile modal events
    root.querySelector('#btnOpenProfile')?.addEventListener('click', () => openProfileModal());
    root.querySelector('#btnCloseProfile')?.addEventListener('click', () => {
      profileOpen = false;
      render();
    });
    root.querySelector('#btnCancelProfile')?.addEventListener('click', () => {
      profileOpen = false;
      render();
    });
    root.querySelector('#profileBackdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'profileBackdrop') {
        profileOpen = false;
        render();
      }
    });
    root.querySelector('#inputProfileName')?.addEventListener('input', (e) => {
      profileDraftName = (e.target as HTMLInputElement).value;
      profileError = null;
      const preview = root.querySelector('.yads-profile-preview-name');
      if (preview) preview.textContent = profileDraftName.trim() || activeProfile?.name || '';
    });
    root.querySelector('#btnRandomHandle')?.addEventListener('click', () => {
      profileDraftName = generateRandomHandle();
      profileError = null;
      render();
    });
    root.querySelectorAll<HTMLElement>('[data-avatar-style]').forEach((el) => {
      el.addEventListener('click', () => {
        profileDraftStyle = el.dataset.avatarStyle as GravatarStyle;
        render();
      });
    });
    root.querySelector('#btnSaveProfile')?.addEventListener('click', async () => {
      if (!activeProfile || profileSaving) return;
      const check = validateHandle(profileDraftName);
      if (!check.ok) {
        profileError = check.error;
        render();
        return;
      }
      profileSaving = true;
      profileError = null;
      render();
      try {
        const nextPhotoUrl =
          profileStyleUrls[profileDraftStyle] ||
          (await avatarUrlForUid(activeProfile.uid, profileDraftStyle));
        const updated = await updateYassProfile(activeProfile, {
          name: check.value,
          photoUrl: nextPhotoUrl,
        });
        activeProfile = updated;
        ctrl.setSignedInUser({
          uid: updated.uid,
          email: updated.email,
          name: updated.name,
          photoUrl: updated.photoUrl,
          nameIsGenerated: updated.nameIsGenerated,
          photoIsGenerated: updated.photoIsGenerated,
          provider: updated.provider,
        });
        profileOpen = false;
        render();
      } catch (err) {
        profileError = err instanceof Error ? err.message : 'Unable to save profile.';
      } finally {
        profileSaving = false;
        render();
      }
    });

    root.querySelector('#btnOpenTutorial')?.addEventListener('click', () => {
      tutorialStep = 0;
      tutorialOpen = true;
      render();
    });
    root.querySelector('#btnCloseTutorial')?.addEventListener('click', () => {
      tutorialOpen = false;
      render();
    });
    root.querySelector('#btnTutDone')?.addEventListener('click', () => {
      tutorialOpen = false;
      render();
    });
    root.querySelector('#btnTutPrev')?.addEventListener('click', () => {
      tutorialStep = Math.max(0, tutorialStep - 1);
      render();
    });
    root.querySelector('#btnTutNext')?.addEventListener('click', () => {
      tutorialStep = Math.min(2, tutorialStep + 1);
      render();
    });
    root.querySelectorAll<HTMLElement>('[data-tut-step]').forEach((el) => {
      el.addEventListener('click', () => {
        tutorialStep = Number(el.dataset.tutStep);
        render();
      });
    });
    root.querySelector('#tutorialBackdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'tutorialBackdrop') {
        tutorialOpen = false;
        render();
      }
    });

    // Mode & tier switching (both mobile above-the-board bar & desktop sidebar)
    root.querySelectorAll<HTMLElement>('[data-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        clearHint(false);
        const next = el.dataset.mode as 'daily' | 'free';
        if (next === 'daily') {
          if (ctrl.setMode('daily')) {
            submitStatus = null;
            victoryOverlayOpen = false;
            window.history.replaceState({}, '', '/yads/');
            render();
            refreshLeaderboard(true);
          }
        } else if (ctrl.setMode('free')) {
          victoryOverlayOpen = false;
          render();
        }
      });
    });
    root.querySelectorAll<HTMLElement>('[data-tier]').forEach((el) => {
      el.addEventListener('click', () => {
        clearHint(false);
        if (ctrl.setTier(el.dataset.tier as DifficultyTier)) {
          submitStatus = null;
          victoryOverlayOpen = false;
          render();
          refreshLeaderboard(true);
        }
      });
    });
    const handleNewFree = () => {
      victoryOverlayOpen = false;
      ctrl.dealNewFreeBoard();
      render();
    };
    root.querySelector('#btnNewFree')?.addEventListener('click', handleNewFree);
    root.querySelector('#btnNextFree')?.addEventListener('click', handleNewFree);
    root.querySelector('#btnVictoryNextFree')?.addEventListener('click', handleNewFree);

    const handleNextDaily = () => {
      victoryOverlayOpen = false;
      submitStatus = null;
      ctrl.openDailyTier();
      render();
      refreshLeaderboard(true);
    };
    root.querySelector('#btnNextDaily')?.addEventListener('click', handleNextDaily);
    root.querySelector('#btnVictoryNextDaily')?.addEventListener('click', handleNextDaily);
    root.querySelector('#btnDismissVictory')?.addEventListener('click', () => {
      victoryOverlayOpen = false;
      render();
    });

    root.querySelector('#btnShareLink')?.addEventListener('click', (e) => {
      const url = `${window.location.origin}/yads/?seed=${encodeURIComponent(ctrl.deal.seed)}&tier=${ctrl.tier}`;
      navigator.clipboard?.writeText(url);
      (e.currentTarget as HTMLElement).textContent = '✓ Link Copied';
    });

    const handleCopyShare = (e: Event) => {
      const dayComp = ctrl.getDayCompletions();
      const shownMoves = ctrl.lockedCompletion ? ctrl.lockedCompletion.moves : ctrl.moveLog.length;
      const shownSec = ctrl.lockedCompletion ? ctrl.lockedCompletion.elapsedSec : ctrl.freeSolvedSec;
      const shownScore = ctrl.lockedCompletion
        ? ctrl.lockedCompletion.score
        : (ctrl.freeSolvedScore ?? 0);
      const text = buildYadsShareCard({
        isDaily: ctrl.mode === 'daily',
        puzzleNumber,
        dateKey,
        tier: ctrl.tier,
        moves: shownMoves,
        parMoves: ctrl.deal.parMoves,
        elapsedSec: shownSec,
        score: shownScore,
        dayCompletions: dayComp,
      });
      navigator.clipboard?.writeText(text);
      (e.currentTarget as HTMLElement).textContent = '✓ Copied!';
    };
    root.querySelector('#btnCopyShare')?.addEventListener('click', handleCopyShare);
    root.querySelector('#btnVictoryCopy')?.addEventListener('click', handleCopyShare);

    // Trophy Cabinet modal
    const openCab = () => {
      cabinetOpen = true;
      render();
    };
    root.querySelector('#btnOpenCabinet')?.addEventListener('click', openCab);
    root.querySelector('#tokenStrip')?.addEventListener('click', openCab);
    root.querySelector('#btnCloseCabinet')?.addEventListener('click', () => {
      cabinetOpen = false;
      render();
    });
    root.querySelector('#cabinetBackdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'cabinetBackdrop') {
        cabinetOpen = false;
        render();
      }
    });
    root.querySelector('#cabTabYads')?.addEventListener('click', () => {
      cabinetTab = 'yads';
      render();
    });
    root.querySelector('#cabTabAll')?.addEventListener('click', () => {
      cabinetTab = 'all';
      render();
    });
  }

  window.addEventListener('click', (e) => {
    if (switcherOpen && !(e.target as HTMLElement)?.closest('.ttl-switcher-wrap')) {
      switcherOpen = false;
      render();
    }
  });

  function rectOverlapArea(
    a: { left: number; top: number; right: number; bottom: number },
    b: { left: number; top: number; right: number; bottom: number }
  ): number {
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? w * h : 0;
  }

  function pointToRectDist(
    px: number,
    py: number,
    r: { left: number; top: number; right: number; bottom: number }
  ): number {
    const dx = px < r.left ? r.left - px : px > r.right ? px - r.right : 0;
    const dy = py < r.top ? r.top - py : py > r.bottom ? py - r.bottom : 0;
    return Math.hypot(dx, dy);
  }

  /**
   * Forgiving card-overlap drop resolver: checks ALL legal drop zones using the
   * dragged card's full bounding box (not just the single cursor pixel), extends
   * column hit boxes to the full tableau height, and snaps cleanly unless the
   * player intentionally drops the card back onto its own origin.
   */
  function resolveForgivingDropTarget(
    info: NonNullable<typeof dragInfo>,
    clientX: number,
    clientY: number
  ): { action: YadsAction; el: HTMLElement } | null {
    const cardHeight = Math.max(88, Math.min(130, info.width * 1.38));
    const cardLeft = clientX - info.offsetX;
    const cardTop = clientY - info.offsetY;
    const rawCardBox = {
      left: cardLeft,
      top: cardTop,
      right: cardLeft + info.width,
      bottom: cardTop + cardHeight,
    };
    // Expanded forgiveness box so slightly off-center drops still catch legal neighbors
    const pad = 12;
    const cardBox = {
      left: rawCardBox.left - pad,
      top: rawCardBox.top - pad,
      right: rawCardBox.right + pad,
      bottom: rawCardBox.bottom + pad,
    };
    const cardCx = (rawCardBox.left + rawCardBox.right) / 2;
    const cardCy = (rawCardBox.top + rawCardBox.bottom) / 2;

    const tableauRect = root.querySelector<HTMLElement>('.yads-tableau')?.getBoundingClientRect();
    const tableauBottom = tableauRect ? tableauRect.bottom + 36 : 0;

    // If the player places the card right back on its own origin (>65% overlap), let them cancel cleanly
    const sourceEl =
      info.zone === 'col'
        ? root.querySelector<HTMLElement>(`[data-col="${info.col}"]`)
        : root.querySelector<HTMLElement>(`[data-free-slot="${info.slot}"]`);
    let originArea = 0;
    if (sourceEl) {
      const sr = sourceEl.getBoundingClientRect();
      const sBox = {
        left: sr.left,
        top: sr.top,
        right: sr.right,
        bottom: info.zone === 'col' && tableauBottom ? Math.max(sr.bottom, tableauBottom) : sr.bottom,
      };
      originArea = rectOverlapArea(rawCardBox, sBox);
    }

    const valid = ctrl.getValidDestinations();
    const candidates: Array<{
      action: YadsAction;
      el: HTMLElement;
      box: { left: number; top: number; right: number; bottom: number };
      priority: number;
    }> = [];

    const addCand = (
      el: HTMLElement | null,
      action: YadsAction,
      priority: number,
      extendToTableauBottom = false
    ) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      candidates.push({
        action,
        el,
        priority,
        box: {
          left: r.left - 6,
          top: r.top - 6,
          right: r.right + 6,
          bottom:
            extendToTableauBottom && tableauBottom
              ? Math.max(r.bottom + 12, tableauBottom)
              : r.bottom + 10,
        },
      });
    };

    // 1. Ready Dragon Lock targets (LOCK button + Free Cells holding matching Dragon)
    if (info.cards.length === 1 && info.cards[0].kind === 'dragon') {
      const draggedDragon = info.cards[0].dragon;
      if (canLockDragon(ctrl.state, draggedDragon)) {
        addCand(
          root.querySelector<HTMLElement>(`[data-lock-dragon="${draggedDragon}"]`),
          { t: 'lock', dragon: draggedDragon },
          3
        );
        for (let s = 0; s < ctrl.state.free.length; s++) {
          const cell = ctrl.state.free[s];
          if (cell?.kind === 'card' && cell.card.kind === 'dragon' && cell.card.dragon === draggedDragon) {
            addCand(
              root.querySelector<HTMLElement>(`[data-free-slot="${s}"]`),
              { t: 'lock', dragon: draggedDragon },
              3
            );
          }
        }
      }
    }

    // 2. Foundation target (single movable card)
    if (valid.foundation && info.cards.length === 1) {
      const card = info.cards[0];
      const fKey = card.kind === 'flower' ? 'flower' : card.kind === 'num' ? card.suit : null;
      if (fKey) {
        const action: YadsAction =
          info.zone === 'col' ? { t: 'c2d', from: info.col } : { t: 'f2d', slot: info.slot };
        addCand(root.querySelector<HTMLElement>(`[data-foundation="${fKey}"]`), action, 2);
      }
    }

    // 3. Empty Free Cell targets (single top card from column)
    if (info.zone === 'col' && info.cards.length === 1) {
      valid.freeSlots.forEach((s) => {
        addCand(
          root.querySelector<HTMLElement>(`[data-free-slot="${s}"]`),
          { t: 'c2f', from: info.col, slot: s },
          1
        );
      });
    }

    // 4. Legal Tableau Column targets (extended to full tableau bottom!)
    valid.columns.forEach((ci) => {
      if (info.zone === 'col' && ci === info.col) return;
      const action: YadsAction =
        info.zone === 'col'
          ? { t: 'c2c', from: info.col, idx: info.idx, to: ci }
          : { t: 'f2c', slot: info.slot, to: ci };
      addCand(root.querySelector<HTMLElement>(`[data-col="${ci}"]`), action, 2, true);
    });

    let best: { action: YadsAction; el: HTMLElement; score: number; overlap: number } | null = null;
    const rawCardArea = Math.max(1, info.width * cardHeight);

    for (const c of candidates) {
      const overlap = rectOverlapArea(cardBox, c.box);
      const dist = pointToRectDist(cardCx, cardCy, c.box);
      if (overlap <= 0 && dist > 38) continue;

      // Combine overlap ratio + gentle priority nudge + proximity tie-break
      const score =
        overlap > 0
          ? overlap / rawCardArea + c.priority * 0.04 - dist * 0.0005
          : 0.001 * (38 - dist) / 38;

      if (!best || score > best.score) {
        best = { action: c.action, el: c.el, score, overlap };
      }
    }

    if (!best) return null;

    // Respect intentional drop-back-on-origin cancel (card barely left its starting slot/column)
    if (originArea > rawCardArea * 0.62 && best.overlap < originArea * 0.5) {
      return null;
    }

    return { action: best.action, el: best.el };
  }

  // Global pointer drag handlers
  window.addEventListener('pointermove', (e) => {
    if (!dragInfo || e.pointerId !== dragInfo.pointerId) return;
    // Mouse button released outside the window
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      cancelActiveDrag();
      return;
    }
    const dist = Math.hypot(e.clientX - dragInfo.startX, e.clientY - dragInfo.startY);
    if (!dragInfo.active && dist >= 7) {
      dragInfo.active = true;
      if (dragInfo.zone === 'col') {
        ctrl.selection = { zone: 'col', col: dragInfo.col, idx: dragInfo.idx };
        // Dim source cards
        for (let k = dragInfo.idx; k < ctrl.state.columns[dragInfo.col].length; k++) {
          root
            .querySelector(`[data-card-col="${dragInfo.col}"][data-card-idx="${k}"]`)
            ?.classList.add('dragging-source');
        }
      } else {
        ctrl.selection = { zone: 'free', slot: dragInfo.slot };
        root
          .querySelector(`[data-free-card="${dragInfo.slot}"]`)
          ?.classList.add('dragging-source');
      }

      // Highlight legal targets while dragging
      const valid = ctrl.getValidDestinations();
      valid.columns.forEach((ci) =>
        root.querySelector(`[data-col="${ci}"]`)?.classList.add('valid-dest')
      );
      valid.freeSlots.forEach((s) =>
        root.querySelector(`[data-free-slot="${s}"]`)?.classList.add('valid-dest')
      );
      if (
        dragInfo.cards.length === 1 &&
        dragInfo.cards[0].kind === 'dragon' &&
        canLockDragon(ctrl.state, dragInfo.cards[0].dragon)
      ) {
        root
          .querySelector(`[data-lock-dragon="${dragInfo.cards[0].dragon}"]`)
          ?.classList.add('drop-hover');
      }

      // Mount floating ghost stack
      const ghost = document.createElement('div');
      ghost.className = 'yads-drag-ghost';
      ghost.style.width = `${dragInfo.width}px`;
      ghost.innerHTML = dragInfo.cards
        .map((c) => `<div class="${cardClasses(c)}">${renderCardInnerHtml(c)}</div>`)
        .join('');
      document.body.appendChild(ghost);
      dragInfo.ghostEl = ghost;
    }

    if (dragInfo.active && dragInfo.ghostEl) {
      dragInfo.ghostEl.style.left = `${e.clientX - dragInfo.offsetX}px`;
      dragInfo.ghostEl.style.top = `${e.clientY - dragInfo.offsetY}px`;

      // Live magnetic preview of the exact target that will catch this card on release
      const best = resolveForgivingDropTarget(dragInfo, e.clientX, e.clientY);
      root.querySelectorAll('.drop-target-active').forEach((el) => {
        if (el !== best?.el) el.classList.remove('drop-target-active');
      });
      if (best) best.el.classList.add('drop-target-active');
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!dragInfo || e.pointerId !== dragInfo.pointerId) return;
    const info = dragInfo;
    if (!info.active) {
      // Short click -> toggle selection
      cleanupDragGhost();
      const changed =
        info.zone === 'col'
          ? ctrl.selectColumnCard(info.col, info.idx)
          : ctrl.selectFreeCell(info.slot);
      if (changed) {
        puzzleAudio.play('select');
        render();
      }
      return;
    }

    // Active drag ended -> use forgiving card-overlap & magnetic target resolver
    const resolved = resolveForgivingDropTarget(info, e.clientX, e.clientY);
    cleanupDragGhost();

    if (resolved) {
      executeAction(resolved.action, true);
      return;
    }

    ctrl.clearSelection();
    render();
  });

  // Clean up any in-progress drag on touch long-press cancellation, context menu, or tab switch
  window.addEventListener('pointercancel', (e) => {
    if (dragInfo && e.pointerId === dragInfo.pointerId) {
      cancelActiveDrag();
    }
  });
  window.addEventListener('blur', cancelActiveDrag);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelActiveDrag();
  });

  window.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement)?.tagName === 'INPUT') {
      if (e.key === 'Escape' && profileOpen) {
        profileOpen = false;
        render();
      }
      return;
    }
    if (switcherOpen && e.key === 'Escape') {
      switcherOpen = false;
      render();
      return;
    }
    if (tutorialOpen && e.key === 'Escape') {
      tutorialOpen = false;
      render();
      return;
    }
    if (profileOpen && e.key === 'Escape') {
      profileOpen = false;
      render();
      return;
    }
    if (cabinetOpen && e.key === 'Escape') {
      cabinetOpen = false;
      render();
      return;
    }
    if (ctrl.dailyPendingStart && !ctrl.isDailyGated() && authReady) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerStartDaily();
      }
      return;
    }
    if (ctrl.isBoardBlocked()) return;

    const k = e.key.toLowerCase();
    if (k === 'h') {
      playAllHints();
    } else if (k === 'z') {
      clearHint(false);
      if (ctrl.undo()) {
        puzzleAudio.play('undo');
        render();
      }
    } else if (k === 'r') {
      clearHint(false);
      if (ctrl.restartSameDeal()) {
        puzzleAudio.play('undo');
        render();
      }
    } else if (e.key === 'Escape') {
      if (hintPlaying || activeHint) {
        clearHint(true);
      } else if (ctrl.selection) {
        ctrl.clearSelection();
        render();
      }
    }
  });

  window.setInterval(() => {
    const sec = ctrl.tickElapsed();
    const clock = document.getElementById('yadsClock');
    if (clock && !ctrl.solved && !ctrl.isBoardBlocked()) {
      clock.textContent = formatElapsed(sec);
    }
    const cd = document.getElementById('yadsCountdown');
    if (cd) cd.textContent = formatCountdown(getMsUntilNextEasternMidnight());
  }, 500);

  watchDailyRollover({
    mountedDateKey: dateKey,
    isMidAttempt: () => !ctrl.solved && !ctrl.isBoardBlocked() && ctrl.moveLog.length > 0,
  });

  render();
}
