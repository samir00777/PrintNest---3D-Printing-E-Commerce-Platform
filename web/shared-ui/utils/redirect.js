// Safe "return-to" redirects for login pages (?next=#/orders).

// Only our own hash routes: "#/" + something that is not another "/",
// with no spaces or backslashes. This blocks "https://evil.com",
// "//evil.com", "javascript:..." and other tricks (open redirect).
const INTERNAL_ROUTE = /^#\/(?!\/)[^\s\\]*$/;

/**
 * Return `next` if it is a safe internal route, otherwise the fallback.
 * A `next` that points to a login page (#/login, #/admin/login) also falls
 * back, to avoid a loop.
 *
 * @param {*} next - Value from the ?next= query, e.g. "#/orders".
 * @param {string} fallback - Where to go instead, e.g. "#/orders".
 * @returns {string} A route that starts with "#/".
 */
export function safeNextRoute(next, fallback) {
  if (typeof next !== 'string' || !INTERNAL_ROUTE.test(next)) return fallback;
  if (/^#\/(?:[^?]*\/)?login(\?|$)/.test(next)) return fallback;
  return next;
}
