// Checks whether the PrintNest API can be used from this page, explains why
// not (off, wrong program on the port, CORS, server error, too slow) and
// keeps checking, so the page notices when the backend is started or stopped.
import { API_BASE_URL, ApiError, request } from './api.js';

/** Every result checkApiStatus() can give. */
export const API_STATE = Object.freeze({
  ONLINE: 'online', // PrintNest API answers and allows this page
  OFFLINE: 'offline', // nothing answers at the API address
  WRONG_SERVER: 'wrong-server', // another program answers on that port
  CORS: 'cors', // PrintNest answers, but this page's address is not allowed
  ERROR: 'error', // PrintNest answered with a server error (5xx)
  TIMEOUT: 'timeout', // something is there but did not answer in time
});

/** Must match SERVICE_NAME in backend/config/views.py. */
const SERVICE_NAME = 'printnest-api';
const CHECK_TIMEOUT_MS = 5_000;

/**
 * Is anything listening at the API address? A "no-cors" request succeeds
 * even when the browser is not allowed to read the answer.
 */
async function somethingAnswers(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  try {
    await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: controller.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Check the API once.
 *
 * @returns {Promise<{state: string, status?: number}>} `state` is one of API_STATE;
 *   `status` is the HTTP status for ERROR / WRONG_SERVER answers.
 */
export async function checkApiStatus() {
  try {
    // auth: false -> no token, so the check never logs anyone out.
    const data = await request('GET', '/health', { timeout: CHECK_TIMEOUT_MS, auth: false });
    if (data?.service !== SERVICE_NAME || data?.status !== 'ok') return { state: API_STATE.WRONG_SERVER };
    return { state: data.cors_ok === false ? API_STATE.CORS : API_STATE.ONLINE };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.code === 'TIMEOUT') return { state: API_STATE.TIMEOUT };
    if (error.code === 'NETWORK') {
      // The PrintNest health answer can be read from ANY page. So if the
      // browser could not read it but something does answer, that something
      // is another program (for example another Django project on port 8000).
      const answers = await somethingAnswers(`${API_BASE_URL}/health`);
      return { state: answers ? API_STATE.WRONG_SERVER : API_STATE.OFFLINE };
    }
    if (error.status >= 500) return { state: API_STATE.ERROR, status: error.status };
    // 404 etc.: PrintNest always has /health, so this is some other server.
    return { state: API_STATE.WRONG_SERVER, status: error.status };
  }
}

/**
 * Check the API now and then keep checking: every `offlineEvery` ms while it
 * does not work (to notice the backend starting) and every `onlineEvery` ms
 * while it works (to notice it stopping). Pauses while the browser tab is
 * hidden and checks again as soon as it is visible.
 *
 * @param {(result: {state: string, status?: number}) => void} onResult - Called after every check.
 * @param {Object} [options]
 * @param {number} [options.onlineEvery=15000]
 * @param {number} [options.offlineEvery=4000]
 * @returns {{checkNow: () => Promise<void>, stop: () => void}} `stop` ends all checks
 *   (call it when the page that shows the status is closed).
 */
export function watchApiStatus(onResult, { onlineEvery = 15_000, offlineEvery = 4_000 } = {}) {
  let timer = null;
  let stopped = false;
  let checking = null; // the check that is running now, so two never overlap

  const checkNow = () => {
    if (stopped) return Promise.resolve();
    if (checking) return checking;
    clearTimeout(timer);
    checking = checkApiStatus()
      .catch(() => ({ state: API_STATE.OFFLINE })) // never let the loop die
      .then((result) => {
        checking = null;
        if (stopped) return;
        onResult(result);
        timer = setTimeout(nextTick, result.state === API_STATE.ONLINE ? onlineEvery : offlineEvery);
      });
    return checking;
  };

  // While the tab is hidden, skip the check; becoming visible checks again.
  const nextTick = () => {
    if (!document.hidden) checkNow();
  };
  const onVisible = () => {
    if (!document.hidden) checkNow();
  };

  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', checkNow); // the computer's network came back
  checkNow();

  return {
    checkNow,
    stop() {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', checkNow);
    },
  };
}
