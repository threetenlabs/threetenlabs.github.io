/**
 * Shared animated "How to Play" tutorial modals for Three Ten Labs puzzle games.
 * Each slide pairs 1–2 concise sentences with a live looping CSS/SVG micro-animation
 * showing the exact game mechanic in motion.
 */

export type TutorialGameId = 'yarp' | 'yads';

interface TutorialSlide {
  kicker: string;
  title: string;
  body: string;
  stageHtml: string;
}

const STAR_SVG = `<svg viewBox="0 0 24 24" width="52%" height="52%" aria-hidden="true"><path fill="currentColor" d="M12 1.8l3.09 6.26 6.91 1-5 4.87 1.18 6.88L12 17.56l-6.18 3.25L7 13.93 2 9.06l6.91-1L12 1.8z"/></svg>`;
const CIRCLE_SVG = `<svg viewBox="0 0 24 24" width="50%" height="50%" aria-hidden="true"><circle cx="12" cy="12" r="6.2" fill="currentColor"/></svg>`;
const DRAGON_SVG = `<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M12 3C16.2 3 19.5 6.1 19.5 10C19.5 12.7 17.5 14.8 14.9 15.5C17.5 16.7 18.8 18.8 17.9 21.2C15.8 20 13.7 19.4 12 19.4C10.3 19.4 8.2 20 6.1 21.2C5.2 18.8 6.5 16.7 9.1 15.5C6.5 14.8 4.5 12.7 4.5 10C4.5 6.1 7.8 3 12 3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9.2" cy="9.6" r="1.4" fill="currentColor"/><circle cx="14.8" cy="9.6" r="1.4" fill="currentColor"/><path d="M8.5 13.2Q12 15.4 15.5 13.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const SEAL_SVG = `<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="8.5" y="8.5" width="7" height="7" rx="1" fill="currentColor"/></svg>`;
const BAMBOO_SVG = `<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><rect x="6.5" y="3.5" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="6.5" y="13" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="3.5" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="13" width="4" height="7.5" rx="2" fill="currentColor"/></svg>`;
const DIAMOND_SVG = `<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path fill="currentColor" d="M12 2.5L20.5 12L12 21.5L3.5 12L12 2.5Z"/><circle cx="12" cy="12" r="3.2" fill="#fbf8f0"/></svg>`;
const LOTUS_SVG = `<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path fill="currentColor" d="M12 3.5C14.2 7.2 14.8 10.6 12 15C9.2 10.6 9.8 7.2 12 3.5Z"/><path fill="currentColor" opacity="0.82" d="M12 15C15 11.4 18.2 10 20.5 11.2C18.6 14.8 15.6 16.8 12 16.8C8.4 16.8 5.4 14.8 3.5 11.2C5.8 10 9 11.4 12 15Z"/><path d="M7.5 19.2H16.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

const YARP_SLIDES: TutorialSlide[] = [
  {
    kicker: 'Step 1 of 3 · Gliding',
    title: 'Pucks slide until they hit a wall',
    body: 'Swipe any puck (or tap a dot). It glides all the way across the board until a dark wall or another puck stops it.',
    stageHtml: `
      <div class="tut-stage tut-yarp-stage">
        <div class="tut-yarp-grid">
          <div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell"></div>
          <div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell tut-wr"></div>
          <div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell"></div>
          <div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell"></div>
          <div class="tut-puck tut-p-red anim-yarp-slide">${STAR_SVG}</div>
        </div>
      </div>
    `,
  },
  {
    kicker: 'Step 2 of 3 · Bank Shots',
    title: 'Use the other pucks as bumpers',
    body: 'Move the blue, green, or amber pucks into place first so the red ★ puck stops right where it can turn onto the red ★ goal.',
    stageHtml: `
      <div class="tut-stage tut-yarp-stage">
        <div class="tut-yarp-grid">
          <div class="tut-ycell"></div><div class="tut-ycell tut-goal"><span class="tut-goal-ring">${STAR_SVG}</span></div><div class="tut-ycell"></div><div class="tut-ycell"></div>
          <div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell"></div>
          <div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell tut-wb"></div><div class="tut-ycell"></div>
          <div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell"></div><div class="tut-ycell"></div>
          <div class="tut-puck tut-p-blue anim-yarp-bank-blue">${CIRCLE_SVG}</div>
          <div class="tut-puck tut-p-red anim-yarp-bank-red">${STAR_SVG}</div>
        </div>
      </div>
    `,
  },
  {
    kicker: 'Step 3 of 3 · Scoring',
    title: 'Match Optimal for top points',
    body: 'Every board has an exact shortest solution. Hit Optimal in Easy, Medium, and Hard Dailies to top the leaderboard—or practice unlimited Free Play.',
    stageHtml: `
      <div class="tut-stage tut-score-stage">
        <div class="tut-score-card">
          <span class="tut-score-tag">★ OPTIMAL SOLUTION</span>
          <div class="tut-score-nums">
            <div><small>MOVES</small><b>6</b></div>
            <div class="tut-eq">=</div>
            <div><small>OPTIMAL</small><b class="red">6</b></div>
            <div><small>TIERS</small><b>E · M · H</b></div>
          </div>
          <div class="tut-score-sub">Yesterday's Optimal unlocks each day at midnight ET so you can learn new bank-shot lines.</div>
        </div>
      </div>
    `,
  },
];

