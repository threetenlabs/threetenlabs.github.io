export const SITE = 'https://www.threetenlabs.com';
export const EMAIL = 'hello@threetenlabs.com';
export const GTM_ID = 'GTM-N6GM8HL7';
export const APP_STORE_ID = '6472488148';
export const PLAY_ID = 'com.threetenlabs.spidersolitaire';

/** Store links, tagged so installs from the site show up as their own campaign. */
export function appStoreUrl(campaign = 'website') {
  return `https://apps.apple.com/app/apple-store/id${APP_STORE_ID}?pt=126749548&ct=${encodeURIComponent(campaign)}&mt=8`;
}
export function playStoreUrl(campaign = 'website', medium = 'website') {
  return `https://play.google.com/store/apps/details?id=${PLAY_ID}&utm_source=threetenlabswebsite&utm_medium=${encodeURIComponent(medium)}&utm_campaign=2024install&utm_content=${encodeURIComponent(campaign)}`;
}

export const PEOPLE = [
  { name: 'Ryan Sites', linkedin: 'https://www.linkedin.com/in/ryansites' },
  { name: 'Michael Helfer', linkedin: 'https://www.linkedin.com/in/michael-helfer' },
];
