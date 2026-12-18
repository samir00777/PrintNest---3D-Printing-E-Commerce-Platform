// Create an account page: Django checks the form and the password rules
// (POST /api/auth/register/) and logs the new customer in.
import { Form } from '@shared/components/Form.js';
import { register } from '@shared/utils/auth.js';
import { createEl } from '@shared/utils/dom.js';
import { safeNextRoute } from '@shared/utils/redirect.js';
import { DEFAULT_AFTER_LOGIN } from '../common/auth-guard.js';
import { LoginArt } from './login-art.js';

/**
 * Draw the Create an account page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Route context; `ctx.query.next` is the page to go to afterwards.
 * @returns {void}
 */
export function render(container, ctx) {
  const next = safeNextRoute(ctx.query.next, DEFAULT_AFTER_LOGIN);

  const form = Form({
    fields: [
      { name: 'first_name', label: 'First name', required: true, autocomplete: 'given-name' },
      { name: 'last_name', label: 'Last name', autocomplete: 'family-name', helperText: 'Optional.' },
      { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email' },
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        required: true,
        minLength: 8,
        autocomplete: 'new-password',
        helperText: 'At least 8 characters, not only numbers, not a common password.',
      },
    ],
    submitText: 'Create account',
    onSubmit: async (values) => {
      // Django's answers (e.g. "already exists", "too common") show under the fields.
      await register(values);
      ctx.router.navigate(next, { replace: true });
    },
  });

  container.append(
    createEl('div', { class: 'mx-auto grid max-w-5xl items-stretch gap-10 lg:grid-cols-2' }, [
      LoginArt(),
      createEl('div', { class: 'mx-auto w-full max-w-md lg:py-6' }, [
        createEl('h1', { class: 'text-3xl', text: 'Create an account' }),
        createEl('p', { class: 'mb-6 mt-2 text-ink-600', text: 'Order prints, follow custom requests and see your history.' }),
        createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, form),
        createEl('p', { class: 'mt-4 text-sm text-ink-600' }, [
          'Already have an account? ',
          createEl('a', {
            href: `#/login?next=${encodeURIComponent(next)}`,
            class: 'font-medium text-accent-700 underline underline-offset-4',
            text: 'Log in',
          }),
        ]),
      ]),
    ]),
  );
}
