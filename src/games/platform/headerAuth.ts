import { escapeHtml } from './profile.ts';

export interface HeaderAuthUser {
  name: string;
  photoUrl?: string;
  nameIsGenerated?: boolean;
}

/**
 * Mounts the signed-in avatar/handle pill (or Sign in button) directly into
 * the site Header (`#ttl-header-auth`) on game pages so mobile screens reclaim
 * an entire row of vertical space above the board.
 */
export function renderHeaderAuth(params: {
  user: HeaderAuthUser | null;
  onSignIn: () => void;
  onOpenProfile: () => void;
  onSignOut: () => void;
}): void {
  if (typeof document === 'undefined') return;
  const slot = document.getElementById('ttl-header-auth');
  if (!slot) return;

  if (params.user) {
    const avatar = params.user.photoUrl
      ? `<img class="ttl-hdr-avatar" src="${params.user.photoUrl}" alt="" width="24" height="24" referrerpolicy="no-referrer" />`
      : '';
    const badge = params.user.nameIsGenerated
      ? `<span class="ttl-hdr-edit-pill">Edit</span>`
      : `<span class="ttl-hdr-edit-icon" aria-hidden="true">✎</span>`;
    slot.innerHTML = `
      <span class="ttl-hdr-pill">
        <button type="button" class="ttl-hdr-profile-btn" id="ttlHdrProfileBtn" title="Edit leaderboard handle &amp; avatar">
          ${avatar}
          <span class="ttl-hdr-name">${escapeHtml(params.user.name)}</span>
          ${badge}
        </button>
        <button type="button" class="ttl-hdr-signout" id="ttlHdrSignOutBtn">Sign out</button>
      </span>
    `;
    slot.querySelector('#ttlHdrProfileBtn')?.addEventListener('click', params.onOpenProfile);
    slot.querySelector('#ttlHdrSignOutBtn')?.addEventListener('click', params.onSignOut);
  } else {
    slot.innerHTML = `
      <button type="button" class="ttl-hdr-signin" id="ttlHdrSignInBtn">Sign in</button>
    `;
    slot.querySelector('#ttlHdrSignInBtn')?.addEventListener('click', params.onSignIn);
  }
}
