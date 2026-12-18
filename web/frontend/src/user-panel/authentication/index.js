// Customer login page: email + password are checked by Django
// (POST /api/auth/login/), which sends back the login tokens.
import { Form } from '@shared/components/Form.js';
import { login } from '@shared/utils/auth.js';
import { createEl } from '@shared/utils/dom.js';
import { safeNextRoute } from '@shared/utils/redirect.js';
import { DEFAULT_AFTER_LOGIN } from '../common/auth-guard.js';
import { LoginArt } from './login-art.js';

/**
 * Draw the login page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Route context; `ctx.query.next` is the page to return to.
 * @returns {void}
 */
export function render(container, ctx) {
  // Return-to-action: go back to the page the user wanted, if it is safe.
  const next = safeNextRoute(ctx.query.next, DEFAULT_AFTER_LOGIN);

  const form = Form({
    fields: [
      { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email' },
      { name: 'password', label: 'Password', type: 'password', required: true, autocomplete: 'current-password' },
    ],
    submitText: 'Log in',
    onSubmit: async ({ email, password }) => {
      // A wrong password throws "Wrong email or password." and the form shows it.
      await login(email, password);
      ctx.router.navigate(next, { replace: true });
    },
  });

  container.append(
    createEl('div', { class: 'mx-auto grid max-w-5xl items-stretch gap-10 lg:grid-cols-2' }, [
      LoginArt(),
      createEl('div', { class: 'mx-auto w-full max-w-md lg:py-6' }, [
        createEl('h1', { class: 'text-3xl', text: 'Log in' }),
        createEl('p', { class: 'mb-6 mt-2 text-ink-600', text: 'See your orders, follow custom prints and manage your account.' }),
        createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, form),
        createEl('p', { class: 'mt-4 text-sm' }, [
          createEl('a', { href: '#/forgot-password', class: 'font-medium text-accent-700 underline underline-offset-4', text: 'Forgot your password?' }),
        ]),
        createEl('p', { class: 'mt-2 text-sm text-ink-600' }, [
          'New to PrintNest? ',
          createEl('a', {
            href: `#/register?next=${encodeURIComponent(next)}`,
            class: 'font-medium text-accent-700 underline underline-offset-4',
            text: 'Create an account',
          }),
        ]),
      ]),
    ]),
  );
}
