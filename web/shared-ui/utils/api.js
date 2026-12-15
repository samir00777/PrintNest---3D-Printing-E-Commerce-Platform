// Small fetch wrapper for the PrintNest Django API: JSON in and out, Bearer
// token (renewed once when it has expired), 10-second timeout and friendly
// ApiError messages.

// VITE_API_BASE_URL comes from the .env file in the project root (see .env.example).
/** The API address every request goes to, e.g. "http://127.0.0.1:8000/api". */
export const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');

const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Error thrown for any failed request. `status` is 0 when the server was not
 * reached; then `code` says why: "NETWORK" (no connection) or "TIMEOUT".
 */
export class ApiError extends Error {
  /**
   * @param {number} status - HTTP status code, or 0 for network errors and timeouts.
   * @param {string} message - Friendly message that is safe to show to users.
   * @param {*} [data=null] - Parsed response body, if there was one.
   * @param {('NETWORK'|'TIMEOUT'|null)} [code=null] - Why the server was not reached.
   */
  constructor(status, message, data = null, code = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.code = code;
  }
}

// Set once per app with configureApi(); module-scoped, not global.
const settings = {
  getToken: () => null,
  refreshToken: null,
  onUnauthorized: null,
};

/**
 * Connect the API helper to the app (call once in main.js).
 *
 * @param {Object} options
 * @param {() => (string|null)} [options.getToken] - Returns the access token, if any.
 * @param {() => Promise<boolean>} [options.refreshToken] - Gets a new access token
 *   from Django; resolves true if it worked. Tried once when a request gets a 401.
 * @param {(error: ApiError) => void} [options.onUnauthorized] - Called when a 401
 *   can't be fixed by a refresh, e.g. to clear tokens and go to the login page.
 * @returns {void}
 */
export function configureApi({ getToken, refreshToken, onUnauthorized } = {}) {
  if (getToken) settings.getToken = getToken;
  if (refreshToken) settings.refreshToken = refreshToken;
  if (onUnauthorized) settings.onUnauthorized = onUnauthorized;
}

// Several requests can get a 401 at the same time; they share one refresh.
let refreshing = null;

function refreshOnce() {
  if (!settings.refreshToken) return Promise.resolve(false);
  if (!refreshing) {
    refreshing = settings
      .refreshToken()
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

/**
 * Pick a readable message from a Django / DRF error body: "detail", or the
 * field messages Django sent, e.g. { items: ["Only 5 left of Vase."] }.
 */
function messageFrom(data, status) {
  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string') return data.detail;
    if (typeof data.message === 'string') return data.message;
    const messages = Object.values(data)
      .flat()
      .filter((value) => typeof value === 'string');
    if (messages.length) return messages.join(' ');
  }
  if (status >= 500) return 'The server had a problem. Please try again later.';
  return `Request failed (${status}).`;
}

async function readBody(response) {
  if (response.status === 204) return null;
  const type = response.headers.get('content-type') || '';
  if (type.includes('application/json')) return response.json();
  const text = await response.text();
  return text || null;
}

/** One fetch: build the request, wait for the answer, throw ApiError on failure. */
async function send(method, path, { body, timeout, auth }) {
  const headers = { Accept: 'application/json' };
  // FormData (file uploads) sets its own Content-Type with the boundary.
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  const token = auth ? settings.getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
      method,
      headers,
      body: body === undefined || isForm ? body : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new ApiError(0, 'The server took too long to answer. Please try again.', null, 'TIMEOUT');
    }
    // fetch() only throws like this when the server can't be reached at all.
    throw new ApiError(0, "Can't reach the server", null, 'NETWORK');
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try {
    data = await readBody(response);
  } catch {
    data = null; // a broken body should not hide the real status code
  }

  if (!response.ok) throw new ApiError(response.status, messageFrom(data, response.status), data);
  return data;
}

/**
 * Send a request to the API.
 *
 * On a 401 (expired login) it asks Django for a new token once and repeats
 * the request. If that fails, the app is told (onUnauthorized) and the
 * request is tried once more without a token, so public data still loads.
 *
 * @param {string} method - "GET", "POST", "PUT", "PATCH" or "DELETE".
 * @param {string} path - Path after the base URL, e.g. "/health".
 * @param {Object} [options]
 * @param {*} [options.body] - Sent as JSON, or as-is when it is a FormData (file upload).
 * @param {number} [options.timeout=10000] - Milliseconds before giving up.
 * @param {boolean} [options.auth=true] - Send the login token (false for public
 *   checks like /health and for the login calls themselves, so a wrong
 *   password or a stale token can never log the user out).
 * @returns {Promise<*>} The parsed JSON response (null for 204 No Content).
 * @throws {ApiError} On a non-2xx response, a network error or a timeout.
 */
export async function request(method, path, { body, timeout = DEFAULT_TIMEOUT_MS, auth = true } = {}) {
  try {
    return await send(method, path, { body, timeout, auth });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || !auth || !settings.getToken()) throw error;

    if (await refreshOnce()) return send(method, path, { body, timeout, auth });

    settings.onUnauthorized?.(error);
    // The app has logged out: try again as a visitor (works for public data).
    if (!settings.getToken()) return send(method, path, { body, timeout, auth: false });
    throw error;
  }
}

/**
 * API shortcuts, e.g. `await api.get('/health')` or `await api.post('/orders/', order)`.
 * Each returns a Promise of the parsed JSON and throws ApiError on failure.
 */
export const api = {
  /** @param {string} path @returns {Promise<*>} */
  get: (path, options) => request('GET', path, options),
  /** @param {string} path @param {*} body @returns {Promise<*>} */
  post: (path, body, options) => request('POST', path, { ...options, body }),
  /** @param {string} path @param {*} body @returns {Promise<*>} */
  put: (path, body, options) => request('PUT', path, { ...options, body }),
  /** @param {string} path @param {*} body @returns {Promise<*>} */
  patch: (path, body, options) => request('PATCH', path, { ...options, body }),
  /** @param {string} path @returns {Promise<*>} */
  delete: (path, options) => request('DELETE', path, options),
};
