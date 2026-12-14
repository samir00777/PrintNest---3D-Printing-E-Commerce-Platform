// Login guard for the admin pages (#/admin/...): protected pages need a valid
// (not expired) token whose payload says is_staff === true.
import { decodePayload, isLoggedIn } from '@shared/utils/jwt.js';
import { safeNextRoute } from '@shared/utils/redirect.js';

/** Where to go after login when there is no (safe) ?next= value. */
export const DEFAULT_AFTER_LOGIN = '#/admin/dashboard';

/**
 * true if there is an unexpired token that belongs to a staff member.
 * Only for showing pages: the backend must still check staff rights on every API call.
 *
 * @returns {boolean}
 */
export function isStaffLoggedIn() {
  return isLoggedIn() && decodePayload()?.is_staff === true;
}

/**
 * Build the login URL that remembers the page the user wanted.
 *
 * @param {string} wantedHash - e.g. "#/admin/products".
 * @param {boolean} [notStaff=false] - Add reason=staff so the login page can explain.
 * @returns {string} e.g. "/admin/login?next=%23%2Fadmin%2Fproducts".
 */
export function loginPathFor(wantedHash, notStaff = false) {
  return `/admin/login?next=${encodeURIComponent(wantedHash)}${notStaff ? '&reason=staff' : ''}`;
}

/**
 * Router `beforeEach` guard.
 * - Protected page without a staff token → login with ?next= (and reason=staff
 *   when someone is logged in but is not staff).
 * - Login page with a staff token → skip it and go to ?next= (or the dashboard).
 *
 * @param {Object} to - Route context from the router ({ path, query, route }).
 * @returns {true|string} true to allow, or a path to redirect to.
 */
export function adminGuard(to) {
  const staff = isStaffLoggedIn();

  if (to.route.meta?.protected && !staff) {
    return loginPathFor(window.location.hash || `#${to.path}`, isLoggedIn());
  }
  if (to.path === '/admin/login' && staff) {
    return safeNextRoute(to.query.next, DEFAULT_AFTER_LOGIN);
  }
  return true;
}
