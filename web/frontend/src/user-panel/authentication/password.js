// Forgot password and Reset password pages. Django checks the email, sends
// the link, checks the link and the password rules; these pages only ask.
import { Form } from '@shared/components/Form.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';

const LINK = 'font-medium text-accent-700 underline underline-offset-4';

/** The narrow card every password page uses. */
function page(title, intro, content) {
  return createEl('div', { class: 'mx-auto max-w-md' }, [
    createEl('h1', { class: 'text-3xl', text: title }),
    createEl('p', { class: 'mb-6 mt-2 text-ink-600', text: intro }),
    createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, content),
    createEl('p', { class: 'mt-4 text-sm text-ink-600' }, [createEl('a', { href: '#/login', class: LINK, text: 'Back to log in' })]),
  ]);
}

/** A green "done" message shown in place of a form. */
const done = (text) =>
  createEl('p', { role: 'status', class: 'flex items-start gap-2 font-medium text-success' }, [
    createEl('i', { class: 'bi bi-check-circle-fill mt-0.5', 'aria-hidden': 'true' }),
    createEl('span', { text }),
  ]);

/**
 * Draw the Forgot password page: email -> Django emails a reset link.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function renderForgot(container) {
  const box = createEl('div');
  box.append(
    Form({
      fields: [{ name: 'email', label: 'Email of your account', type: 'email', required: true, autocomplete: 'email' }],
      submitText: 'Send reset link',
      onSubmit: async (values) => {
        const answer = await api.post('/auth/password-reset/', values, { auth: false });
        box.replaceChildren(done(answer.detail));
      },
    }),
  );
  container.append(page('Forgot your password?', 'Enter your email. We send you a link to choose a new password.', box));
}

/**
 * Draw the Reset password page opened from the email link (#/reset-password?uid=..&token=..).
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context with the link's uid and token.
 * @returns {void}
 */
export function renderReset(container, ctx) {
  const { uid = '', token = '' } = ctx.query;
  const box = createEl('div');
  box.append(
    Form({
      fields: [
        { name: 'password', label: 'New password', type: 'password', required: true, autocomplete: 'new-password', helperText: 'At least 8 characters, not only numbers, not a common password.' },
      ],
      submitText: 'Save new password',
      onSubmit: async ({ password }) => {
        // A wrong or used link comes back as an error the form shows.
        const answer = await api.post('/auth/password-reset/confirm/', { uid, token, password }, { auth: false });
        box.replaceChildren(done(answer.detail), createEl('a', { href: '#/login', class: `${LINK} mt-4 inline-flex min-h-11 items-center`, text: 'Log in' }));
      },
    }),
  );
  container.append(page('Choose a new password', 'Pick a password you do not use anywhere else.', box));
}
