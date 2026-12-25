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
import type { DifficultyTier } from '../platform/dailyStore.ts';
import {
  fetchCloudDailyCompletions,
  fetchLiveDailyLeaderboard,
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
  GRAVATAR_STYLES,
  type GravatarStyle,
} from '../platform/profile.ts';
import { renderTutorialModal } from '../platform/tutorial.ts';
import { YappController } from './controller.ts';
import { buildYappShareCard } from './engine.ts';
import { YAPP_TIER_CONFIG, type YappBoard } from './types.ts';

const HINT_BULB_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>`;

function cellCenter(cell: number, size: number): { x: number; y: number } {
  const r = Math.floor(cell / size);
  const c = cell % size;
  return { x: c * 100 + 50, y: r * 100 + 50 };
}

function buildRibbonPathD(path: readonly number[], size: number): string {
  if (path.length === 0) return '';
  return path
    .map((cell, i) => {
      const { x, y } = cellCenter(cell, size);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');
}

function renderYappSvg(params: {
  board: YappBoard;
  path: readonly number[];
  solved: boolean;
  nextExpectedWp: number;
  hintCell: number | null;
  blockedCell: number | null;
  interactive: boolean;
  gradId: string;
}): string {
  const { board, path, solved, nextExpectedWp, hintCell, blockedCell, interactive, gradId } = params;
  const size = board.size;
  const dim = size * 100;
  const pad = 7;
  const cellSize = 100 - pad * 2;
  const rx = size >= 7 ? 14 : 16;

  const visitedSet = new Set(path);
  const head = path[path.length - 1] ?? -1;
  const wpByCell = new Map<number, number>();
  for (const wp of board.waypoints) wpByCell.set(wp.cell, wp.num);
  const finalWpNum = board.waypoints.length;

  const ribbonWidth = size >= 7 ? 38 : size === 6 ? 42 : 46;
  const glowWidth = ribbonWidth + 14;
  const sheenWidth = Math.max(8, Math.round(ribbonWidth * 0.24));
  const nodeR = size >= 7 ? 26 : 28;
  const fontSize = size >= 7 ? 26 : 28;
  const wallStroke = size >= 7 ? 12 : 13;

  // 1. Cells
  const cellsSvg: string[] = [];
  for (let i = 0; i < board.totalCells; i++) {
    const r = Math.floor(i / size);
    const c = i % size;
    const cls = [
      'yapp-cell-rect',
      visitedSet.has(i) ? 'visited' : '',
      i === head && !solved ? 'head' : '',
      hintCell === i ? 'hint-target' : '',
      blockedCell === i ? 'blocked-flash' : '',
    ]
      .filter(Boolean)
      .join(' ');
    cellsSvg.push(
      `<rect class="${cls}" x="${c * 100 + pad}" y="${r * 100 + pad}" width="${cellSize}" height="${cellSize}" rx="${rx}" ${interactive ? `data-cell="${i}"` : ''} />`
    );
  }

  // 2. Continuous ribbon path
  const d = buildRibbonPathD(path, size);
  const ribbonSvg =
    path.length >= 2
      ? `
        <path class="yapp-ribbon-glow" d="${d}" stroke-width="${glowWidth}" />
        <path class="yapp-ribbon-core ${solved ? 'is-solved' : ''}" d="${d}" stroke="url(#${gradId})" stroke-width="${ribbonWidth}" />
        <path class="yapp-ribbon-sheen" d="${d}" stroke-width="${sheenWidth}" />
      `
      : '';

  // 3. Active head halo
  let headHaloSvg = '';
  if (!solved && head >= 0) {
    const hc = cellCenter(head, size);
    headHaloSvg = `<circle class="yapp-head-halo" cx="${hc.x}" cy="${hc.y}" r="${nodeR + 9}" />`;
  }

  // 4. Architectural barrier walls between adjacent cells [a, b] (a < b)
  const wallsSvg = board.walls
    .map(([a, b]) => {
      const ra = Math.floor(a / size);
      const ca = a % size;
      if (b - a === 1) {
        // Vertical wall between (ra, ca) and (ra, ca+1)
        const x = (ca + 1) * 100;
        const y1 = ra * 100 + 8;
        const y2 = (ra + 1) * 100 - 8;
        return `
          <line class="yapp-wall-shadow" x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke-width="${wallStroke + 6}" />
          <line class="yapp-wall-bar" x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke-width="${wallStroke}" />
        `;
      }
      // Horizontal wall between (ra, ca) and (ra+1, ca)
      const y = (ra + 1) * 100;
      const x1 = ca * 100 + 8;
      const x2 = (ca + 1) * 100 - 8;
      return `
        <line class="yapp-wall-shadow" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke-width="${wallStroke + 6}" />
        <line class="yapp-wall-bar" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke-width="${wallStroke}" />
      `;
    })
    .join('');

  // 5. Waypoint nodes (1 .. K)
  const nodesSvg = board.waypoints
    .map((wp) => {
      const { x, y } = cellCenter(wp.cell, size);
      const isVisited = visitedSet.has(wp.cell);
      const isNext = !solved && wp.num === nextExpectedWp;
      const isFinal = wp.num === finalWpNum;
      const circleCls = [
        'yapp-wp-circle',
        solved ? 'solved-node' : isVisited ? 'visited' : isNext ? 'next-target' : '',
        isFinal && !solved ? 'final-goal' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const textCls = `yapp-wp-text ${solved ? 'solved-node' : ''}`;
      return `
        <g>
          <circle class="${circleCls}" cx="${x}" cy="${y}" r="${nodeR}" />
          <text class="${textCls}" x="${x}" y="${y}" font-size="${fontSize}">${wp.num}</text>
        </g>
      `;
    })
    .join('');

  // 6. Subtle interactive hit overlay for smooth cell lookup even over walls/nodes
  const hitSvg = interactive
    ? Array.from({ length: board.totalCells }, (_, i) => {
        const r = Math.floor(i / size);
        const c = i % size;
        return `<rect x="${c * 100}" y="${r * 100}" width="100" height="100" fill="transparent" data-hit-cell="${i}" />`;
      }).join('')
    : '';

  return `
    <svg class="yapp-svg" viewBox="0 0 ${dim} ${dim}" role="img" aria-label="Y.A.P.P. ${size} by ${size} continuous path puzzle">
      <defs>
        <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ea580c" />
          <stop offset="52%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#fde047" />
        </linearGradient>
      </defs>
      <g class="yapp-layer-cells">${cellsSvg.join('')}</g>
      <g class="yapp-layer-ribbon">${ribbonSvg}</g>
      <g class="yapp-layer-head">${headHaloSvg}</g>
      <g class="yapp-layer-walls">${wallsSvg}</g>
      <g class="yapp-layer-nodes">${nodesSvg}</g>
      ${hitSvg ? `<g class="yapp-layer-hits">${hitSvg}</g>` : ''}
    </svg>
  `;
}

export function mountYapp(root: HTMLElement): void {
  const urlParams = new URLSearchParams(window.location.search);
  const seedParam = urlParams.get('seed');
  const tierParam = urlParams.get('tier');
  const initialTier: DifficultyTier =
    tierParam === 'easy' || tierParam === 'medium' || tierParam === 'hard' ? tierParam : 'easy';
  const parsedSeed = seedParam ? Number(seedParam) : null;

  const dateKey = getEasternDateKey();
  const puzzleNumber = getPuzzleNumber(dateKey);

  const ctrl = new YappController({
    dateKey,
    initialTier,
    urlSeed: parsedSeed && Number.isFinite(parsedSeed) && parsedSeed > 0 ? parsedSeed : null,
  });

  // Live Auth & Leaderboard state
  let authReady = false;
  let authBusy = false;
  let authError: string | null = null;
  let activeProfile: ThreeTenProfile | null = null;
  let liveEntries: LeaderboardEntry[] = [];
  let lbLive = false;
  let lbLoading = true;
  let lbReqSeq = 0;
  let submitStatus: string | null = null;
  let victoryOverlayOpen = false;
  let copyFeedback = false;

  // Profile modal state
  let profileOpen = false;
  let profileDraftName = '';
  let profileDraftStyle: GravatarStyle = 'robohash';
  let profileStyleUrls: Partial<Record<GravatarStyle, string>> = {};
  let profileSaving = false;
  let profileError: string | null = null;

  // Modals & UI chrome state
  let cabinetOpen = false;
  let cabinetTab: 'yapp' | 'all' = 'yapp';
  let tutorialOpen = false;
  let tutorialStep = 0;
  let switcherOpen = false;
  let toastQueue: AchievementDef[] = [];
  let toastTimer: number | null = null;

  // Timer flash & Hint animation state
  let timerFlashing = false;
  let timerFlashHandle: number | null = null;
  let activeHintCell: number | null = null;
  let hintPlaying = false;
  let hintSeqId = 0;
  let hintNotice: string | null = null;
  let hintNoticeTimer: number | null = null;
  let blockedFlashCell: number | null = null;
  let blockedFlashTimer: number | null = null;

  // Yesterday's Solution replay state (Daily mode only)
  let yestOpen = false;
  let yestStep = 1;
  let yestTimer: number | null = null;

  // Pointer continuous trace state
  let isTracing = false;
  let tracePointerId = -1;

  function stopYesterdayReplay() {
    if (yestTimer !== null) {
      window.clearInterval(yestTimer);
      yestTimer = null;
    }
  }

  function clearHint(rerender = false) {
    const wasActive = activeHintCell !== null || hintPlaying;
    hintSeqId++;
    activeHintCell = null;
    hintPlaying = false;
    if (!wasActive) return;
    if (rerender) {
      render();
    } else {
      root.querySelectorAll('.hint-target').forEach((el) => el.classList.remove('hint-target'));
      root.querySelector('#btnHint')?.classList.remove('is-hinting');
    }
  }

  async function playAllHints() {
    if (ctrl.solved || ctrl.isBoardBlocked()) return;
    if (hintPlaying) {
      clearHint(true);
      return;
    }
    const legal = ctrl.getLegalNextCells();
    if (legal.length === 0) {
      puzzleAudio.play('undo');
      hintNotice = 'Dead end from here — drag back or tap an earlier square to re-route.';
      if (hintNoticeTimer !== null) window.clearTimeout(hintNoticeTimer);
      hintNoticeTimer = window.setTimeout(() => {
        hintNotice = null;
        hintNoticeTimer = null;
        render();
      }, 2800);
      render();
      return;
    }
    const mySeq = ++hintSeqId;
    hintPlaying = true;
    hintNotice = null;
    puzzleAudio.play('select');

    for (let i = 0; i < legal.length; i++) {
      if (mySeq !== hintSeqId) return;
      activeHintCell = legal[i];
      render();
      await new Promise((r) => window.setTimeout(r, 950));
      if (mySeq !== hintSeqId) return;
    }
    if (mySeq === hintSeqId) {
      activeHintCell = null;
      hintPlaying = false;
      render();
    }
  }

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

  function triggerStartDaily() {
    if (!ctrl.startDailyAttempt()) return;
    puzzleAudio.play('select');
    timerFlashing = true;
    if (timerFlashHandle !== null) window.clearTimeout(timerFlashHandle);
    timerFlashHandle = window.setTimeout(() => {
      timerFlashing = false;
      timerFlashHandle = null;
      document.getElementById('yappClock')?.classList.remove('timer-flash');
    }, 1150);
    render();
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
      gameId: 'yapp',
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
      const cloudDay = await fetchCloudDailyCompletions(profile.uid, 'yapp', dateKey);
      ctrl.hydrateCloudCompletions(cloudDay);
      if (!urlParams.get('seed') && ctrl.mode === 'free' && ctrl.path.length <= 1) {
        ctrl.setMode('daily');
      }
    } else {
      profileOpen = false;
    }
    await refreshLeaderboard();
  });

  function handleWinSideEffects(flawless: boolean, newlyEarned: AchievementDef[]) {
    isTracing = false;
    tracePointerId = -1;
    victoryOverlayOpen = true;
    puzzleAudio.play(flawless ? 'perfect' : 'win');
    showAchievementToasts(newlyEarned);

    if (ctrl.mode === 'daily' && ctrl.signedInUser?.uid) {
      const solvedTier = ctrl.tier;
      submitStatus = 'Posting verified score...';
      render();
      submitDailyPuzzleScore({
        gameId: 'yapp',
        dateKey,
        tier: solvedTier,
        movesLog: ctrl.path.slice(),
        elapsedSec: ctrl.lockedCompletion?.elapsedSec ?? ctrl.elapsedSec,
        undos: ctrl.backtracks,
        resets: ctrl.resets,
      }).then(async (res) => {
        submitStatus = res.ok
          ? res.alreadyLocked
            ? 'Official Daily already recorded.'
            : `Posted to Daily Board${res.rank ? ` · Rank #${res.rank}` : ''}`
          : `Saved locally (${res.error ?? 'offline'})`;
        await refreshLeaderboard(true);
      });
    }
  }

  function applyCellStep(
    cellIdx: number,
    options?: { allowTrim?: boolean; allowCornerBridge?: boolean }
  ) {
    clearHint(false);
    const res = ctrl.stepTo(cellIdx, options);
    if (!res.changed) {
      if (res.action === 'blocked_waypoint') {
        puzzleAudio.play('undo');
        blockedFlashCell = cellIdx;
        if (blockedFlashTimer !== null) window.clearTimeout(blockedFlashTimer);
        blockedFlashTimer = window.setTimeout(() => {
          blockedFlashCell = null;
          blockedFlashTimer = null;
          renderBoardFast();
        }, 380);
        renderBoardFast();
      }
      return;
    }

    if (res.wonNow) {
      handleWinSideEffects(Boolean(res.flawless), res.newlyEarned);
      render();
      return;
    }

    if (res.action === 'retract' || res.action === 'trim') {
      puzzleAudio.play('retract');
    } else if (res.hitWaypoint !== undefined) {
      puzzleAudio.playWaypoint(res.hitWaypoint);
    } else {
      puzzleAudio.play('step');
    }

    if (isTracing) {
      renderBoardFast();
    } else {
      render();
    }
  }

  /**
   * High-frequency in-place board + metric update while dragging so mobile touch
   * tracing stays locked at 60fps without rebuilding the sidebar DOM.
   */
  function renderBoardFast() {
    const wrap = root.querySelector<HTMLElement>('#yappBoardWrap');
    if (!wrap) {
      render();
      return;
    }
    const existingSvg = wrap.querySelector('.yapp-svg');
    if (existingSvg) {
      const nextSvgHtml = renderYappSvg({
        board: ctrl.board,
        path: ctrl.path,
        solved: ctrl.solved,
        nextExpectedWp: ctrl.getNextExpectedWaypoint(),
        hintCell: activeHintCell,
        blockedCell: blockedFlashCell,
        interactive: !ctrl.solved && !ctrl.isBoardBlocked(),
        gradId: 'yappRibbonGrad',
      });
      const tpl = document.createElement('template');
      tpl.innerHTML = nextSvgHtml.trim();
      const nextSvg = tpl.content.firstElementChild;
      if (nextSvg) existingSvg.replaceWith(nextSvg);
    }

    const cellsEl = root.querySelector('#yappCellsVal');
    if (cellsEl) cellsEl.textContent = `${ctrl.path.length}/${ctrl.board.totalCells}`;
    const trimsEl = root.querySelector('#yappTrimsVal');
    if (trimsEl) trimsEl.textContent = String(ctrl.backtracks);
    const progFill = root.querySelector<HTMLElement>('#yappProgressFill');
    if (progFill) {
      const pct = Math.round((ctrl.path.length / ctrl.board.totalCells) * 100);
      progFill.style.width = `${pct}%`;
    }
    const noticeWrap = root.querySelector<HTMLElement>('#yappNoticeSlot');
    if (noticeWrap) {
      const remaining = ctrl.board.totalCells - ctrl.path.length;
      const msg = ctrl.earlyFinishNotice
        ? `Fill all ${remaining} remaining ${remaining === 1 ? 'square' : 'squares'} before finishing on #${ctrl.board.waypoints.length} — drag back to re-route.`
        : hintNotice ?? '';
      noticeWrap.innerHTML = msg ? `<div class="yapp-notice-pill">${msg}</div>` : '';
    }
    const undoBtn = root.querySelector<HTMLButtonElement>('#btnUndo');
    if (undoBtn) undoBtn.disabled = ctrl.solved || ctrl.isBoardBlocked() || ctrl.path.length <= 1;
    const clearBtn = root.querySelector<HTMLButtonElement>('#btnClear');
    if (clearBtn) {
      clearBtn.disabled =
        ctrl.isBoardBlocked() ||
        (ctrl.solved && ctrl.mode === 'daily') ||
        (ctrl.path.length <= 1 && !ctrl.solved);
    }
  }

  function cellIndexFromClientPoint(clientX: number, clientY: number): number | null {
    const svg = root.querySelector<SVGSVGElement>('#yappBoardWrap .yapp-svg');
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;
    if (relX < 0 || relX >= 1 || relY < 0 || relY >= 1) return null;
    const c = Math.floor(relX * ctrl.board.size);
    const r = Math.floor(relY * ctrl.board.size);
    if (c < 0 || c >= ctrl.board.size || r < 0 || r >= ctrl.board.size) return null;
    return r * ctrl.board.size + c;
  }

  function renderAchievementsModal(): string {
    if (!cabinetOpen) return '';
    const studio = ctrl.getStudioState();
    const list = cabinetTab === 'yapp' ? getAchievementsForGame('yapp') : ACHIEVEMENTS;
    const earnedCount = list.filter((a) => Boolean(studio.earnedIds[a.id])).length;
    return `
      <div class="yapp-modal-backdrop" id="cabinetBackdrop" role="dialog" aria-modal="true" aria-label="Three Ten Labs Achievements">
        <div class="yapp-modal-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <span class="tag">Three Ten Trophy Cabinet</span>
              <h2 style="margin:4px 0 0;font-size:1.25rem;">${earnedCount}/${list.length} Earned · ${studio.currentStreak}-day Studio Streak</h2>
            </div>
            <button type="button" class="yp-pill" id="btnCloseCabinet" aria-label="Close achievements">✕</button>
          </div>
          <div class="yp-mode-tabs" style="margin-top:14px;">
            <button type="button" class="yp-mode-tab ${cabinetTab === 'yapp' ? 'active' : ''}" id="cabTabYapp">Y.A.P.P. & Studio</button>
            <button type="button" class="yp-mode-tab ${cabinetTab === 'all' ? 'active' : ''}" id="cabTabAll">All Three Ten (${ACHIEVEMENTS.length})</button>
          </div>
          <div class="yapp-cab-grid">
            ${list
              .map((def) => {
                const earned = Boolean(studio.earnedIds[def.id]);
                return `
                  <div class="yapp-cab-item ${earned ? 'earned' : ''}">
                    ${renderAchievementTokenSvg(def, earned, 54)}
                    <div class="yapp-cab-name">${escapeHtml(def.name)}</div>
                    <div class="yapp-cab-desc">${escapeHtml(earned ? def.flavor : def.criteria)}</div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderProfileModal(): string {
    if (!profileOpen || !activeProfile) return '';
    return `
      <div class="yapp-modal-backdrop" id="profileBackdrop" role="dialog" aria-modal="true" aria-label="Edit Three Ten Profile">
        <div class="yapp-modal-card" style="max-width:440px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;">
            <div>
              <span class="tag">Shared Account</span>
              <h2 style="margin:4px 0 0;font-size:1.2rem;">Edit Leaderboard Profile</h2>
            </div>
            <button type="button" class="yp-pill" id="btnCloseProfile" aria-label="Close profile">✕</button>
          </div>
          <label style="display:block;font-size:0.82rem;font-weight:700;margin-bottom:6px;" for="yappHandleInput">Leaderboard Name</label>
          <input id="yappHandleInput" type="text" maxlength="25" value="${escapeHtml(profileDraftName)}" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--line-strong);font-size:0.95rem;margin-bottom:4px;" />
          <div style="font-size:0.78rem;color:var(--muted);margin-bottom:14px;">Shared across Y.A.S.S., Y.A.R.P., Y.A.D.S., and Y.A.P.P. leaderboards.</div>

          <div style="font-size:0.82rem;font-weight:700;margin-bottom:8px;">Avatar Style</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;">
            ${GRAVATAR_STYLES.map((st) => {
              const url = profileStyleUrls[st] ?? activeProfile!.photoUrl;
              const selected = profileDraftStyle === st;
              return `
                <button type="button" data-avatar-style="${st}" style="padding:8px 6px;border-radius:12px;border:2px solid ${selected ? '#101b33' : 'var(--line)'};background:${selected ? '#fef9c3' : 'var(--paper-2)'};cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;">
                  <img src="${escapeHtml(url)}" alt="${st}" width="44" height="44" style="border-radius:50%;" />
                  <span style="font-size:0.7rem;font-weight:700;text-transform:capitalize;">${st}</span>
                </button>
              `;
            }).join('')}
          </div>

          ${profileError ? `<div style="color:#b91c1c;font-size:0.82rem;font-weight:700;margin-bottom:10px;">${escapeHtml(profileError)}</div>` : ''}
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="yp-pill" id="btnCancelProfile">Cancel</button>
            <button type="button" class="yp-btn yp-btn-amber" id="btnSaveProfile" ${profileSaving ? 'disabled' : ''}>${profileSaving ? 'Saving...' : 'Save Profile'}</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderAchievementToast(): string {
    if (toastQueue.length === 0) return '';
    return `
      <div class="yapp-toast-stack" aria-live="polite">
        ${toastQueue
          .map(
            (def) => `
              <div class="yapp-toast">
                ${renderAchievementTokenSvg(def, true, 40)}
                <div>
                  <div style="font-size:0.68rem;font-family:var(--font-mono);color:#fde047;text-transform:uppercase;letter-spacing:0.1em;font-weight:800;">Achievement Unlocked</div>
                  <div style="font-weight:800;font-size:0.9rem;">${escapeHtml(def.name)}</div>
                </div>
              </div>
            `
          )
          .join('')}
      </div>
    `;
  }

  function renderBoardOverlay(): string {
    const gated = ctrl.isDailyGated();
    const pendingStart = ctrl.mode === 'daily' && !gated && authReady && ctrl.dailyPendingStart && !ctrl.solved;
    const spec = ctrl.getSpec();

    if (gated && authReady) {
      return `
        <div class="yapp-board-overlay">
          <div class="yapp-overlay-card">
            <div class="yapp-overlay-kicker">Official Daily #${puzzleNumber}</div>
            <h3>Sign in for the Daily Board</h3>
            <p>Daily scores lock on your first solve and share your Y.A.S.S. handle &amp; avatar across all Three Ten leaderboards.</p>
            ${authError ? `<div style="color:#fca5a5;font-size:0.8rem;margin-bottom:10px;">${escapeHtml(authError)}</div>` : ''}
            <div class="yapp-overlay-actions" style="flex-direction:column;">
              <button type="button" class="yp-btn yp-btn-dark" id="btnSignInApple" ${authBusy ? 'disabled' : ''}>Sign in with Apple</button>
              <button type="button" class="yp-btn yp-btn-light" id="btnSignInGoogle" ${authBusy ? 'disabled' : ''}>Sign in with Google</button>
              <button type="button" class="yp-btn" id="btnSwitchFreeGate">Play Free Practice Instead</button>
            </div>
          </div>
        </div>
      `;
    }

    if (pendingStart) {
      return `
        <div class="yapp-board-overlay">
          <div class="yapp-overlay-card">
            <div class="yapp-overlay-kicker">Daily #${puzzleNumber} · ${spec.label} ${spec.shortLabel}</div>
            <h3>Ready to trace?</h3>
            <p>${spec.waypoints} waypoints · ${spec.walls} barrier walls. Your clock holds at 0:00 until you start.</p>
            <div class="yapp-overlay-actions">
              <button type="button" class="yp-btn yp-btn-amber" id="btnStartDaily" style="width:100%;padding:12px 18px;font-size:0.95rem;">Start ${spec.label} Daily →</button>
            </div>
          </div>
        </div>
      `;
    }

    if (ctrl.solved && victoryOverlayOpen) {
      const score = ctrl.getScorePreview();
      const shownSec = ctrl.lockedCompletion?.elapsedSec ?? ctrl.elapsedSec;
      const shownTrims = ctrl.lockedCompletion?.moves ?? ctrl.backtracks;
      const nextTier = ctrl.mode === 'daily' ? ctrl.getNextUnfinishedDailyTier() : null;
      return `
        <div class="yapp-board-overlay">
          <div class="yapp-overlay-card">
            <div class="yapp-overlay-kicker">${score.flawless ? '★ FLAWLESS SINGLE STROKE!' : 'CIRCUIT COMPLETE!'}</div>
            <div class="yapp-overlay-score">${score.total.toLocaleString()} pts</div>
            <div class="yapp-overlay-meta">
              Time ${formatElapsed(shownSec)} · ${shownTrims === 0 ? '0 Trims' : `${shownTrims} ${shownTrims === 1 ? 'Trim' : 'Trims'}`}
            </div>
            ${submitStatus ? `<div class="yapp-overlay-status">${escapeHtml(submitStatus)}</div>` : ''}
            <div class="yapp-overlay-actions">
              ${
                ctrl.mode === 'daily' && nextTier
                  ? `<button type="button" class="yp-btn yp-btn-amber" id="btnNextDaily">Play ${YAPP_TIER_CONFIG[nextTier].label} →</button>`
                  : ctrl.mode === 'free'
                    ? `<button type="button" class="yp-btn yp-btn-amber" id="btnNewFreeWin">Next Board →</button>`
                    : ''
              }
              <button type="button" class="yp-btn" id="btnCopyShare">${copyFeedback ? 'Copied!' : 'Copy Result'}</button>
              <button type="button" class="yp-btn" id="btnDismissVictory">View Board</button>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  function renderYesterdayDrawer(): string {
    if (ctrl.mode !== 'daily') return '';
    const yest = ctrl.getYesterdaySolution();
    const spec = YAPP_TIER_CONFIG[ctrl.tier];
    const shownPath = yest.board.solution.slice(0, Math.max(1, Math.min(yestStep, yest.board.totalCells)));
    return `
      <div class="yp-card">
        <div class="yp-card-head" style="margin-bottom:${yestOpen ? '8px' : '0'};">
          <div>
            <h2>Yesterday’s Solution</h2>
            <div style="font-size:0.76rem;color:var(--muted);">${yest.dateKey} · ${spec.label} ${spec.shortLabel}</div>
          </div>
          <button type="button" class="yp-pill" id="btnToggleYest">${yestOpen ? 'Hide' : 'Replay'}</button>
        </div>
        ${
          yestOpen
            ? `
              <div class="yp-yest-box">
                <div class="yp-yest-svg-wrap">
                  ${renderYappSvg({
                    board: yest.board,
                    path: shownPath,
                    solved: shownPath.length === yest.board.totalCells,
                    nextExpectedWp: yest.board.waypoints.length + 1,
                    hintCell: null,
                    blockedCell: null,
                    interactive: false,
                    gradId: 'yappYestGrad',
                  })}
                </div>
                <div class="yp-yest-controls">
                  <button type="button" class="yp-stage-btn" id="btnYestPlay">${yestTimer !== null ? '⏸ Pause' : '▶ Play'}</button>
                  <span style="font-family:var(--font-mono);font-size:0.75rem;color:#cbd5e1;">${shownPath.length}/${yest.board.totalCells}</span>
                  <button type="button" class="yp-stage-btn" id="btnYestFull">Full</button>
                </div>
              </div>
            `
            : ''
        }
      </div>
    `;
  }

  function renderLeaderboardCard(): string {
    if (ctrl.mode === 'free') {
      return `
        <div class="yp-card yp-free-hook">
          <div style="font-family:var(--font-mono);font-size:0.68rem;letter-spacing:0.12em;text-transform:uppercase;color:#fbbf24;font-weight:800;">Free Play · Unranked</div>
          <h2 style="margin:4px 0 0;font-size:1.05rem;color:#fff;">Ready for Daily #${puzzleNumber}?</h2>
          <p>Practice unlimited random boards here — then switch to Official Daily to compete on today’s global leaderboard.</p>
          <button type="button" class="yp-btn yp-btn-amber" id="btnHookToDaily" style="width:100%;">Play Daily #${puzzleNumber} →</button>
        </div>
      `;
    }

    const spec = ctrl.getSpec();
    return `
      <div class="yp-card">
        <div class="yp-card-head">
          <div>
            <h2>Daily Standings</h2>
            <div style="font-size:0.76rem;color:var(--muted);">Daily #${puzzleNumber} · ${spec.label} ${spec.shortLabel}</div>
          </div>
          <span class="tag">${lbLive ? 'Live' : 'Local'}</span>
        </div>
        ${
          lbLoading
            ? `<div style="font-size:0.84rem;color:var(--muted);padding:12px 0;text-align:center;">Loading standings...</div>`
            : liveEntries.length === 0
              ? `<div style="font-size:0.84rem;color:var(--muted);padding:12px 0;text-align:center;">No verified clears on ${spec.label} yet today — claim Rank #1!</div>`
              : `
                <div class="yp-lb-list">
                  ${liveEntries
                    .slice(0, 12)
                    .map(
                      (row) => `
                        <div class="yp-lb-row ${row.isCurrentUser ? 'is-me' : ''}">
                          <div class="yp-lb-rank">#${row.rank}</div>
                          <img class="yp-lb-avatar" src="${escapeHtml(row.avatar || '/img/yapp/icon.svg')}" alt="" width="28" height="28" />
                          <div style="min-width:0;">
                            <div class="yp-lb-name">${escapeHtml(row.displayName)}${row.isCreator ? `<span class="yp-creator-tag">LAB</span>` : ''}</div>
                            <div class="yp-lb-detail">${escapeHtml(row.detail)}</div>
                          </div>
                          <div class="yp-lb-score">${row.score.toLocaleString()}</div>
                        </div>
                      `
                    )
                    .join('')}
                </div>
              `
        }
      </div>
    `;
  }

  function render() {
    renderHeaderAuth({
      user: activeProfile
        ? {
            name: activeProfile.name,
            photoUrl: activeProfile.photoUrl,
            nameIsGenerated: activeProfile.nameIsGenerated,
          }
        : null,
      onOpenProfile: openProfileModal,
      onSignIn: () => {
        authError = null;
        ctrl.openDailyTier();
        render();
      },
      onSignOut: async () => {
        await signOutWeb();
        submitStatus = null;
        victoryOverlayOpen = false;
        render();
      },
    });

    const spec = ctrl.getSpec();
    const dayComp = ctrl.getDayCompletions();
    const sweepCount = ctrl.getSweepCount();
    const studio = ctrl.getStudioState();
    const showPersonalDaily = Boolean(ctrl.signedInUser || !authReady);
    const boardBlocked = ctrl.isBoardBlocked();
    const gated = ctrl.isDailyGated();
    const pendingStart = ctrl.mode === 'daily' && !gated && authReady && ctrl.dailyPendingStart && !ctrl.solved;
    const shownSec = ctrl.lockedCompletion?.elapsedSec ?? ctrl.elapsedSec;
    const shownTrims = ctrl.lockedCompletion?.moves ?? ctrl.backtracks;
    const progressPct = Math.round((ctrl.path.length / ctrl.board.totalCells) * 100);
    const remaining = ctrl.board.totalCells - ctrl.path.length;
    const noticeMsg = ctrl.earlyFinishNotice
      ? `Fill all ${remaining} remaining ${remaining === 1 ? 'square' : 'squares'} before finishing on #${ctrl.board.waypoints.length} — drag back to re-route.`
      : hintNotice ?? '';

    root.innerHTML = `
      <header class="yapp-header">
        <div class="yapp-brand">
          <div class="ttl-switcher-wrap">
            <button type="button" class="ttl-switcher-trigger" id="btnGameSwitcher" aria-haspopup="menu" aria-expanded="${switcherOpen ? 'true' : 'false'}" title="Switch Three Ten Labs game">
              <img class="yapp-brand-icon" src="/img/yapp/icon.svg" alt="Y.A.P.P." width="52" height="52" />
              <div>
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>04 / Daily Path Puzzle</span>
                <h1 class="ttl-switcher-title">Y.A.P.P. ${CHEVRON_DOWN_SVG}</h1>
              </div>
            </button>
            ${renderGameSwitcherMenu('yapp', switcherOpen)}
          </div>
          <p>Yet Another Path Puzzle · Trace one continuous line through 1–${spec.waypoints}, dodge walls, and fill every square.</p>
        </div>

        <div class="yapp-header-actions">
          <button type="button" class="yp-pill" id="btnOpenTutorial" title="Animated How to Play guide">? <span class="yp-pill-label">How to Play</span></button>
          <button type="button" class="yp-pill" id="btnOpenCabinet" title="Three Ten Achievements">🏆 <span>${Object.keys(studio.earnedIds).length}</span></button>
          <button type="button" class="yp-pill" id="btnMute" aria-label="${puzzleAudio.isMuted() ? 'Unmute sound' : 'Mute sound'}" title="${puzzleAudio.isMuted() ? 'Unmute sound' : 'Mute sound'}">
            ${renderSoundIconSvg(puzzleAudio.isMuted())}
          </button>
        </div>
      </header>

      <!-- Mobile Above-the-Board Mode & Difficulty Switcher (shown <= 960px) -->
      <div class="ttl-mobile-switch" aria-label="Puzzle mode and difficulty">
        <div class="ttl-ms-top">
          <div class="ttl-ms-modes">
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
                  <span>${YAPP_TIER_CONFIG[t].label}</span>
                  ${comp ? `<span>✓</span>` : `<span style="opacity:0.7;">${YAPP_TIER_CONFIG[t].shortLabel}</span>`}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>

      <div class="yapp-shell">
        <section class="yapp-stage" aria-label="Y.A.P.P. continuous path puzzle board">
          <div class="yapp-goal-strip">
            <span><strong>Trace 1 → ${spec.waypoints}</strong> in order · <strong>Fill every square</strong> · <strong>Drag back</strong> anytime to erase</span>
          </div>

          <div class="yapp-stage-bar">
            <div class="yapp-metrics">
              <div class="yapp-metric">
                <span class="yapp-metric-label">Cells</span>
                <span class="yapp-metric-val amber" id="yappCellsVal">${ctrl.path.length}/${ctrl.board.totalCells}</span>
              </div>
              <div class="yapp-metric">
                <span class="yapp-metric-label">Trims</span>
                <span class="yapp-metric-val" id="yappTrimsVal">${shownTrims}</span>
              </div>
              <div class="yapp-metric">
                <span class="yapp-metric-label">Time</span>
                <span class="yapp-metric-val ${timerFlashing ? 'timer-flash' : ''}" id="yappClock">${formatElapsed(shownSec)}</span>
              </div>
            </div>
            <div class="yapp-stage-actions">
              <button type="button" class="yp-stage-btn ${hintPlaying ? 'is-hinting' : ''}" id="btnHint" ${ctrl.solved || boardBlocked ? 'disabled' : ''} title="${hintPlaying ? 'Stop hint (Key H)' : 'Highlight legal next squares (Key H)'}">${HINT_BULB_SVG} ${hintPlaying ? 'Stop' : 'Hint'}</button>
              <button type="button" class="yp-stage-btn" id="btnUndo" ${ctrl.solved || boardBlocked || ctrl.path.length <= 1 ? 'disabled' : ''}>↶ Step</button>
              <button type="button" class="yp-stage-btn" id="btnClear" ${boardBlocked || (ctrl.solved && ctrl.mode === 'daily') || (ctrl.path.length <= 1 && !ctrl.solved) ? 'disabled' : ''}>↺ Clear</button>
            </div>
          </div>

          <div id="yappNoticeSlot">${noticeMsg ? `<div class="yapp-notice-pill">${noticeMsg}</div>` : ''}</div>

          <div class="yapp-board-wrap ${pendingStart || (gated && authReady) ? 'is-masked' : ''}" id="yappBoardWrap">
            ${renderYappSvg({
              board: ctrl.board,
              path: ctrl.path,
              solved: ctrl.solved,
              nextExpectedWp: ctrl.getNextExpectedWaypoint(),
              hintCell: activeHintCell,
              blockedCell: blockedFlashCell,
              interactive: !ctrl.solved && !boardBlocked,
              gradId: 'yappRibbonGrad',
            })}
            ${renderBoardOverlay()}
          </div>

          <div class="yapp-progress-bar" aria-hidden="true">
            <div class="yapp-progress-fill" id="yappProgressFill" style="width:${progressPct}%;"></div>
          </div>

          <div class="yapp-board-foot">
            <span>Drag across squares · Tap earlier square to trim · Arrow keys / WASD</span>
            ${
              ctrl.solved && !victoryOverlayOpen
                ? `<button type="button" class="yp-stage-btn" id="btnShowResult">Show Score Summary</button>`
                : ctrl.mode === 'free'
                  ? `<button type="button" class="yp-stage-btn" id="btnNewFreeFoot">New Free Board →</button>`
                  : `<span>Next Daily in <strong id="yappCountdown" style="color:#fde68a;font-family:var(--font-mono);">${formatCountdown(getMsUntilNextEasternMidnight())}</strong></span>`
            }
          </div>
        </section>

        <aside class="yapp-side">
          <div class="yp-card yp-card-mode-desktop">
            <div class="yp-mode-tabs">
              <button type="button" class="yp-mode-tab ${ctrl.mode === 'daily' ? 'active' : ''}" data-mode="daily">${ctrl.signedInUser ? '' : '🔒 '}Daily #${puzzleNumber}</button>
              <button type="button" class="yp-mode-tab ${ctrl.mode === 'free' ? 'active' : ''}" data-mode="free">Free Play</button>
            </div>

            <div class="yp-tier-grid">
              ${(['easy', 'medium', 'hard'] as DifficultyTier[])
                .map((t) => {
                  const s = YAPP_TIER_CONFIG[t];
                  const comp = ctrl.mode === 'daily' && showPersonalDaily ? dayComp[t] : null;
                  return `
                    <button type="button" class="yp-tier-btn ${ctrl.tier === t ? 'active' : ''} ${comp ? 'done' : ''}" data-tier="${t}">
                      <span class="yp-tier-name">${s.label}</span>
                      <span class="yp-tier-sub">${comp ? `✓ ${formatElapsed(comp.elapsedSec)}` : s.shortLabel}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>

            <div class="yp-meta-row">
              ${
                ctrl.mode === 'daily'
                  ? `<span>Daily Sweep <strong>${sweepCount}/3</strong></span><span>Streak <strong>${studio.currentStreak}d</strong></span>`
                  : `<span>Seed <strong>#${ctrl.board.seed}</strong></span><button type="button" class="yp-pill" id="btnNewFreeSide" style="padding:4px 10px;font-size:0.76rem;">New Board</button>`
              }
            </div>
          </div>

          ${renderLeaderboardCard()}
          ${renderYesterdayDrawer()}
        </aside>
      </div>

      ${renderAchievementsModal()}
      ${renderProfileModal()}
      ${renderTutorialModal({ gameId: 'yapp', open: tutorialOpen, step: tutorialStep })}
      ${renderAchievementToast()}
    `;

    bindEvents();
  }

  function bindEvents() {
    const boardWrap = root.querySelector<HTMLElement>('#yappBoardWrap');
    if (boardWrap) {
      boardWrap.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        isTracing = false;
        tracePointerId = -1;
      });

      boardWrap.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || ctrl.solved || ctrl.isBoardBlocked()) return;
        const idx = cellIndexFromClientPoint(e.clientX, e.clientY);
        if (idx === null) return;

        e.preventDefault();
        clearHint(false);

        const head = ctrl.path[ctrl.path.length - 1];
        const existingPos = ctrl.path.indexOf(idx);

        if (idx === head) {
          // Pressed right on the path tip — start continuous drag!
          isTracing = true;
          tracePointerId = e.pointerId;
        } else if (existingPos !== -1) {
          // Pressed on an earlier visited square — trim back to it and keep dragging from there!
          isTracing = true;
          tracePointerId = e.pointerId;
          applyCellStep(idx, { allowTrim: true });
        } else {
          // Pressed on an adjacent unvisited square — step into it and allow continuous drag!
          isTracing = true;
          tracePointerId = e.pointerId;
          applyCellStep(idx, { allowTrim: false, allowCornerBridge: true });
        }
      });
    }

    // Stage buttons
    root.querySelector('#btnHint')?.addEventListener('click', playAllHints);
    root.querySelector('#btnUndo')?.addEventListener('click', () => {
      clearHint(false);
      if (ctrl.undoStep()) {
        puzzleAudio.play('retract');
        render();
      }
    });
    root.querySelector('#btnClear')?.addEventListener('click', () => {
      clearHint(false);
      if (ctrl.clearPath()) {
        puzzleAudio.play('undo');
        render();
      }
    });
    root.querySelector('#btnStartDaily')?.addEventListener('click', triggerStartDaily);
    root.querySelector('#btnShowResult')?.addEventListener('click', () => {
      victoryOverlayOpen = true;
      render();
    });
    root.querySelector('#btnDismissVictory')?.addEventListener('click', () => {
      victoryOverlayOpen = false;
      render();
    });
    root.querySelector('#btnNextDaily')?.addEventListener('click', () => {
      const next = ctrl.getNextUnfinishedDailyTier();
      if (next) {
        clearHint(false);
        submitStatus = null;
        victoryOverlayOpen = false;
        ctrl.setTier(next);
        render();
        refreshLeaderboard(true);
      }
    });
    const doNewFree = () => {
      clearHint(false);
      submitStatus = null;
      victoryOverlayOpen = false;
      ctrl.newFreePuzzle();
      window.history.replaceState({}, '', '/yapp/');
      render();
    };
    root.querySelector('#btnNewFreeWin')?.addEventListener('click', doNewFree);
    root.querySelector('#btnNewFreeFoot')?.addEventListener('click', doNewFree);
    root.querySelector('#btnNewFreeSide')?.addEventListener('click', doNewFree);

    root.querySelector('#btnCopyShare')?.addEventListener('click', async () => {
      const score = ctrl.getScorePreview();
      const shownSec = ctrl.lockedCompletion?.elapsedSec ?? ctrl.elapsedSec;
      const shownTrims = ctrl.lockedCompletion?.moves ?? ctrl.backtracks;
      const card = buildYappShareCard({
        puzzleNumber,
        tier: ctrl.tier,
        mode: ctrl.mode,
        seed: ctrl.board.seed,
        elapsedText: formatElapsed(shownSec),
        backtracks: shownTrims,
        resets: ctrl.lockedCompletion?.resets ?? ctrl.resets,
        score: score.total,
      });
      try {
        await navigator.clipboard.writeText(card);
        copyFeedback = true;
        render();
        window.setTimeout(() => {
          copyFeedback = false;
          render();
        }, 1800);
      } catch {
        // ignore clipboard failure
      }
    });

    // Mode & tier switching
    root.querySelectorAll<HTMLElement>('[data-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        clearHint(false);
        stopYesterdayReplay();
        const next = el.dataset.mode as 'daily' | 'free';
        if (next === 'daily') {
          if (ctrl.setMode('daily')) {
            submitStatus = null;
            victoryOverlayOpen = false;
            window.history.replaceState({}, '', '/yapp/');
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
        stopYesterdayReplay();
        yestStep = 1;
        if (ctrl.setTier(el.dataset.tier as DifficultyTier)) {
          submitStatus = null;
          victoryOverlayOpen = false;
          render();
          if (ctrl.mode === 'daily') refreshLeaderboard(true);
        }
      });
    });

    root.querySelector('#btnHookToDaily')?.addEventListener('click', () => {
      clearHint(false);
      ctrl.openDailyTier();
      submitStatus = null;
      victoryOverlayOpen = false;
      render();
      refreshLeaderboard(true);
    });

    root.querySelector('#btnSwitchFreeGate')?.addEventListener('click', () => {
      clearHint(false);
      ctrl.setMode('free');
      render();
    });

    // Yesterday's Solution replay controls
    root.querySelector('#btnToggleYest')?.addEventListener('click', () => {
      yestOpen = !yestOpen;
      stopYesterdayReplay();
      if (yestOpen) {
        yestStep = 1;
        const total = ctrl.getYesterdaySolution().board.totalCells;
        yestTimer = window.setInterval(() => {
          yestStep++;
          if (yestStep >= total) {
            yestStep = total;
            stopYesterdayReplay();
          }
          render();
        }, 120);
      }
      render();
    });

    root.querySelector('#btnYestPlay')?.addEventListener('click', () => {
      if (yestTimer !== null) {
        stopYesterdayReplay();
        render();
        return;
      }
      const total = ctrl.getYesterdaySolution().board.totalCells;
      if (yestStep >= total) yestStep = 1;
      yestTimer = window.setInterval(() => {
        yestStep++;
        if (yestStep >= total) {
          yestStep = total;
          stopYesterdayReplay();
        }
        render();
      }, 120);
      render();
    });

    root.querySelector('#btnYestFull')?.addEventListener('click', () => {
      stopYesterdayReplay();
      yestStep = ctrl.getYesterdaySolution().board.totalCells;
      render();
    });

    // Header chrome
    root.querySelector('#btnGameSwitcher')?.addEventListener('click', (e) => {
      e.stopPropagation();
      switcherOpen = !switcherOpen;
      render();
    });

    root.querySelector('#btnMute')?.addEventListener('click', () => {
      puzzleAudio.toggleMute();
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

    // Achievements modal
    root.querySelector('#btnOpenCabinet')?.addEventListener('click', () => {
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
    root.querySelector('#cabTabYapp')?.addEventListener('click', () => {
      cabinetTab = 'yapp';
      render();
    });
    root.querySelector('#cabTabAll')?.addEventListener('click', () => {
      cabinetTab = 'all';
      render();
    });

    // Auth sign-in buttons
    root.querySelector('#btnSignInApple')?.addEventListener('click', async () => {
      authBusy = true;
      authError = null;
      render();
      try {
        await signInWithAppleWeb();
      } catch (err) {
        authError = err instanceof Error ? err.message : 'Apple sign-in cancelled.';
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
        authError = err instanceof Error ? err.message : 'Google sign-in cancelled.';
      } finally {
        authBusy = false;
        render();
      }
    });

    // Profile modal events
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
    root.querySelector('#yappHandleInput')?.addEventListener('input', (e) => {
      profileDraftName = (e.target as HTMLInputElement).value;
    });
    root.querySelectorAll<HTMLElement>('[data-avatar-style]').forEach((el) => {
      el.addEventListener('click', () => {
        profileDraftStyle = el.dataset.avatarStyle as GravatarStyle;
        render();
      });
    });
    root.querySelector('#btnSaveProfile')?.addEventListener('click', async () => {
      if (!activeProfile) return;
      profileSaving = true;
      profileError = null;
      render();
      try {
        const photoUrl =
          profileStyleUrls[profileDraftStyle] ??
          (await avatarUrlForUid(activeProfile.uid, profileDraftStyle));
        const updated = await updateYassProfile(activeProfile, {
          name: profileDraftName,
          photoUrl,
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
  }

  // Global continuous trace drag listeners
  window.addEventListener('pointermove', (e) => {
    if (!isTracing || e.pointerId !== tracePointerId) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      isTracing = false;
      tracePointerId = -1;
      return;
    }
    const idx = cellIndexFromClientPoint(e.clientX, e.clientY);
    if (idx === null) return;
    applyCellStep(idx, { allowTrim: false, allowCornerBridge: true });
  });

  const endTrace = (e?: PointerEvent) => {
    if (e && e.pointerId !== tracePointerId) return;
    if (!isTracing) return;
    isTracing = false;
    tracePointerId = -1;
  };
  window.addEventListener('pointerup', endTrace);
  window.addEventListener('pointercancel', endTrace);
  window.addEventListener('blur', () => endTrace());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) endTrace();
  });

  window.addEventListener('click', (e) => {
    if (switcherOpen && !(e.target as HTMLElement)?.closest('.ttl-switcher-wrap')) {
      switcherOpen = false;
      render();
    }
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
    const head = ctrl.path[ctrl.path.length - 1];
    const size = ctrl.board.size;
    const hr = Math.floor(head / size);
    const hc = head % size;

    if (e.key === 'ArrowUp' || k === 'w') {
      e.preventDefault();
      if (hr > 0) applyCellStep((hr - 1) * size + hc);
    } else if (e.key === 'ArrowDown' || k === 's') {
      e.preventDefault();
      if (hr < size - 1) applyCellStep((hr + 1) * size + hc);
    } else if (e.key === 'ArrowLeft' || k === 'a') {
      e.preventDefault();
      if (hc > 0) applyCellStep(hr * size + (hc - 1));
    } else if (e.key === 'ArrowRight' || k === 'd') {
      e.preventDefault();
      if (hc < size - 1) applyCellStep(hr * size + (hc + 1));
    } else if (k === 'h') {
      playAllHints();
    } else if (k === 'z' || e.key === 'Backspace') {
      clearHint(false);
      if (ctrl.undoStep()) {
        puzzleAudio.play('retract');
        render();
      }
    } else if (k === 'r') {
      clearHint(false);
      if (ctrl.clearPath()) {
        puzzleAudio.play('undo');
        render();
      }
    } else if (e.key === 'Escape' && (hintPlaying || activeHintCell !== null)) {
      clearHint(true);
    }
  });

  window.setInterval(() => {
    const sec = ctrl.tickElapsed();
    const clock = document.getElementById('yappClock');
    if (clock && !ctrl.solved && !ctrl.isBoardBlocked()) {
      clock.textContent = formatElapsed(sec);
    }
    const cd = document.getElementById('yappCountdown');
    if (cd) cd.textContent = formatCountdown(getMsUntilNextEasternMidnight());
  }, 500);

  watchDailyRollover({
    mountedDateKey: dateKey,
    isMidAttempt: () => !ctrl.solved && !ctrl.isBoardBlocked() && ctrl.path.length > 1,
  });

  render();
}
