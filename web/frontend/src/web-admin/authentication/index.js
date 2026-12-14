// Staff login page: email + password form, and dev-only login buttons
// until the real login API is built.
import { Button } from '@shared/components/Button.js';
import { Form } from '@shared/components/Form.js';
import { createEl } from '@shared/utils/dom.js';
import { saveTokens } from '@shared/utils/jwt.js';
import { safeNextRoute } from '@shared/utils/redirect.js';
import { DEFAULT_AFTER_LOGIN } from '../common/admin-guard.js';

/**
 * Draw the staff login page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Route context; `ctx.query.next` is the page to return to,
 *   `ctx.query.reason === 'staff'` means a non-staff account was blocked.
 * @returns {void}
 */
export function render(container, ctx) {
  // Return-to-action: go back to the page the admin wanted, if it is safe.
  const goToNext = () => ctx.router.navigate(safeNextRoute(ctx.query.next, DEFAULT_AFTER_LOGIN), { replace: true });

  const extraActions = [];

  if (import.meta.env.DEV) {
    // TODO(week-2): replace with POST /api/auth/login and remove these buttons.
    const devLogin = (payload) => async () => {
      // Loaded only in dev, so the fake-token code never ships.
      const { createDevToken } = await import('@shared/utils/dev-token.js');
      saveTokens(createDevToken(payload));
      goToNext();
    };
    extraActions.push(
      Button({
        label: 'Dev login',
        icon: 'tools',
        variant: 'secondary',
        className: 'w-full sm:w-auto',
        onClick: devLogin({ user_id: 99, username: 'dev-admin', name: 'Dev Admin', is_staff: true }),
      }),
      Button({
        label: 'Dev login as customer',
        icon: 'person',
        variant: 'ghost',
        className: 'w-full sm:w-auto',
        // A non-staff token, to check that the admin guard blocks it.
        onClick: devLogin({ user_id: 1, username: 'dev-customer', name: 'Dev Customer', is_staff: false }),
      }),
    );
  }

  const form = Form({
    fields: [
      { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'username' },
      { name: 'password', label: 'Password', type: 'password', required: true, minLength: 8, autocomplete: 'current-password' },
    ],
    submitText: 'Log in',
    extraActions,
    onSubmit: async () => {
      // TODO(week-2): replace with POST /api/auth/login, then saveTokens() and goToNext().
      throw new Error('Login is not available yet. It arrives in the next update.');
    },
  });

  container.append(
    createEl('div', { class: 'mx-auto max-w-md py-8 sm:py-16' }, [
      createEl('p', { class: 'flex items-center gap-2 font-heading text-xl font-bold text-ink-900' }, [
        createEl('i', { class: 'bi bi-box-seam text-brand-500', 'aria-hidden': 'true' }),
        'PrintNest',
        createEl('span', { class: 'rounded-full bg-brand-50 px-2 py-0.5 font-sans text-xs font-semibold text-brand-700', text: 'Admin' }),
      ]),
      // The admin Topbar (which normally holds the <h1>) is hidden on this page.
      createEl('h1', { class: 'mt-6 text-3xl', text: 'Staff login' }),
      createEl('p', { class: 'mb-6 mt-2 text-ink-600', text: 'For PrintNest staff only.' }),
      ctx.query.reason === 'staff' &&
        createEl('p', { role: 'alert', class: 'mb-4 rounded-btn border border-danger bg-white px-3 py-2 text-sm font-medium text-danger' }, [
          "This account doesn't have staff access. Log in with a staff account.",
        ]),
      createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, form),
    ]),
  );
}
