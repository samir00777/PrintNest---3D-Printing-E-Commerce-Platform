// API status badge: shows whether the PrintNest API works from this page,
// keeps checking (so starting or stopping the backend shows up by itself)
// and, during development, explains how to fix each problem.
import { API_BASE_URL } from '../utils/api.js';
import { API_STATE, watchApiStatus } from '../utils/api-status.js';
import { createEl } from '../utils/dom.js';

const BADGE_BASE = 'inline-flex min-h-8 items-center gap-2 rounded-full border bg-white px-3 py-1 text-sm font-medium';
const NEUTRAL = 'border-line text-ink-600';
const GOOD = 'border-success text-success';
const BAD = 'border-danger text-danger';
const FIX_SETUP = 'border-warning text-warning';

// Fix hints mention commands and addresses, so they are shown in development only.
const SHOW_HINTS = Boolean(import.meta.env?.DEV);

/** What to show for each state: icon, short text, colours and a fix hint. */
const VIEWS = {
  loading: { icon: 'arrow-repeat animate-spin', text: 'Checking API…', classes: NEUTRAL, hint: () => '' },
  [API_STATE.ONLINE]: { icon: 'check-circle-fill', text: 'API online', classes: GOOD, hint: () => '' },
  [API_STATE.OFFLINE]: {
    icon: 'x-circle-fill',
    text: 'API offline',
    classes: BAD,
    hint: () => `Nothing answers at ${API_BASE_URL}. Start the backend (.venv\\Scripts\\python run.py). This badge updates by itself.`,
  },
  [API_STATE.WRONG_SERVER]: {
    icon: 'exclamation-triangle-fill',
    text: 'Wrong server on the API port',
    classes: FIX_SETUP,
    hint: () =>
      `Another program, not PrintNest, answers at ${API_BASE_URL} (often another project's runserver). ` +
      'Stop it with Ctrl+C in its terminal, then start the PrintNest backend.',
  },
  [API_STATE.CORS]: {
    icon: 'shield-exclamation',
    text: 'API blocked for this address',
    classes: FIX_SETUP,
    hint: () => `Add ${window.location.origin} to CORS_ALLOWED_ORIGINS in .env, then restart the backend.`,
  },
  [API_STATE.ERROR]: {
    icon: 'bug-fill',
    text: 'API error',
    classes: BAD,
    hint: (status) => `The backend answered with error ${status}. Read the error in the backend terminal.`,
  },
  [API_STATE.TIMEOUT]: {
    icon: 'hourglass-split',
    text: 'API not answering',
    classes: FIX_SETUP,
    hint: () => 'The backend did not answer within 5 seconds. Is it stuck or paused? Restart it.',
  },
};

/**
 * Create the API status badge. It checks the backend straight away and then
 * keeps checking until `stop()` is called.
 *
 * @returns {HTMLDivElement & {stop: () => void}} The badge. Call `stop()` when the
 *   page closes, e.g. `ctx.onLeave(badge.stop)`.
 */
export function ApiStatusBadge() {
  const icon = createEl('i', { 'aria-hidden': 'true' });
  const label = createEl('span');
  const pill = createEl('span', {}, [icon, label]);
  const hint = createEl('p', { class: 'w-full max-w-xl text-sm text-ink-600' });
  // role="status" makes screen readers announce the change when a check finishes.
  const status = createEl('div', { role: 'status', class: 'flex flex-col items-start gap-2' }, [pill, hint]);

  const retry = createEl('button', {
    type: 'button',
    class: 'hidden min-h-11 rounded-btn px-3 text-sm font-medium text-accent-700 underline underline-offset-4 hover:bg-brand-50',
    text: 'Check again',
  });

  let shown = ''; // what is on screen now, so an unchanged result is not re-announced

  const show = (state, httpStatus) => {
    const key = `${state}:${httpStatus ?? ''}`;
    if (key === shown) return;
    shown = key;
    const view = VIEWS[state];
    pill.className = `${BADGE_BASE} ${view.classes}`;
    icon.className = `bi bi-${view.icon}`;
    label.textContent = view.text;
    hint.textContent = SHOW_HINTS ? view.hint(httpStatus) : '';
    hint.hidden = !hint.textContent;
    retry.classList.toggle('hidden', state === 'loading' || state === API_STATE.ONLINE);
  };

  show('loading');
  const watcher = watchApiStatus((result) => show(result.state, result.status));

  retry.addEventListener('click', () => {
    show('loading');
    watcher.checkNow();
  });

  const wrapper = createEl('div', { class: 'flex flex-wrap items-start gap-2' }, [status, retry]);
  wrapper.stop = () => watcher.stop();
  return wrapper;
}
