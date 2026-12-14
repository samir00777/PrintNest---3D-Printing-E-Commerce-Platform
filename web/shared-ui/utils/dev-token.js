// DEVELOPMENT ONLY: builds a fake, UNSIGNED JWT so the login guards can be
// tried before the real login API exists. The backend would reject it.
// Only call this inside `if (import.meta.env.DEV)` so it never ships.
// TODO(week-2): delete when POST /api/auth/login is ready.

/** Encode a JS value as base64url JSON (the format of JWT parts). */
function toBase64Url(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Create a fake access token that expires after `ttlSeconds`.
 *
 * @param {Object} payload - Claims to put in the token, e.g. { user_id: 1, is_staff: false }.
 * @param {number} [ttlSeconds=3600] - Lifetime in seconds (default 1 hour).
 * @returns {string} A token in "header.payload.signature" form (not really signed).
 */
export function createDevToken(payload, ttlSeconds = 3600) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'none', typ: 'JWT' };
  return `${toBase64Url(header)}.${toBase64Url({ ...payload, iat: now, exp: now + ttlSeconds })}.dev-signature`;
}
