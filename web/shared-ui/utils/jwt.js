// JWT helper: stores the access/refresh tokens in localStorage and reads the
// token payload (user id, is_staff, expiry) so the UI can show the right pages.
//
// SECURITY NOTE: everything here runs in the browser, so a user can edit it.
// Reading the payload is only for showing or hiding UI. The backend checks
// the token's signature on every request; that is the real security check.

const ACCESS_KEY = 'printnest.access';
const REFRESH_KEY = 'printnest.refresh';

/**
 * Save the tokens after a successful login.
 *
 * @param {string} access - Short-lived access token.
 * @param {string} [refresh] - Longer-lived refresh token.
 * @returns {void}
 */
export function saveTokens(access, refresh) {
  localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  else localStorage.removeItem(REFRESH_KEY);
}

/**
 * @returns {string|null} The saved access token, or null.
 */
export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY);
}

/**
 * @returns {string|null} The saved refresh token, or null.
 */
export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}

/**
 * Remove both tokens (logout).
 *
 * @returns {void}
 */
export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

/**
 * Read the payload (middle part) of a JWT without checking its signature.
 *
 * @param {string|null} [token=getAccessToken()] - The token to read.
 * @returns {Object|null} The payload, or null if the token is missing or broken.
 */
export function decodePayload(token = getAccessToken()) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    // JWTs use base64url: swap the URL-safe characters back and re-add padding.
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    return payload && typeof payload === 'object' ? payload : null;
  } catch {
    return null;
  }
}

/**
 * Check whether a token has expired. A token with no readable `exp` counts as
 * expired, so a broken token never keeps someone "logged in".
 *
 * @param {string|null} [token=getAccessToken()]
 * @returns {boolean} true if expired, missing or unreadable.
 */
export function isTokenExpired(token = getAccessToken()) {
  const payload = decodePayload(token);
  if (!payload || typeof payload.exp !== 'number') return true;
  return payload.exp * 1000 <= Date.now(); // exp is in seconds
}

/**
 * Logged in = the access token is still valid, or it can be renewed with a
 * refresh token that is still valid (api.js renews it when needed).
 *
 * @returns {boolean}
 */
export function isLoggedIn() {
  return !isTokenExpired(getAccessToken()) || !isTokenExpired(getRefreshToken());
}
