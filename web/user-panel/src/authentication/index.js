// Customer login page: email + password form, and a "Dev login" button that
// only exists in development until the real login API is built.
import { Button } from '@shared/components/Button.js';
import { Form } from '@shared/components/Form.js';
import { createEl } from '@shared/utils/dom.js';
import { saveTokens } from '@shared/utils/jwt.js';
import { safeNextRoute } from '@shared/utils/redirect.js';
import { DEFAULT_AFTER_LOGIN } from '../common/auth-guard.js';

/**
 * Draw the login page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Route context; `ctx.query.next` is the page to return to.
 * @returns {void}
 */
export function render(container, ctx) {
  // Return-to-action: go back to the page the user wanted, if it is safe.
  const goToNext = () => ctx.router.navigate(safeNextRoute(ctx.query.next, DEFAULT_AFTER_LOGIN), { replace: true });

  const extraActions = [];

  if (import.meta.env.DEV) {
    // TODO(week-2): replace with POST /api/auth/login and remove this button.
    extraActions.push(
      Button({
        label: 'Dev login',
        icon: 'tools',
        variant: 'secondary',
        className: 'w-full sm:w-auto',
        onClick: async () => {
          // Loaded only in dev, so the fake-token code never ships.
          const { createDevToken } = await import('@shared/utils/dev-token.js');
          saveTokens(createDevToken({ user_id: 1, username: 'dev-customer', name: 'Dev Customer', is_staff: false }));
          goToNext();
        },
      }),
    );
  }

  const form = Form({
    fields: [
      { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email' },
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
    createEl('div', { class: 'mx-auto max-w-md' }, [
      createEl('h1', { class: 'text-3xl', text: 'Log in' }),
      createEl('p', { class: 'mb-6 mt-2 text-ink-600', text: 'See your orders, write reviews and manage your account.' }),
      createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, form),
      createEl('p', { class: 'mt-4 text-sm text-ink-600' }, [
        'New to PrintNest? ',
        createEl('a', { href: '#/register', class: 'font-medium text-accent-700 underline underline-offset-4', text: 'Create an account' }),
      ]),
    ]),
  );
}
