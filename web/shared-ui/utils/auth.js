// Login, sign-up, logout and token refresh: thin calls to Django's
// /api/auth/ endpoints. Django checks the passwords and signs the tokens.
import { api } from './api.js';
import { clearTokens, decodePayload, getAccessToken, getRefreshToken, saveTokens } from './jwt.js';

/**
 * Log in with email and password and keep the tokens Django sends back.
 *
 * @param {string} email
 * @param {string} password
 * @returns {Promise<Object>} The user ({ id, email, first_name, is_staff, ... }).
 * @throws {ApiError} 401 "Wrong email or password." and other API errors.
 */
export async function login(email, password) {
  // auth: false - a wrong password must not trigger the "logged out" handler.
  const data = await api.post('/auth/login/', { email, password }, { auth: false });
  saveTokens(data.access, data.refresh);
  return data.user;
}

/**
 * Create a customer account; Django logs the new user in straight away.
 *
 * @param {{first_name: string, last_name?: string, email: string, password: string}} form
 * @returns {Promise<Object>} The new user.
 * @throws {ApiError} 400 with field messages, e.g. { email: ["...already exists."] }.
 */
export async function register(form) {
  const data = await api.post('/auth/register/', form, { auth: false });
  saveTokens(data.access, data.refresh);
  return data.user;
}

/**
 * Change the password of the logged-in user. Django logs out every other
 * device and sends new tokens for this one, which are kept.
 *
 * @param {string} currentPassword
 * @param {string} newPassword
 * @returns {Promise<string>} Django's "Password changed." message.
 * @throws {ApiError} 400 with field messages (wrong current password, weak new one).
 */
export async function changePassword(currentPassword, newPassword) {
  const data = await api.post('/auth/change-password/', { current_password: currentPassword, new_password: newPassword });
  saveTokens(data.access, data.refresh);
  return data.detail;
}

/**
 * Ask Django for a new access token with the saved refresh token.
 *
 * @returns {Promise<boolean>} true if new tokens were saved.
 */
export async function refreshTokens() {
  const refresh = getRefreshToken();
  if (!refresh) return false;
  try {
    const data = await api.post('/auth/refresh/', { refresh }, { auth: false });
    saveTokens(data.access, data.refresh || refresh);
    return true;
  } catch {
    return false;
  }
}

/**
 * Log out: forget the tokens here and tell Django to block the refresh token.
 *
 * @returns {Promise<void>}
 */
export async function logout() {
  const refresh = getRefreshToken();
  clearTokens();
  if (!refresh) return;
  try {
    await api.post('/auth/logout/', { refresh }, { auth: false });
  } catch {
    // Already logged out in this browser; nothing else to do.
  }
}

/**
 * Who is logged in, read from the token (for showing names and menus only;
 * Django checks the real user on every request).
 *
 * @returns {{id: number, email: string, name: string, isStaff: boolean}|null}
 */
export function currentUser() {
  const payload = decodePayload(getAccessToken()) || decodePayload(getRefreshToken());
  if (!payload) return null;
  return {
    id: payload.user_id,
    email: payload.email || '',
    name: payload.name || payload.email || '',
    isStaff: payload.is_staff === true,
  };
}