const YADS_SLIDES: TutorialSlide[] = [
  {
    kicker: 'Step 1 of 3 · Stacking',
    title: 'Stack descending, different colors',
    body: 'Drag or click numbered tiles onto a higher number of a different color (e.g. Blue 6 onto Red 7). Valid alternating runs move together!',
    stageHtml: `
      <div class="tut-stage tut-yads-stage">
        <div class="tut-yads-demo-stack">
          <div class="tut-dcol">
            <div class="tut-dtile ink"><div class="th"><span>8</span><span class="ts">${DIAMOND_SVG}</span></div><div class="tm">${DIAMOND_SVG}</div></div>
            <div class="tut-dtile red"><div class="th"><span>7</span><span class="ts">${SEAL_SVG}</span></div><div class="tm">${SEAL_SVG}</div></div>
          </div>
          <div class="tut-dcol">
            <div class="tut-dtile blue anim-yads-stack"><div class="th"><span>6</span><span class="ts">${BAMBOO_SVG}</span></div><div class="tm">${BAMBOO_SVG}</div></div>
          </div>
        </div>
      </div>
    `,
  },
  {
    kicker: 'Step 2 of 3 · Dragon Lock',
    title: 'Uncover 4 matching Dragons to seal them',
    body: 'Dragons never stack on numbers. When all 4 matching Dragons are exposed and a Free Cell is open, click the glowing LOCK button—or drag a Dragon straight onto it!',
    stageHtml: `
      <div class="tut-stage tut-yads-stage">
        <div class="tut-dragon-demo">
          <div class="tut-dragon-top">
            <div class="tut-dfree anim-yads-seal-slot">
              <span class="tut-dfree-empty">FREE</span>
              <span class="tut-dfree-locked"><span style="width:20px;height:20px;display:block;">${DRAGON_SVG}</span><b>中 LOCKED</b></span>
            </div>
            <div class="tut-dlock-btn anim-yads-lock-btn">中 LOCK</div>
          </div>
          <div class="tut-dragon-row">
            <div class="tut-dtile sm drg anim-yads-fly-1"><div class="th"><span>中</span></div><div class="tm">${DRAGON_SVG}</div></div>
            <div class="tut-dtile sm drg anim-yads-fly-2"><div class="th"><span>中</span></div><div class="tm">${DRAGON_SVG}</div></div>
            <div class="tut-dtile sm drg anim-yads-fly-3"><div class="th"><span>中</span></div><div class="tm">${DRAGON_SVG}</div></div>
            <div class="tut-dtile sm drg anim-yads-fly-4"><div class="th"><span>中</span></div><div class="tm">${DRAGON_SVG}</div></div>
          </div>
        </div>
      </div>
    `,
  },
  {
    kicker: 'Step 3 of 3 · Auto-Collect & Win',
    title: 'Clear 1–9 & Lotus to win the table',
    body: 'The Lotus flower and safe low cards glide up to the top Foundations automatically. Use Free Cells to park single tiles, and double-click any tile for a quick move.',
    stageHtml: `
      <div class="tut-stage tut-yads-stage">
        <div class="tut-collect-demo">
          <div class="tut-collect-top">
            <div class="tut-fslot lotus"><span style="width:22px;height:22px;display:block;">${LOTUS_SVG}</span><small>Lotus</small></div>
            <div class="tut-fslot red"><span style="width:20px;height:20px;display:block;">${SEAL_SVG}</span><small>1 → 9</small></div>
            <div class="tut-fslot blue"><span style="width:20px;height:20px;display:block;">${BAMBOO_SVG}</span><small>1 → 9</small></div>
          </div>
          <div class="tut-collect-from">
            <div class="tut-dtile sm flower anim-yads-glide-lotus"><div class="th"><span>✦</span></div><div class="tm">${LOTUS_SVG}</div></div>
            <div class="tut-dtile sm red anim-yads-glide-one"><div class="th"><span>1</span></div><div class="tm">${SEAL_SVG}</div></div>
            <div class="tut-dtile sm blue anim-yads-glide-two"><div class="th"><span>1</span></div><div class="tm">${BAMBOO_SVG}</div></div>
          </div>
        </div>
      </div>
    `,
  },
];

export function renderTutorialModal(params: {
  gameId: TutorialGameId;
  open: boolean;
  step: number;
}): string {
  if (!params.open) return '';
  const slides = params.gameId === 'yarp' ? YARP_SLIDES : YADS_SLIDES;
  const idx = Math.max(0, Math.min(slides.length - 1, params.step));
  const slide = slides[idx];
  const isLast = idx === slides.length - 1;
  const label = params.gameId === 'yarp' ? 'How to Play Y.A.R.P.' : 'How to Play Y.A.D.S.';

  return `
    <div class="ttl-tut-backdrop" id="tutorialBackdrop" role="dialog" aria-modal="true" aria-label="${label}">
      <div class="ttl-tut-card">
        <div class="ttl-tut-head">
          <div>
            <span class="tag">${slide.kicker}</span>
            <h2>${slide.title}</h2>
          </div>
          <button type="button" class="ttl-tut-close" id="btnCloseTutorial" aria-label="Close tutorial">✕</button>
        </div>

        ${slide.stageHtml}

        <p class="ttl-tut-body">${slide.body}</p>

        <div class="ttl-tut-foot">
          <div class="ttl-tut-dots" aria-hidden="true">
            ${slides
              .map(
                (_, i) =>
                  `<button type="button" class="ttl-tut-dot ${i === idx ? 'active' : ''}" data-tut-step="${i}" aria-label="Slide ${i + 1}"></button>`
              )
              .join('')}
          </div>
          <div class="ttl-tut-nav">
            ${idx > 0 ? `<button type="button" class="ttl-tut-btn" id="btnTutPrev">← Back</button>` : ''}
            <button type="button" class="ttl-tut-btn primary" id="${isLast ? 'btnTutDone' : 'btnTutNext'}">
              ${isLast ? 'Got it — Let’s Play!' : 'Next →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}
