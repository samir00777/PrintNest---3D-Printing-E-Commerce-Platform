// API status badge: calls GET /api/health and shows "Checking…",
// "API online" or "API offline – start the backend".
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';

const BADGE_BASE = 'inline-flex min-h-8 items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium';

const STATES = {
  loading: { icon: 'arrow-repeat animate-spin', text: 'Checking…', classes: 'border-line bg-white text-ink-600' },
  online: { icon: 'check-circle-fill', text: 'API online', classes: 'border-success bg-white text-success' },
  offline: { icon: 'x-circle-fill', text: 'API offline – start the backend', classes: 'border-danger bg-white text-danger' },
};

/**
 * Create the API status badge. It checks the backend straight away.
 *
 * @returns {HTMLDivElement} The badge wrapper.
 */
export function ApiStatusBadge() {
  const icon = createEl('i', { 'aria-hidden': 'true' });
  const label = createEl('span');
  // role="status" makes screen readers announce the change when the check finishes.
  const badge = createEl('span', { role: 'status' }, [icon, label]);

  const retry = createEl('button', {
    type: 'button',
    class: 'hidden min-h-11 rounded-btn px-3 text-sm font-medium text-accent-700 underline underline-offset-4 hover:bg-brand-50',
    text: 'Try again',
  });

  const show = (state) => {
    const { icon: iconName, text, classes } = STATES[state];
    badge.className = `${BADGE_BASE} ${classes}`;
    icon.className = `bi bi-${iconName}`;
    label.textContent = text;
    retry.classList.toggle('hidden', state !== 'offline');
  };

  const check = async () => {
    show('loading');
    try {
      const data = await api.get('/health');
      show(data?.status === 'ok' ? 'online' : 'offline');
    } catch {
      // ApiError (backend stopped, timeout, 5xx): the badge itself is the message.
      show('offline');
    }
  };

  retry.addEventListener('click', check);
  check();

  return createEl('div', { class: 'flex flex-wrap items-center gap-2' }, [badge, retry]);
}
