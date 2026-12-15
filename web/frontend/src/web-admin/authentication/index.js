// Staff login page: Django checks email + password (POST /api/auth/login/)
// and says whether the account is staff.
import { Form } from '@shared/components/Form.js';
import { login, logout } from '@shared/utils/auth.js';
import { createEl } from '@shared/utils/dom.js';
import { safeNextRoute } from '@shared/utils/redirect.js';
import { DEFAULT_AFTER_LOGIN } from '../common/admin-guard.js';

const NOT_STAFF = "This account doesn't have staff access. Log in with a staff account.";

/**
 * Draw the staff login page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Route context; `ctx.query.next` is the page to return to,
 *   `ctx.query.reason === 'staff'` means a non-staff account was blocked.
 * @returns {void}
 */
export function render(container, ctx) {
  const form = Form({
    fields: [
      { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'username' },
      { name: 'password', label: 'Password', type: 'password', required: true, autocomplete: 'current-password' },
    ],
    submitText: 'Log in',
    onSubmit: async ({ email, password }) => {
      const user = await login(email, password);
      if (!user.is_staff) {
        // Right password, but a customer account: don't stay logged in here.
        await logout();
        throw new Error(NOT_STAFF);
      }
      ctx.router.navigate(safeNextRoute(ctx.query.next, DEFAULT_AFTER_LOGIN), { replace: true });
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
      createEl('p', { class: 'mb-6 mt-2 text-ink-600' }, [
        'For PrintNest staff only. Make a staff account with ',
        createEl('code', { class: 'font-mono text-sm', text: 'manage.py createsuperuser' }),
        '.',
      ]),
      ctx.query.reason === 'staff' &&
        createEl('p', { role: 'alert', class: 'mb-4 rounded-btn border border-danger bg-white px-3 py-2 text-sm font-medium text-danger', text: NOT_STAFF }),
      createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, form),
    ]),
  );
}
