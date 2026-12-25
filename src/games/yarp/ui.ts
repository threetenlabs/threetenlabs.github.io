import {
  ACHIEVEMENTS,
  renderAchievementTokenSvg,
  type AchievementDef,
} from '../platform/achievements.ts';
import { puzzleAudio } from '../platform/audio.ts';
import {
  formatCountdown,
  formatElapsed,
  getEasternDateKey,
  getMsUntilNextEasternMidnight,
  getPreviousDateKey,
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
import { YarpController } from './controller.ts';
import {
  BOARD_SIZE,
  buildYarpShareCard,
  generateBoard,
  getDailySeed,
  PUCK_META,
  TIER_CONFIG,
} from './engine.ts';
import type { DirIndex, YarpBoard } from './types.ts';

const PUCK_SHAPE_SVGS = [
  // 0: Red hero star — bold and prominent
  `<svg class="yarp-shape-svg is-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8l3.09 6.26 6.91 1-5 4.87 1.18 6.88L12 17.56l-6.18 3.25L7 13.93 2 9.06l6.91-1L12 1.8z"/></svg>`,
  // 1: Blue circle
  `<svg class="yarp-shape-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.2" fill="currentColor"/></svg>`,
  // 2: Green square
  `<svg class="yarp-shape-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.6" fill="currentColor"/></svg>`,
  // 3: Amber triangle
  `<svg class="yarp-shape-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 5.2L19.4 18H4.6L12 5.2z"/></svg>`,
] as const;

export function mountYarpApp(root: HTMLElement): void {
  const store = new DailyStore('yarp');

  const dateKey = getEasternDateKey();
  const yesterdayKey = getPreviousDateKey(dateKey);
  const puzzleNumber = getPuzzleNumber(dateKey);
  const yesterdayNumber = Math.max(1, puzzleNumber - 1);
  const urlParams = new URLSearchParams(window.location.search);

  const ctrl = new YarpController({
    dateKey,
    store,
    sharedSeed: urlParams.get('seed'),
    sharedTier: urlParams.get('tier'),
  });

  // Live Firebase state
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

  // Edit Profile Modal state
  let profileOpen = false;
  let profileDraftName = '';
  let profileDraftStyle: GravatarStyle = 'robohash';
  let profileStyleUrls: Partial<Record<GravatarStyle, string>> = {};
  let profileSaving = false;
  let profileError: string | null = null;

  async function openProfileModal() {
    if (!activeProfile) return;
    profileDraftName = activeProfile.name;
    profileDraftStyle = detectGravatarStyle(activeProfile.photoUrl);
    profileError = null;
    profileSaving = false;
    profileOpen = true;
    render();
    // Precompute deterministic Gravatar preview URLs for all 4 Y.A.S.S. styles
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
      gameId: 'yarp',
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

  // Subscribe to shared Y.A.S.S. Firebase Auth session across threetenlabs.com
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
      const cloudDay = await fetchCloudDailyCompletions(profile.uid, 'yarp', dateKey);
      ctrl.hydrateCloudCompletions(cloudDay);
      if (!urlParams.get('seed') && ctrl.mode === 'free' && ctrl.moveLog.length === 0) {
        ctrl.setMode('daily');
      }
    } else {
      profileOpen = false;
    }
    await refreshLeaderboard();
  });

  let bumpingPuck: number | null = null;
  let swipePuck: number | null = null;
  let swipeStartX = 0;
  let swipeStartY = 0;
  let timerFlashing = false;
  let timerFlashHandle: number | null = null;

  function triggerStartDaily() {
    if (!ctrl.startDailyAttempt()) return;
    puzzleAudio.play('select');
    timerFlashing = true;
    if (timerFlashHandle !== null) window.clearTimeout(timerFlashHandle);
    timerFlashHandle = window.setTimeout(() => {
      timerFlashing = false;
      timerFlashHandle = null;
      const clock = document.getElementById('yarpClock');
      if (clock) clock.classList.remove('timer-flash');
    }, 1150);
    render();
  }

  // Yesterday's Optimal Modal state (strictly yesterday's closed Daily — never today's!)
  let yesterdayOpen = false;
  let yesterdayTier: DifficultyTier = 'easy';
  let yesterdayBoard: YarpBoard | null = null;
  let yesterdayStep = 0;
  let yesterdayPlaying = false;
  let yesterdayTimer: number | null = null;

  // Achievements Cabinet & Toast state
  let cabinetOpen = false;
  let tutorialOpen = false;
  let tutorialStep = 0;
  let switcherOpen = false;
  let toastQueue: AchievementDef[] = [];
  let toastTimer: number | null = null;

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

  function renderProfileModal(): string {
    if (!profileOpen || !activeProfile) return '';
    const previewUrl = profileStyleUrls[profileDraftStyle] || activeProfile.photoUrl;
    return `
      <div class="yarp-modal-backdrop" id="profileBackdrop" role="dialog" aria-modal="true" aria-label="Edit Three Ten Labs Profile">
        <div class="yarp-modal-card" style="max-width:440px;">
          <div class="yarp-modal-head">
            <div>
              <span class="tag">Three Ten Labs Profile</span>
              <h2>Edit Handle &amp; Avatar</h2>
            </div>
            <button class="y-btn" id="btnCloseProfile" style="padding:5px 10px;">Close</button>
          </div>

          <div class="yarp-profile-hero">
            ${
              previewUrl
                ? `<img class="yarp-profile-avatar-lg" src="${previewUrl}" alt="" width="64" height="64" referrerpolicy="no-referrer" />`
                : `<div class="yarp-profile-avatar-lg"></div>`
            }
            <div>
              <div class="yarp-profile-preview-name">${escapeHtml(profileDraftName || activeProfile.name)}</div>
              <div class="yarp-profile-hint">Shared across Y.A.S.S. and all Three Ten Labs leaderboards.</div>
            </div>
          </div>

          <label class="yarp-field-label" for="inputProfileName">Leaderboard Handle</label>
          <div class="yarp-name-row">
            <input
              id="inputProfileName"
              class="yarp-text-input"
              type="text"
              maxlength="25"
              autocomplete="off"
              value="${escapeHtml(profileDraftName)}"
              placeholder="3–25 characters"
            />
            <button class="y-btn" id="btnRandomHandle" type="button" title="Generate a random handle">Random</button>
          </div>
          ${
            profileError
              ? `<div class="yarp-field-error">${escapeHtml(profileError)}</div>`
              : `<div class="yarp-field-note">3–25 characters. We never pull your real name or photo from Apple or Google.</div>`
          }

          <div class="yarp-field-label" style="margin-top:14px;">Avatar Style</div>
          <div class="yarp-avatar-grid">
            ${GRAVATAR_STYLES.map((style) => {
              const url = profileStyleUrls[style] || '';
              return `
                <button
                  type="button"
                  class="yarp-avatar-choice ${profileDraftStyle === style ? 'active' : ''}"
                  data-avatar-style="${style}"
                >
                  ${
                    url
                      ? `<img src="${url}" alt="${GRAVATAR_STYLE_LABELS[style]}" width="48" height="48" referrerpolicy="no-referrer" />`
                      : `<span class="yarp-avatar-placeholder"></span>`
                  }
                  <span>${GRAVATAR_STYLE_LABELS[style]}</span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="yarp-profile-actions">
            <button class="y-btn" id="btnCancelProfile" type="button">Cancel</button>
            <button class="y-btn y-btn-primary" id="btnSaveProfile" type="button" ${profileSaving ? 'disabled' : ''}>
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
    const earnedCount = ACHIEVEMENTS.filter((a) => Boolean(studio.earnedIds[a.id])).length;
    return `
      <div class="yarp-modal-backdrop" id="cabinetBackdrop" role="dialog" aria-modal="true" aria-label="Three Ten Labs Achievements">
        <div class="yarp-modal-card" style="max-width:520px;">
          <div class="yarp-modal-head">
            <div>
              <span class="tag">Three Ten Trophy Cabinet · ${earnedCount}/${ACHIEVEMENTS.length}</span>
              <h2>Achievements</h2>
            </div>
            <button class="y-btn" id="btnCloseCabinet" style="padding:5px 10px;">Close</button>
          </div>
          <div class="yarp-ach-list">
            ${ACHIEVEMENTS.map((def) => {
              const earned = Boolean(studio.earnedIds[def.id]);
              return `
                <div class="yarp-ach-row ${earned ? 'earned' : 'locked'}">
                  <div class="yarp-ach-token">${renderAchievementTokenSvg(def, earned, 50)}</div>
                  <div>
                    <div class="yarp-ach-name">
                      <span>${def.name}</span>
                      ${def.scope === 'studio' ? '<span class="yarp-scope-pill">All Games</span>' : ''}
                    </div>
                    <div class="yarp-ach-desc">${earned ? def.flavor : def.criteria}</div>
                  </div>
                </div>
              `;
            }).join('')}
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
      <div class="yarp-toast" role="status" aria-live="polite">
        <div class="yarp-ach-token">${renderAchievementTokenSvg(latest, true, 42)}</div>
        <div>
          <div class="yarp-toast-kicker">Achievement Unlocked${extra}</div>
          <div class="yarp-toast-title">${latest.name}</div>
          <div class="yarp-toast-sub">${latest.flavor}</div>
        </div>
      </div>
    `;
  }

  function stopYesterdayPlayback() {
    if (yesterdayTimer !== null) {
      window.clearTimeout(yesterdayTimer);
      yesterdayTimer = null;
    }
    yesterdayPlaying = false;
  }

  function loadYesterdayBoard(t: DifficultyTier) {
    stopYesterdayPlayback();
    yesterdayTier = t;
    yesterdayBoard = generateBoard(getDailySeed(yesterdayKey), t);
    yesterdayStep = 0;
  }

  function getYesterdayPositions(): [number, number, number, number] {
    if (!yesterdayBoard) return [0, 1, 2, 3];
    const pos = [...yesterdayBoard.startPositions] as [number, number, number, number];
    const limit = Math.min(yesterdayStep, yesterdayBoard.optimalMoves.length);
    for (let i = 0; i < limit; i++) {
      const mv = yesterdayBoard.optimalMoves[i];
      pos[mv.puck] = mv.to;
    }
    return pos;
  }

  function toggleYesterdayPlay() {
    if (!yesterdayBoard) return;
    if (yesterdayPlaying) {
      stopYesterdayPlayback();
      render();
      return;
    }
    if (yesterdayStep >= yesterdayBoard.optimalMoves.length) {
      yesterdayStep = 0;
    }
    yesterdayPlaying = true;
    render();
    const tick = () => {
      if (!yesterdayPlaying || !yesterdayBoard) return;
      if (yesterdayStep >= yesterdayBoard.optimalMoves.length) {
        yesterdayPlaying = false;
        render();
        return;
      }
      yesterdayStep += 1;
      puzzleAudio.play('bump');
      render();
      if (yesterdayStep < yesterdayBoard.optimalMoves.length) {
        yesterdayTimer = window.setTimeout(tick, 580);
      } else {
        yesterdayPlaying = false;
        render();
      }
    };
    yesterdayTimer = window.setTimeout(tick, 320);
  }

  function renderYesterdayModal(): string {
    if (!yesterdayOpen || !yesterdayBoard) return '';
    const yPos = getYesterdayPositions();
    const optTotal = yesterdayBoard.optimalMoves.length;
    const activePuck =
      yesterdayStep > 0 ? yesterdayBoard.optimalMoves[yesterdayStep - 1].puck : 0;
    const yourRec = store.getCompletion(yesterdayKey, yesterdayTier);

    return `
      <div class="yarp-modal-backdrop" id="yesterdayBackdrop" role="dialog" aria-modal="true" aria-label="Yesterday's Optimal Solution">
        <div class="yarp-modal-card">
          <div class="yarp-modal-head">
            <div>
              <span class="tag">Daily #${yesterdayNumber} · ${yesterdayKey}</span>
              <h2>Yesterday's Optimal Solution</h2>
            </div>
            <button class="y-btn" id="btnCloseYesterday" style="padding:5px 10px;">Close</button>
          </div>

          <div class="yarp-tier-grid">
            ${(['easy', 'medium', 'hard'] as DifficultyTier[])
              .map(
                (t) => `
              <button class="yarp-tier-btn ${yesterdayTier === t ? 'active' : ''}" data-ytier="${t}">
                <span class="yarp-tier-name">${TIER_CONFIG[t].label}</span>
              </button>
            `
              )
              .join('')}
          </div>

          <div class="yarp-modal-board-wrap">
            <div class="yarp-board-frame">
              ${Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, idx) => {
                const r = Math.floor(idx / BOARD_SIZE);
                const c = idx % BOARD_SIZE;
                const w = yesterdayBoard!.walls[idx];
                const cls = [
                  'yarp-cell',
                  (r + c) % 2 === 1 ? 'alt' : '',
                  w & 1 ? 'wt' : '',
                  w & 2 ? 'wr' : '',
                  w & 4 ? 'wb' : '',
                  w & 8 ? 'wl' : '',
                  idx === yesterdayBoard!.goal ? 'goal' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return `<div class="${cls}">${
                  idx === yesterdayBoard!.goal ? `<div class="yarp-goal-beacon">${PUCK_SHAPE_SVGS[0]}</div>` : ''
                }</div>`;
              }).join('')}

              <div class="yarp-pucks">
                ${yPos
                  .map((pos, pi) => {
                    const r = Math.floor(pos / BOARD_SIZE);
                    const c = pos % BOARD_SIZE;
                    return `
                      <div
                        class="yarp-puck puck-${pi} ${activePuck === pi && yesterdayStep > 0 ? 'selected' : ''}"
                        style="left:${c * 12.5}%;top:${r * 12.5}%;pointer-events:none;"
                      >
                        <div class="yarp-puck-disc">${PUCK_SHAPE_SVGS[pi]}</div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <div class="yarp-modal-controls">
              <div style="display:flex;gap:6px;">
                <button class="y-stage-btn" id="btnYPrev" ${yesterdayStep === 0 ? 'disabled' : ''}>◀ Prev</button>
                <button class="y-stage-btn" id="btnYPlay">${yesterdayPlaying ? '❚❚ Pause' : yesterdayStep >= optTotal ? '↺ Replay' : '▶ Play'}</button>
                <button class="y-stage-btn" id="btnYNext" ${yesterdayStep >= optTotal ? 'disabled' : ''}>Next ▶</button>
              </div>
              <span class="yarp-step-status">Move ${yesterdayStep} / ${optTotal}</span>
            </div>
          </div>

          <div class="yarp-yesterday-you">
            ${
              yourRec
                ? `Your Daily #${yesterdayNumber} (${TIER_CONFIG[yesterdayTier].label}): <strong>${yourRec.moves} moves</strong> (${yourRec.moves === yourRec.optimal ? '★ Optimal!' : `+${yourRec.moves - yourRec.optimal} over optimal`}) in <strong>${formatElapsed(yourRec.elapsedSec)}</strong>.`
                : `Optimal for Daily #${yesterdayNumber} (${TIER_CONFIG[yesterdayTier].label}) was <strong>${optTotal} moves</strong>. Step through to learn the bank-shot line!`
            }
          </div>
        </div>
      </div>
    `;
  }

  function doSlide(puckIdx: number, dirIdx: DirIndex) {
    const out = ctrl.slide(puckIdx, dirIdx);
    if (!out.moved) return;
    bumpingPuck = out.puck;
    puzzleAudio.play('slide');
    puzzleAudio.play('bump');
    if (out.solvedNow) {
      victoryOverlayOpen = true;
      puzzleAudio.play(out.isPerfect ? 'perfect' : 'win');
      showAchievementToasts(out.newlyEarned);

      if (ctrl.mode === 'daily' && ctrl.signedInUser?.uid) {
        const solvedTier = ctrl.tier;
        submitStatus = 'Posting verified score...';
        render();
        submitDailyPuzzleScore({
          gameId: 'yarp',
          dateKey,
          tier: solvedTier,
          movesLog: ctrl.moveLog.map((m) => ({ puck: m.puck, dir: m.dir })),
          elapsedSec: ctrl.lockedCompletion?.elapsedSec ?? ctrl.elapsedSec,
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
    render();
    window.setTimeout(() => {
      bumpingPuck = null;
    }, 180);
  }

  function render() {
    const dayComp = ctrl.getDayCompletions();
    const stats = ctrl.getStats();
    const { destMap, trailSet } = ctrl.getDestinations();
    const optLen = ctrl.board.optimalMoves.length;
    const shownMoves = ctrl.lockedCompletion ? ctrl.lockedCompletion.moves : ctrl.moveLog.length;
    const shownSec = ctrl.lockedCompletion
      ? ctrl.lockedCompletion.elapsedSec
      : ctrl.solved
        ? ctrl.freeSolvedSec
        : ctrl.elapsedSec;
    const shownScore = ctrl.lockedCompletion
      ? ctrl.lockedCompletion.score
      : (ctrl.freeSolvedScore ?? 0);
    const gated = ctrl.isDailyGated();
    const pendingStart = ctrl.dailyPendingStart && !gated;
    const boardBlocked = ctrl.isBoardBlocked();

    const isPerfectWin = ctrl.solved && shownMoves === optLen;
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
      <div class="yarp-head">
        <div class="yarp-head-title">
          <div class="ttl-switcher-wrap">
            <button type="button" class="ttl-switcher-trigger" id="btnGameSwitcher" aria-haspopup="menu" aria-expanded="${switcherOpen ? 'true' : 'false'}" title="Switch Three Ten Labs game">
              <img class="yarp-head-icon" src="/img/yarp/icon.svg" alt="Y.A.R.P. icon" width="46" height="46" />
              <div>
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>02 / Daily Puzzle</span>
                <div class="ttl-switcher-title-row"><h1>Y.A.R.P.</h1>${CHEVRON_DOWN_SVG}</div>
              </div>
            </button>
            ${renderGameSwitcherMenu('yarp', switcherOpen)}
          </div>
          <p class="yarp-subtitle">Get the red ★ puck onto the red ★ goal. Pucks slide until they hit a wall or another puck—use the other three as bumpers.</p>
        </div>
        <div class="yarp-head-tools">
          <button class="y-btn" id="btnOpenTutorial">? How to Play</button>
          ${
            ctrl.mode === 'free'
              ? `<button class="y-btn" id="btnNewFree">New Board</button>`
              : ''
          }
          <button class="y-btn" id="btnMute" aria-label="${puzzleAudio.isMuted() ? 'Unmute sound' : 'Mute sound'}" title="${puzzleAudio.isMuted() ? 'Sound off' : 'Sound on'}">${renderSoundIconSvg(puzzleAudio.isMuted())}</button>
        </div>
      </div>

      <div class="ttl-mobile-switcher" aria-label="Mode and difficulty">
        <div class="ttl-ms-top">
          <div class="ttl-ms-modes" role="tablist">
            <button type="button" class="ttl-ms-mode ${ctrl.mode === 'daily' ? 'active' : ''}" data-mode="daily">${ctrl.signedInUser ? '' : '🔒 '}Daily #${puzzleNumber}</button>
            <button type="button" class="ttl-ms-mode ${ctrl.mode === 'free' ? 'active' : ''}" data-mode="free">Free Play</button>
          </div>
          <span class="ttl-ms-meta">${ctrl.mode === 'daily' ? `Sweep ${sweepCount}/3` : `Seed ${ctrl.board.seed}`}</span>
        </div>
        <div class="ttl-ms-tiers">
          ${(['easy', 'medium', 'hard'] as DifficultyTier[])
            .map((t) => {
              const comp = ctrl.mode === 'daily' && showPersonalDaily ? dayComp[t] : null;
              return `
                <button type="button" class="ttl-ms-tier ${ctrl.tier === t ? 'active' : ''} ${comp ? 'done' : ''}" data-tier="${t}">
                  <span>${TIER_CONFIG[t].label}</span>
                  ${comp ? `<span>✓</span>` : ''}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>

      <div class="yarp-shell">
        <section class="yarp-stage" aria-label="Y.A.R.P. puzzle board">
          <div class="yarp-goal-strip">
            <span>Goal: land</span>
            <span class="yarp-mini-chip c-red" aria-hidden="true">★</span>
            <span>on</span>
            <span class="yarp-mini-chip c-goal" aria-hidden="true">★</span>
            <span>· Use</span>
            <span class="yarp-mini-chip c-blue" aria-hidden="true">●</span>
            <span class="yarp-mini-chip c-green" aria-hidden="true">■</span>
            <span class="yarp-mini-chip c-amber" aria-hidden="true">▲</span>
            <span>as bumpers</span>
          </div>

          <div class="yarp-stage-bar">
            <div class="yarp-metrics">
              <div class="yarp-metric">
                <span class="yarp-metric-label">Moves</span>
                <span class="yarp-metric-val">${shownMoves}</span>
              </div>
              <div class="yarp-metric">
                <span class="yarp-metric-label">Optimal</span>
                <span class="yarp-metric-val accent">${optLen}</span>
              </div>
              <div class="yarp-metric">
                <span class="yarp-metric-label">Time</span>
                <span class="yarp-metric-val ${timerFlashing ? 'timer-flash' : ''}" id="yarpClock">${formatElapsed(shownSec)}</span>
              </div>
            </div>
            <div class="yarp-stage-actions">
              <button class="y-stage-btn" id="btnUndo" ${ctrl.solved || boardBlocked || ctrl.undoStack.length === 0 ? 'disabled' : ''}>↶ Undo</button>
              <button class="y-stage-btn" id="btnReset" ${boardBlocked || (ctrl.solved && ctrl.mode === 'daily') || (ctrl.moveLog.length === 0 && !ctrl.solved) ? 'disabled' : ''}>↺ Reset</button>
            </div>
          </div>

          <div class="yarp-board-frame ${pendingStart || (gated && authReady) ? 'is-masked' : ''}" id="yarpBoard">
            ${Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, idx) => {
              const r = Math.floor(idx / BOARD_SIZE);
              const c = idx % BOARD_SIZE;
              const w = ctrl.board.walls[idx];
              const cls = [
                'yarp-cell',
                (r + c) % 2 === 1 ? 'alt' : '',
                w & 1 ? 'wt' : '',
                w & 2 ? 'wr' : '',
                w & 4 ? 'wb' : '',
                w & 8 ? 'wl' : '',
                idx === ctrl.board.goal ? 'goal' : '',
                destMap.has(idx) ? 'dest' : '',
                trailSet.has(idx) ? 'trail' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return `<div class="${cls}" ${destMap.has(idx) ? `data-dest="${destMap.get(idx)}"` : ''}>${
                idx === ctrl.board.goal ? `<div class="yarp-goal-beacon">${PUCK_SHAPE_SVGS[0]}</div>` : ''
              }</div>`;
            }).join('')}

            <div class="yarp-pucks">
              ${ctrl.positions
                .map((pos, pi) => {
                  const r = Math.floor(pos / BOARD_SIZE);
                  const c = pos % BOARD_SIZE;
                  const meta = PUCK_META[pi];
                  return `
                    <div
                      class="yarp-puck puck-${pi} ${ctrl.selectedPuck === pi ? 'selected' : ''} ${bumpingPuck === pi ? 'bumping' : ''}"
                      data-puck="${pi}"
                      style="left:${c * 12.5}%;top:${r * 12.5}%;"
                      role="button"
                      aria-label="Select ${meta.name} puck"
                    >
                      <div class="yarp-puck-disc">${PUCK_SHAPE_SVGS[pi]}</div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>

          <div class="yarp-board-foot">
            <div class="yarp-puck-bar">
              ${PUCK_META.map(
                (m, idx) => `
                  <button
                    class="yarp-pick-btn ${ctrl.selectedPuck === m.id ? 'sel' : ''}"
                    data-pick="${m.id}"
                    title="${m.name} puck (Key ${m.key})"
                  >${PUCK_SHAPE_SVGS[idx]}</button>
                `
              ).join('')}
            </div>
            <span class="yarp-hint-text yarp-hint-desktop">Swipe any puck · Click target dot · Keys 1–4 + Arrows</span>
            <span class="yarp-hint-text yarp-hint-touch">Swipe any puck · Tap a dot</span>
          </div>

          ${
            gated && authReady
              ? `
            <div class="yarp-gate-overlay">
              <div class="yarp-gate-box">
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>Daily #${puzzleNumber}</span>
                <h2>Sign in for the Daily</h2>
                <p>
                  Same three boards for everyone, one official solve per tier, ranked on the global board.
                  Sign in with your Y.A.S.S. account to carry your handle onto Y.A.R.P.
                </p>
                ${
                  authError
                    ? `<p style="color:#c83e2b;font-size:0.8rem;margin:-6px 0 12px;">${authError}</p>`
                    : ''
                }
                <div class="yarp-auth-stack">
                  <button class="yarp-auth-btn yarp-auth-apple" id="btnSignInApple" ${authBusy || !authReady ? 'disabled' : ''}>${authBusy ? 'Signing in...' : 'Sign in with Apple'}</button>
                  <button class="yarp-auth-btn yarp-auth-google" id="btnSignInGoogle" ${authBusy || !authReady ? 'disabled' : ''}>${authBusy ? 'Signing in...' : 'Sign in with Google'}</button>
                  <button class="y-btn" id="btnGoFreeFromGate">Play Free Play without signing in</button>
                </div>
                <div class="yarp-gate-foot">Free Play never requires an account. We never sell your data.</div>
              </div>
            </div>
          `
              : pendingStart && authReady
                ? `
            <div class="yarp-start-overlay">
              <div class="yarp-start-box">
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>Daily #${puzzleNumber} · ${TIER_CONFIG[ctrl.tier].label}</span>
                <h2>Ready to start?</h2>
                <p>
                  Optimal solution is <strong>${optLen} moves</strong>.
                  The clock stays at <strong>0:00</strong> until you reveal the board.
                </p>
                <button class="y-btn y-btn-primary yarp-start-cta" id="btnStartDaily">▶ Start ${TIER_CONFIG[ctrl.tier].label} Daily</button>
                <div class="yarp-gate-foot">One official solve locks in for today's leaderboard · Press Enter or click to begin</div>
              </div>
            </div>
          `
                : ctrl.solved && victoryOverlayOpen
                  ? `
            <div class="yarp-victory-overlay">
              <div class="yarp-victory-box ${isPerfectWin ? 'perfect' : ''}">
                <span class="tag" style="color:${isPerfectWin ? '#f6c963' : '#7dd3fc'};">
                  ${isPerfectWin ? '★ Optimal Solution!' : `Solved (+${shownMoves - optLen} over optimal)`}
                </span>
                <div class="yarp-score-big">${shownScore.toLocaleString()} pts</div>
                <div class="yarp-victory-meta">
                  <span>Moves ${shownMoves}/${optLen}</span>
                  <span>Time ${formatElapsed(shownSec)}</span>
                  <span>${ctrl.resets === 0 ? 'Clean' : `${ctrl.resets} reset${ctrl.resets === 1 ? '' : 's'}`}</span>
                </div>
                ${
                  submitStatus && ctrl.mode === 'daily'
                    ? `<div class="yarp-victory-status">${escapeHtml(submitStatus)}</div>`
                    : ''
                }
                <div class="yarp-victory-actions">
                  ${
                    nextDailyTier
                      ? `<button class="y-btn y-btn-cyan" id="btnVictoryNextDaily">Play ${TIER_CONFIG[nextDailyTier].label} →</button>`
                      : ctrl.mode === 'free'
                        ? `<button class="y-btn y-btn-cyan" id="btnVictoryNextFree">New Board →</button>`
                        : ''
                  }
                  <button class="y-dark-btn" id="btnVictoryCopy">Copy Result</button>
                  ${
                    ctrl.mode === 'free' && !isPerfectWin
                      ? `<button class="y-dark-btn" id="btnVictoryRetry">↺ Retry Same Board</button>`
                      : ''
                  }
                  <button class="y-dark-btn" id="btnDismissVictory">View Board</button>
                </div>
              </div>
            </div>
          `
                  : ''
          }
        </section>

        <aside class="yarp-side">
          <div class="yarp-card ttl-desktop-only-switcher">
            <div class="yarp-mode-tabs" role="tablist">
              <button class="yarp-mode-tab ${ctrl.mode === 'daily' ? 'active' : ''}" data-mode="daily" role="tab">
                ${ctrl.signedInUser ? '' : '🔒 '}Daily #${puzzleNumber}
              </button>
              <button class="yarp-mode-tab ${ctrl.mode === 'free' ? 'active' : ''}" data-mode="free" role="tab">Free Play</button>
            </div>

            <div class="yarp-tier-grid">
              ${(['easy', 'medium', 'hard'] as DifficultyTier[])
                .map((t) => {
                  const showPersonal = Boolean(ctrl.signedInUser || (!authReady && ctrl.mode === 'daily'));
                  const comp = ctrl.mode === 'daily' && showPersonal ? dayComp[t] : null;
                  const label = TIER_CONFIG[t].label;
                  const sub = comp
                    ? `✓ ${comp.moves}/${comp.optimal}`
                    : `${TIER_CONFIG[t].minOptimal}–${TIER_CONFIG[t].maxOptimal} moves`;
                  return `
                    <button class="yarp-tier-btn ${ctrl.tier === t ? 'active' : ''} ${comp ? 'done' : ''}" data-tier="${t}">
                      <span class="yarp-tier-name">${label}</span>
                      <span class="yarp-tier-sub">${sub}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>

            <div class="yarp-daily-foot">
              ${
                ctrl.mode === 'daily'
                  ? `<span>Sweep: <strong>${ctrl.signedInUser || !authReady ? Object.values(dayComp).filter(Boolean).length : 0}/3</strong></span>
                     <span class="mono">Next in <strong id="yarpCountdown">${formatCountdown(getMsUntilNextEasternMidnight())}</strong></span>`
                  : `<span class="mono">Seed: <strong>${ctrl.board.seed}</strong></span>
                     <span>No sign-in required</span>`
              }
            </div>

            ${
              ctrl.mode === 'daily'
                ? `<div class="yarp-yesterday-link">
                     <span style="font-size:0.78rem;color:var(--muted);">Curious how yesterday's solved?</span>
                     <button class="y-btn" id="btnOpenYesterday" style="padding:5px 10px;font-size:0.78rem;">Yesterday's Optimal</button>
                   </div>`
                : ''
            }
          </div>

          ${
            ctrl.solved
              ? `
            <div class="yarp-card yarp-result-card ${isPerfectWin ? 'perfect' : ''}">
              <span class="tag" style="color:${isPerfectWin ? '#f6c963' : '#7dd3fc'};">
                ${isPerfectWin ? '★ Optimal Solution!' : `Solved (+${shownMoves - optLen} over optimal)`}
              </span>
              <div class="yarp-score-big">${shownScore.toLocaleString()} pts</div>
              <div class="yarp-result-meta">
                <span>Moves: ${shownMoves}/${optLen}</span>
                <span>Time: ${formatElapsed(shownSec)}</span>
                <span>${ctrl.resets === 0 ? 'Clean (0 resets)' : `${ctrl.resets} reset${ctrl.resets === 1 ? '' : 's'}`}</span>
              </div>
              ${
                submitStatus && ctrl.mode === 'daily'
                  ? `<div style="font-size:0.76rem;color:#93c5fd;margin:-4px 0 10px;">${submitStatus}</div>`
                  : ''
              }
              <div class="yarp-result-actions">
                <button class="y-btn y-btn-cyan" id="btnCopyShare">Copy Result</button>
                ${
                  nextDailyTier
                    ? `<button class="y-dark-btn" id="btnNextDaily">Play ${TIER_CONFIG[nextDailyTier].label} →</button>`
                    : ctrl.mode === 'free'
                      ? `${!isPerfectWin ? `<button class="y-dark-btn" id="btnRetryFree">↺ Retry Same Board</button>` : ''}
                         <button class="y-dark-btn" id="btnNextFree">New Board →</button>`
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
          <div class="yarp-card">
            <div class="yarp-card-head">
              <h3>Daily #${puzzleNumber} · ${TIER_CONFIG[ctrl.tier].label}</h3>
              <span class="tag">${lbLive ? `Global · ${resolveFirebaseEnv()}` : 'Offline'}</span>
            </div>
            <div class="yarp-lb-list">
              ${
                lbLoading
                  ? `<p style="margin:4px 0;font-size:0.84rem;color:var(--muted);">Loading standings...</p>`
                  : !lbLive
                    ? `<p style="margin:4px 0;font-size:0.82rem;color:var(--muted);">Leaderboard activates once <code>puzzleLeaderboards</code> rules &amp; <code>functions:puzzles</code> are deployed.</p>`
                    : liveEntries.length === 0
                      ? `<p style="margin:4px 0;font-size:0.84rem;color:var(--muted);">No finishes on today's ${TIER_CONFIG[ctrl.tier].label} board yet—be the first!</p>`
                      : liveEntries
                          .map(
                            (e) => `
                          <div class="yarp-lb-row ${e.isCurrentUser ? 'me' : ''}">
                            <div class="yarp-lb-rank ${e.rank <= 3 ? `r${e.rank}` : ''}">${e.rank}</div>
                            <div class="yarp-lb-player">
                              ${
                                e.avatar
                                  ? `<img class="yarp-lb-avatar" src="${e.avatar}" alt="" width="24" height="24" referrerpolicy="no-referrer" />`
                                  : ''
                              }
                              <div>
                                <div class="yarp-lb-name-line">
                                  <span>${escapeHtml(e.displayName)}</span>
                                  ${e.isCreator ? '<span class="yarp-creator-pill">Creator</span>' : ''}
                                </div>
                                <div class="yarp-lb-detail">${e.detail}</div>
                              </div>
                            </div>
                            <div class="yarp-lb-score">${e.score.toLocaleString()}</div>
                          </div>
                        `
                          )
                          .join('')
              }
            </div>
          </div>`
              : `
          <div class="yarp-card ttl-free-hook">
            <div class="yarp-card-head" style="margin-bottom:2px;">
              <h3>Free Play (Unranked)</h3>
              <span class="tag">Seed ${ctrl.board.seed}</span>
            </div>
            <p>Practice unlimited boards at your own pace. Ready to post a verified score on today's global board? <strong>Daily #${puzzleNumber}</strong> has 3 fresh tiers (${sweepCount}/3 done).</p>
            <div class="ttl-free-hook-actions">
              <button class="y-btn y-btn-primary" data-mode="daily">Play Daily #${puzzleNumber} →</button>
              <button class="y-btn" id="btnShareLink">Copy Challenge Link</button>
            </div>
          </div>`
          }

          <div class="yarp-card">
            <div class="yarp-card-head">
              <h3>Your Daily Stats</h3>
              <button class="y-btn" id="btnOpenCabinet" style="padding:4px 9px;font-size:0.74rem;">
                Badges ${ACHIEVEMENTS.filter((a) => Boolean(ctrl.getStudioState().earnedIds[a.id])).length}/${ACHIEVEMENTS.length}
              </button>
            </div>
            <div class="yarp-stats-grid">
              <div class="yarp-stat-cell"><div class="yarp-stat-num">${stats.currentStreak}</div><div class="yarp-stat-lbl">Streak</div></div>
              <div class="yarp-stat-cell"><div class="yarp-stat-num">${stats.totalSolved}</div><div class="yarp-stat-lbl">Solved</div></div>
              <div class="yarp-stat-cell"><div class="yarp-stat-num">${stats.perfectSolves}</div><div class="yarp-stat-lbl">Optimal</div></div>
              <div class="yarp-stat-cell"><div class="yarp-stat-num">${stats.tripleSweeps}</div><div class="yarp-stat-lbl">Sweeps</div></div>
            </div>
            <div class="yarp-token-strip" id="tokenStrip" title="Click to view all achievements">
              ${ACHIEVEMENTS.slice(0, 6)
                .map((def) => {
                  const earned = Boolean(ctrl.getStudioState().earnedIds[def.id]);
                  return `<span class="yarp-mini-token" title="${def.name}: ${earned ? def.flavor : def.criteria}">${renderAchievementTokenSvg(def, earned, 38)}</span>`;
                })
                .join('')}
            </div>
          </div>

          <div class="yarp-card">
            <details class="yarp-rules">
              <summary>How to play Y.A.R.P. <span>+</span></summary>
              <p>
                Your goal is to stop the <strong>red ★ puck</strong> directly on the <strong>red ★ goal</strong>.
                Whenever you slide a puck, it glides all the way until it hits a wall or another puck—so move the
                <strong>blue ●, green ■, and amber ▲</strong> pucks into place first to act as temporary bumpers.
                Daily puzzles reset at midnight ET and require a free Three Ten Labs account; Free Play is open anytime.
              </p>
            </details>
          </div>
        </aside>
      </div>
      ${renderYesterdayModal()}
      ${renderAchievementsModal()}
      ${renderProfileModal()}
      ${renderTutorialModal({ gameId: 'yarp', open: tutorialOpen, step: tutorialStep })}
      ${renderAchievementToast()}
    `;

    bindEvents();
  }

  function bindEvents() {
    root.querySelectorAll<HTMLElement>('[data-puck]').forEach((el) => {
      const pi = Number(el.dataset.puck);
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (ctrl.solved || ctrl.isBoardBlocked()) return;
        swipePuck = pi;
        swipeStartX = e.clientX;
        swipeStartY = e.clientY;
        if (ctrl.selectPuck(pi)) {
          puzzleAudio.play('select');
          render();
        }
      });
    });

    root.querySelectorAll<HTMLElement>('[data-pick]').forEach((el) => {
      el.addEventListener('click', () => {
        if (ctrl.selectPuck(Number(el.dataset.pick))) {
          puzzleAudio.play('select');
          render();
        }
      });
    });

    root.querySelectorAll<HTMLElement>('[data-dest]').forEach((el) => {
      el.addEventListener('click', () => {
        doSlide(ctrl.selectedPuck, Number(el.dataset.dest) as DirIndex);
      });
    });

    root.querySelector('#btnUndo')?.addEventListener('click', () => {
      if (ctrl.undo()) {
        puzzleAudio.play('undo');
        render();
      }
    });

    root.querySelector('#btnReset')?.addEventListener('click', () => {
      if (ctrl.resetSameBoard()) {
        puzzleAudio.play('undo');
        render();
      }
    });

    root.querySelector('#btnGameSwitcher')?.addEventListener('click', (e) => {
      e.stopPropagation();
      switcherOpen = !switcherOpen;
      render();
    });

    root.querySelector('#btnMute')?.addEventListener('click', () => {
      puzzleAudio.toggleMute();
      render();
    });

    root.querySelector('#btnStartDaily')?.addEventListener('click', () => {
      triggerStartDaily();
    });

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
    root.querySelector('#btnOpenProfile')?.addEventListener('click', () => {
      openProfileModal();
    });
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
      const preview = root.querySelector('.yarp-profile-preview-name');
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

    root.querySelector('#btnSignOut')?.addEventListener('click', async () => {
      await signOutWeb();
    });
    root.querySelector('#btnGoFreeFromGate')?.addEventListener('click', () => {
      ctrl.setMode('free');
      render();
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

    root.querySelectorAll<HTMLElement>('[data-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        const next = el.dataset.mode as 'daily' | 'free';
        if (next === 'daily') {
          if (ctrl.setMode('daily')) {
            submitStatus = null;
            victoryOverlayOpen = false;
            window.history.replaceState({}, '', '/yarp/');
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

    root.querySelector('#btnShareLink')?.addEventListener('click', (e) => {
      const url = `${window.location.origin}/yarp/?seed=${encodeURIComponent(ctrl.board.seed)}&tier=${ctrl.tier}`;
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
      const text = buildYarpShareCard({
        isDaily: ctrl.mode === 'daily',
        puzzleNumber,
        dateKey,
        board: ctrl.board,
        moves: shownMoves,
        elapsedSec: shownSec,
        score: shownScore,
        dayCompletions: dayComp,
      });
      navigator.clipboard?.writeText(text);
      (e.currentTarget as HTMLElement).textContent = '✓ Copied!';
    };
    root.querySelector('#btnCopyShare')?.addEventListener('click', handleCopyShare);
    root.querySelector('#btnVictoryCopy')?.addEventListener('click', handleCopyShare);

    const handleNextDaily = () => {
      victoryOverlayOpen = false;
      submitStatus = null;
      ctrl.openDailyTier();
      render();
      refreshLeaderboard(true);
    };
    root.querySelector('#btnNextDaily')?.addEventListener('click', handleNextDaily);
    root.querySelector('#btnVictoryNextDaily')?.addEventListener('click', handleNextDaily);

    const handleRetryFree = () => {
      if (ctrl.resetSameBoard()) {
        victoryOverlayOpen = false;
        puzzleAudio.play('undo');
        render();
      }
    };
    root.querySelector('#btnRetryFree')?.addEventListener('click', handleRetryFree);
    root.querySelector('#btnVictoryRetry')?.addEventListener('click', handleRetryFree);

    root.querySelector('#btnDismissVictory')?.addEventListener('click', () => {
      victoryOverlayOpen = false;
      render();
    });

    root.querySelector('#btnOpenYesterday')?.addEventListener('click', () => {
      yesterdayOpen = true;
      loadYesterdayBoard(ctrl.tier);
      render();
    });
    root.querySelector('#btnCloseYesterday')?.addEventListener('click', () => {
      stopYesterdayPlayback();
      yesterdayOpen = false;
      render();
    });
    root.querySelector('#yesterdayBackdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'yesterdayBackdrop') {
        stopYesterdayPlayback();
        yesterdayOpen = false;
        render();
      }
    });
    root.querySelectorAll<HTMLElement>('[data-ytier]').forEach((el) => {
      el.addEventListener('click', () => {
        loadYesterdayBoard(el.dataset.ytier as DifficultyTier);
        render();
      });
    });
    root.querySelector('#btnYPrev')?.addEventListener('click', () => {
      stopYesterdayPlayback();
      if (yesterdayStep > 0) {
        yesterdayStep -= 1;
        puzzleAudio.play('undo');
        render();
      }
    });
    root.querySelector('#btnYNext')?.addEventListener('click', () => {
      stopYesterdayPlayback();
      if (yesterdayBoard && yesterdayStep < yesterdayBoard.optimalMoves.length) {
        yesterdayStep += 1;
        puzzleAudio.play('bump');
        render();
      }
    });
    root.querySelector('#btnYPlay')?.addEventListener('click', toggleYesterdayPlay);

    root.querySelector('#btnOpenCabinet')?.addEventListener('click', () => {
      cabinetOpen = true;
      render();
    });
    root.querySelector('#tokenStrip')?.addEventListener('click', () => {
      cabinetOpen = true;
      render();
    });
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
  }

  window.addEventListener('click', (e) => {
    if (switcherOpen && !(e.target as HTMLElement)?.closest('.ttl-switcher-wrap')) {
      switcherOpen = false;
      render();
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (swipePuck === null) return;
    const dx = e.clientX - swipeStartX;
    const dy = e.clientY - swipeStartY;
    const pi = swipePuck;
    swipePuck = null;

    if (Math.hypot(dx, dy) < 20) return;
    const dir: DirIndex = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
    doSlide(pi, dir);
  });

  window.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement)?.tagName === 'INPUT') {
      if (e.key === 'Escape' && profileOpen) {
        profileOpen = false;
        render();
      }
      return;
    }
    if (switcherOpen) {
      if (e.key === 'Escape') {
        switcherOpen = false;
        render();
      }
      return;
    }
    if (tutorialOpen) {
      if (e.key === 'Escape') {
        tutorialOpen = false;
        render();
      }
      return;
    }
    if (profileOpen) {
      if (e.key === 'Escape') {
        profileOpen = false;
        render();
      }
      return;
    }
    if (cabinetOpen) {
      if (e.key === 'Escape') {
        cabinetOpen = false;
        render();
      }
      return;
    }
    if (yesterdayOpen) {
      if (e.key === 'Escape') {
        stopYesterdayPlayback();
        yesterdayOpen = false;
        render();
      }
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
    if (['1', '2', '3', '4'].includes(e.key)) {
      if (ctrl.selectPuck(Number(e.key) - 1)) {
        puzzleAudio.play('select');
        render();
      }
      return;
    }
    const k = e.key.toLowerCase();
    if (e.key === 'ArrowUp' || k === 'w') {
      e.preventDefault();
      doSlide(ctrl.selectedPuck, 0);
    } else if (e.key === 'ArrowRight' || k === 'd') {
      e.preventDefault();
      doSlide(ctrl.selectedPuck, 1);
    } else if (e.key === 'ArrowDown' || k === 's') {
      e.preventDefault();
      doSlide(ctrl.selectedPuck, 2);
    } else if (e.key === 'ArrowLeft' || k === 'a') {
      e.preventDefault();
      doSlide(ctrl.selectedPuck, 3);
    } else if (k === 'z') {
      if (ctrl.undo()) {
        puzzleAudio.play('undo');
        render();
      }
    } else if (k === 'r') {
      if (ctrl.resetSameBoard()) {
        puzzleAudio.play('undo');
        render();
      }
    }
  });

  window.setInterval(() => {
    const sec = ctrl.tickElapsed();
    const clock = document.getElementById('yarpClock');
    if (clock && !ctrl.solved && !ctrl.isBoardBlocked()) {
      clock.textContent = formatElapsed(sec);
    }
    const cd = document.getElementById('yarpCountdown');
    if (cd) cd.textContent = formatCountdown(getMsUntilNextEasternMidnight());
  }, 500);

  watchDailyRollover({
    mountedDateKey: dateKey,
    isMidAttempt: () => !ctrl.solved && !ctrl.isBoardBlocked() && ctrl.movesLog.length > 0,
  });

  render();
}
