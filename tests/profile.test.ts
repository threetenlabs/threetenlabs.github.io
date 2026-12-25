import assert from 'node:assert/strict';
import test from 'node:test';
import {
  avatarUrlForUid,
  buildNewYassProfileDoc,
  buildProfileUpdatePatch,
  detectGravatarStyle,
  escapeHtml,
  generateRandomHandle,
  GRAVATAR_STYLES,
  sha256Hex,
  validateHandle,
} from '../src/games/platform/profile.ts';

test('avatarUrlForUid matches Y.A.S.S. SHA-256 Gravatar format across all 4 styles', async () => {
  const hash = await sha256Hex('  uid_abc_123  ');
  assert.equal(hash.length, 64);
  assert.equal(hash, await sha256Hex('uid_abc_123'));

  for (const style of GRAVATAR_STYLES) {
    const url = await avatarUrlForUid('uid_abc_123', style);
    assert.equal(url, `https://gravatar.com/avatar/${hash}?d=${style}&s=200`);
    assert.equal(detectGravatarStyle(url), style);
  }
});

test('buildNewYassProfileDoc enforces Y.A.S.S. privacy & schema invariants', async () => {
  const photoUrl = await avatarUrlForUid('uid_new_player');
  const doc = buildNewYassProfileDoc({
    uid: 'uid_new_player',
    email: 'player@example.com',
    generatedName: 'SwiftFalcon42',
    photoUrl,
  });

  assert.equal(doc.uid, 'uid_new_player');
  assert.equal(doc.email, 'player@example.com');
  assert.equal(doc.name, 'SwiftFalcon42');
  assert.equal(doc.nameIsGenerated, true);
  assert.equal(doc.photoUrl, photoUrl);
  assert.equal(doc.photoIsGenerated, true);
  assert.equal(doc.svgString, '{}');
});

test('generateRandomHandle always produces valid 3-25 char handles', () => {
  for (let i = 0; i < 40; i++) {
    const handle = generateRandomHandle();
    const res = validateHandle(handle);
    assert.equal(res.ok, true, `Generated handle "${handle}" should be valid`);
  }
});

test('validateHandle enforces length, characters, and bad-word guard without false positives', () => {
  assert.equal(validateHandle('ab').ok, false);
  assert.equal(validateHandle('a'.repeat(26)).ok, false);
  assert.equal(validateHandle('Bad<script>').ok, false);
  assert.equal(validateHandle('asshole99').ok, false);
  assert.equal(validateHandle('SteadyKestrel82').ok, true);

  const ok = validateHandle('  Mike In The North  ');
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.value, 'Mike In The North');
});

test('buildProfileUpdatePatch only flips generated flag for the field actually changed', () => {
  // Changing avatar only does NOT mark generated name as chosen
  const photoOnly = buildProfileUpdatePatch({
    currentName: 'SwiftFalcon42',
    currentPhotoUrl: 'https://gravatar.com/avatar/abc?d=robohash&s=200',
    nextName: 'SwiftFalcon42',
    nextPhotoUrl: 'https://gravatar.com/avatar/abc?d=retro&s=200',
  });
  assert.deepEqual(photoOnly, {
    photoUrl: 'https://gravatar.com/avatar/abc?d=retro&s=200',
    photoIsGenerated: false,
  });

  // Changing name only does NOT mark generated avatar as chosen
  const nameOnly = buildProfileUpdatePatch({
    currentName: 'SwiftFalcon42',
    currentPhotoUrl: 'https://gravatar.com/avatar/abc?d=robohash&s=200',
    nextName: 'Helf',
    nextPhotoUrl: 'https://gravatar.com/avatar/abc?d=robohash&s=200',
  });
  assert.deepEqual(nameOnly, {
    name: 'Helf',
    nameIsGenerated: false,
  });

  // No changes produces empty patch
  const noop = buildProfileUpdatePatch({
    currentName: 'Helf',
    currentPhotoUrl: 'https://gravatar.com/avatar/abc?d=retro&s=200',
    nextName: 'Helf',
    nextPhotoUrl: 'https://gravatar.com/avatar/abc?d=retro&s=200',
  });
  assert.deepEqual(noop, {});
});

test('escapeHtml neutralizes special characters in handles', () => {
  assert.equal(escapeHtml('<img src="x" onerror=\'1\'>&'), '&lt;img src=&quot;x&quot; onerror=&#39;1&#39;&gt;&amp;');
});
