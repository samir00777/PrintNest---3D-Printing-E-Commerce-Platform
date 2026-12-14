// Login guard for the user panel: protected pages need a valid (not expired)
// token; otherwise we send the user to #/login?next=<the page they wanted>.
import { isLoggedIn } from '@shared/utils/jwt.js';
import { safeNextRoute } from '@shared/utils/redirect.js';

/** Where to go after login when there is no (safe) ?next= value. */
export const DEFAULT_AFTER_LOGIN = '#/orders';

/**
 * Build the login URL that remembers the page the user wanted.
 *
 * @param {string} wantedHash - e.g. "#/orders?page=2".
 * @returns {string} e.g. "/login?next=%23%2Forders%3Fpage%3D2".
 */
export function loginPathFor(wantedHash) {
  return `/login?next=${encodeURIComponent(wantedHash)}`;
}

/**
 * Router `beforeEach` guard.
 * - Protected page + not logged in → redirect to login with ?next=.
 * - Login page + already logged in → skip it and go to ?next= (or orders).
 *
 * The token is only checked in the browser for showing pages; the backend
 * still checks it on every API call.
 *
 * @param {Object} to - Route context from the router ({ path, query, route }).
 * @returns {true|string} true to allow, or a path to redirect to.
 */
export function authGuard(to) {
  const loggedIn = isLoggedIn();

  if (to.route.meta?.protected && !loggedIn) {
    return loginPathFor(window.location.hash || `#${to.path}`);
  }
  if (to.path === '/login' && loggedIn) {
    return safeNextRoute(to.query.next, DEFAULT_AFTER_LOGIN);
  }
  return true;
}
