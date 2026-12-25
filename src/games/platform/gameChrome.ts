/**
 * Shared game-header chrome for Three Ten Labs web games:
 *  - Crisp minimal SVG sound icon (replaces OS emoji 🔊/🔇)
 *  - Game Switcher dropdown anchored on the game icon + title (`Y.A.R.P. ▾` / `Y.A.D.S. ▾`)
 */

export type ActiveGameId = 'yarp' | 'yads' | 'yapp';

interface SwitcherGame {
  id: 'yass' | 'yarp' | 'yads' | 'yapp';
  num: string;
  name: string;
  tagline: string;
  href: string | null;
  icon: string | null;
}

const CATALOG_GAMES: readonly SwitcherGame[] = [
  {
    id: 'yass',
    num: '01',
    name: 'Y.A.S.S.',
    tagline: 'Spider Solitaire',
    href: '/play/',
    icon: '/img/yass/icon-256.webp',
  },
  {
    id: 'yarp',
    num: '02',
    name: 'Y.A.R.P.',
    tagline: 'Ricochet Puzzle',
    href: '/yarp/',
    icon: '/img/yarp/icon.svg',
  },
  {
    id: 'yads',
    num: '03',
    name: 'Y.A.D.S.',
    tagline: 'Dragon Solitaire',
    href: '/yads/',
    icon: '/img/yads/icon.svg',
  },
  {
    id: 'yapp',
    num: '04',
    name: 'Y.A.P.P.',
    tagline: 'Path Puzzle',
    href: '/yapp/',
    icon: '/img/yapp/icon.svg',
  },
];

export function renderSoundIconSvg(muted: boolean): string {
  if (muted) {
    return `<svg class="ttl-sound-svg" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;
  }
  return `<svg class="ttl-sound-svg" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
}

export function renderGameSwitcherMenu(currentId: ActiveGameId, open: boolean): string {
  if (!open) return '';
  return `
    <div class="ttl-switcher-menu" id="ttlSwitcherMenu" role="menu" aria-label="Switch Three Ten Labs game">
      <div class="ttl-switcher-kicker">Three Ten Labs Catalog</div>
      ${CATALOG_GAMES.map((g) => {
        const isCurrent = g.id === currentId;
        const iconHtml = g.icon
          ? `<img class="ttl-sw-icon" src="${g.icon}" alt="" width="30" height="30" />`
          : `<span class="ttl-sw-icon placeholder">${g.num}</span>`;
        if (!g.href) {
          return `
            <div class="ttl-sw-item disabled" role="menuitem" aria-disabled="true">
              ${iconHtml}
              <div class="ttl-sw-copy">
                <div class="ttl-sw-name">${g.name}</div>
                <div class="ttl-sw-sub">${g.tagline}</div>
              </div>
              <span class="ttl-sw-badge">Soon</span>
            </div>
          `;
        }
        return `
          <a class="ttl-sw-item ${isCurrent ? 'current' : ''}" href="${g.href}" role="menuitem" ${isCurrent ? 'aria-current="page"' : ''}>
            ${iconHtml}
            <div class="ttl-sw-copy">
              <div class="ttl-sw-name">${g.name}</div>
              <div class="ttl-sw-sub">${g.tagline}</div>
            </div>
            ${isCurrent ? `<span class="ttl-sw-badge active">Playing</span>` : `<span class="ttl-sw-arrow" aria-hidden="true">→</span>`}
          </a>
        `;
      }).join('')}
    </div>
  `;
}

export const CHEVRON_DOWN_SVG = `<svg class="ttl-sw-chev" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 7.5 10 12.5 15 7.5"/></svg>`;
