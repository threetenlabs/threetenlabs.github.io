import { getEasternDateKey, getPuzzleNumber } from './dailyClock.ts';

export type RolloverDecision =
  | { action: 'none' }
  | { action: 'reload'; newDateKey: string; newPuzzleNumber: number }
  | { action: 'banner'; newDateKey: string; newPuzzleNumber: number };

/**
 * Pure decision function for midnight Eastern rollover:
 *  - Same day -> no-op.
 *  - New day while idle / solved / on Start overlay -> auto-reload cleanly so iOS Home Screen Web Apps wake up on today's Daily.
 *  - New day while actively mid-puzzle -> show non-intrusive 1-tap refresh banner without interrupting the live solve.
 */
export function decideDailyRollover(params: {
  mountedDateKey: string;
  currentDateKey: string;
  isMidAttempt: boolean;
}): RolloverDecision {
  if (params.currentDateKey === params.mountedDateKey) {
    return { action: 'none' };
  }
  const newPuzzleNumber = getPuzzleNumber(params.currentDateKey);
  if (params.isMidAttempt) {
    return {
      action: 'banner',
      newDateKey: params.currentDateKey,
      newPuzzleNumber,
    };
  }
  return {
    action: 'reload',
    newDateKey: params.currentDateKey,
    newPuzzleNumber,
  };
}

/**
 * Watches for Eastern midnight rollover across:
 *  - `visibilitychange` (essential for iOS standalone "Add to Home Screen" web apps waking up the next morning)
 *  - `window.focus` / `pageshow` (bfcache resume)
 *  - 15-second periodic check while the tab stays open past midnight ET
 */
export function watchDailyRollover(params: {
  mountedDateKey: string;
  isMidAttempt: () => boolean;
}): () => void {
  let bannerShownFor: string | null = null;
  let reloading = false;

  function showRolloverBanner(puzzleNumber: number, dateKey: string) {
    if (bannerShownFor === dateKey) return;
    bannerShownFor = dateKey;
    document.getElementById('ttlRolloverBar')?.remove();

    const bar = document.createElement('div');
    bar.id = 'ttlRolloverBar';
    bar.className = 'ttl-rollover-bar';
    bar.setAttribute('role', 'status');
    bar.innerHTML = `
      <span>New <strong>Daily #${puzzleNumber}</strong> is live! Finish up or load today’s board.</span>
      <div class="ttl-rollover-actions">
        <button type="button" class="ttl-rollover-btn primary" id="ttlRolloverNow">Load Daily #${puzzleNumber} →</button>
        <button type="button" class="ttl-rollover-btn" id="ttlRolloverDismiss" aria-label="Dismiss">✕</button>
      </div>
    `;
    document.body.appendChild(bar);
    bar.querySelector('#ttlRolloverNow')?.addEventListener('click', () => {
      window.location.reload();
    });
    bar.querySelector('#ttlRolloverDismiss')?.addEventListener('click', () => {
      bar.remove();
    });
  }

  function check() {
    if (reloading || document.hidden) return;
    const currentDateKey = getEasternDateKey();
    const decision = decideDailyRollover({
      mountedDateKey: params.mountedDateKey,
      currentDateKey,
      isMidAttempt: params.isMidAttempt(),
    });
    if (decision.action === 'reload') {
      reloading = true;
      window.location.reload();
    } else if (decision.action === 'banner') {
      showRolloverBanner(decision.newPuzzleNumber, decision.newDateKey);
    }
  }

  const onVis = () => {
    if (!document.hidden) check();
  };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('focus', check);
  window.addEventListener('pageshow', check);
  const timer = window.setInterval(check, 15_000);

  return () => {
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('focus', check);
    window.removeEventListener('pageshow', check);
    window.clearInterval(timer);
    document.getElementById('ttlRolloverBar')?.remove();
  };
}
