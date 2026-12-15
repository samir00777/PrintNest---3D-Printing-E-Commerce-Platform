// Tiny hash router (#/, #/shop, #/login?next=...) with route guards and a 404 page.
// Hash routes need no server setup: Vite (and any static host) always serves index.html.

/**
 * @typedef {Object} RouteContext
 * @property {string} path - Current path without "#", e.g. "/shop".
 * @property {Object<string, string>} query - Query values, e.g. { next: "#/orders" }.
 * @property {Object} router - The router, so pages can call router.navigate().
 * @property {() => boolean} isCurrent - false once the user has moved to another page
 *   (check it after an `await` before touching the page).
 * @property {(cleanup: () => void) => void} onLeave - Register a function that runs
 *   when the user leaves this page, e.g. to stop a timer the page started.
 */

/**
 * @typedef {Object} Route
 * @property {string} title - Page title, shown in the browser tab.
 * @property {(container: HTMLElement, ctx: RouteContext) => (void|Promise<void>)} render
 * @property {(ctx: RouteContext) => (boolean|string)} [guard] - Return true to allow,
 *   false to block, or a path to redirect to (e.g. "/login?next=...").
 * @property {Object} [meta] - Anything extra, e.g. { protected: true }.
 */

/** Split "#/shop?x=1" into { path: "/shop", query: { x: "1" } }. */
function parseHash(hash) {
  const raw = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  return { path, query: Object.fromEntries(new URLSearchParams(queryPart)) };
}

const MAX_REDIRECTS = 5;

/**
 * Create a hash router.
 *
 * @param {Object} options
 * @param {Object<string, Route>} options.routes - Keys are paths like "/" or "/shop".
 * @param {HTMLElement|((to: RouteContext & {route: Route|null}) => HTMLElement)} options.container -
 *   Where pages are drawn (usually <main>). Pass a function to pick it per
 *   page, e.g. when the shop and the admin use different layouts.
 * @param {(container: HTMLElement, ctx: RouteContext) => void} [options.notFound] -
 *   Draws the 404 page for unknown routes.
 * @param {(to: RouteContext & {route: Route}) => (boolean|string)} [options.beforeEach] -
 *   Runs before every page; same return values as a route guard.
 * @param {(to: RouteContext & {route: Route|null}) => void} [options.afterEach] -
 *   Runs after every page is drawn (e.g. to highlight the nav link).
 * @param {string} [options.appName='PrintNest'] - Added to every page title.
 * @returns {{start: Function, navigate: Function, getQuery: Function, getPath: Function, refresh: Function}}
 */
export function createRouter({ routes, container, notFound, beforeEach, afterEach, appName = 'PrintNest' }) {
  // Counts navigations, so a slow async page can tell it is no longer current.
  let navigationId = 0;
  let firstRender = true;
  // Cleanup functions the current page registered with ctx.onLeave().
  let leaveHandlers = [];

  /** Run (and forget) the cleanup functions of the page we are leaving. */
  function leaveCurrentPage() {
    const handlers = leaveHandlers;
    leaveHandlers = [];
    for (const handler of handlers) {
      try {
        handler();
      } catch (error) {
        console.error('Page cleanup failed:', error);
      }
    }
  }

  const router = {
    /**
     * Start listening for hash changes and draw the current page.
     *
     * @returns {void}
     */
    start() {
      window.addEventListener('hashchange', () => resolve());
      resolve();
    },

    /**
     * Go to a path, e.g. navigate('/shop') or navigate('#/login?next=%23%2Forders').
     *
     * @param {string} path
     * @param {Object} [options]
     * @param {boolean} [options.replace=false] - Replace the history entry
     *   (used for redirects, so "Back" doesn't bounce into the guard again).
     * @returns {void}
     */
    navigate(path, { replace = false } = {}) {
      const hash = path.startsWith('#') ? path : `#${path.startsWith('/') ? path : `/${path}`}`;
      if (hash === window.location.hash) {
        resolve(); // same page: hashchange won't fire, so draw it again ourselves
      } else if (replace) {
        window.history.replaceState(null, '', hash);
        resolve();
      } else {
        window.location.hash = hash;
      }
    },

    /**
     * @returns {Object<string, string>} The current query values, e.g. { next: "#/orders" }.
     */
    getQuery() {
      return parseHash(window.location.hash).query;
    },

    /**
     * @returns {string} The current path, e.g. "/shop".
     */
    getPath() {
      return parseHash(window.location.hash).path;
    },

    /**
     * Draw the current page again (e.g. after logout).
     *
     * @returns {void}
     */
    refresh() {
      resolve();
    },
  };

  function resolve(redirects = 0) {
    navigationId += 1;
    const myId = navigationId;
    const { path, query } = parseHash(window.location.hash);
    const route = routes[path] || null;
    const ctx = {
      path,
      query,
      router,
      isCurrent: () => myId === navigationId,
      onLeave: (cleanup) => leaveHandlers.push(cleanup),
    };

    if (route) {
      // Global guard first, then the route's own guard.
      for (const guard of [beforeEach, route.guard]) {
        if (!guard) continue;
        const result = guard({ ...ctx, route });
        if (result === true || result === undefined) continue;
        if (typeof result === 'string' && redirects < MAX_REDIRECTS) {
          const target = result.startsWith('#') ? result : `#${result}`;
          window.history.replaceState(null, '', target);
          resolve(redirects + 1);
        }
        return; // blocked (false), or redirected above
      }
    }

    // A new page is about to be drawn: let the old one clean up first.
    leaveCurrentPage();

    // The page's <main>: fixed, or chosen per page (shop layout vs admin layout).
    const outlet = typeof container === 'function' ? container({ ...ctx, route }) : container;
    outlet.replaceChildren();
    document.title = route ? `${route.title} · ${appName}` : `Page not found · ${appName}`;

    let rendering;
    try {
      rendering = route ? route.render(outlet, ctx) : (notFound || defaultNotFound)(outlet, ctx);
    } catch (error) {
      rendering = Promise.reject(error);
    }

    // Catch async page errors too, so nothing becomes an unhandled promise error.
    Promise.resolve(rendering).catch((error) => {
      console.error('Page failed to render:', error);
      if (myId === navigationId) {
        outlet.replaceChildren(textBlock('Something went wrong', 'This page could not be shown. Please try again.'));
      }
    });

    if (!firstRender) {
      // Move focus to the new page so keyboard and screen-reader users start there.
      window.scrollTo?.(0, 0);
      if (!outlet.hasAttribute('tabindex')) outlet.setAttribute('tabindex', '-1');
      outlet.focus({ preventScroll: true });
    }
    firstRender = false;

    afterEach?.({ ...ctx, route });
  }

  return router;
}

function textBlock(title, message) {
  const box = document.createElement('div');
  box.className = 'py-16 text-center';
  const h = document.createElement('h1');
  h.className = 'text-2xl';
  h.textContent = title;
  const p = document.createElement('p');
  p.className = 'mt-2 text-ink-600';
  p.textContent = message;
  box.append(h, p);
  return box;
}

function defaultNotFound(container) {
  container.append(textBlock('Page not found', "We couldn't find that page."));
}
