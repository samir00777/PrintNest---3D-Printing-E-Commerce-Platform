// My account page: the profile Django keeps (GET / PATCH /api/auth/me/)
// and Change password (Django checks the current one and the rules).
import { Form } from '@shared/components/Form.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { changePassword } from '@shared/utils/auth.js';
import { createEl } from '@shared/utils/dom.js';
import { formatDate } from '@shared/utils/format.js';

/**
 * Draw the My account page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const body = createEl('div', { class: 'max-w-xl' });
  container.append(createEl('h1', { class: 'mb-6 text-3xl', text: 'My account' }), body);

  loadInto(body, ctx, () => api.get('/auth/me/'), (me) => {
    const saved = createEl('p', { role: 'status', class: 'mt-4 text-sm font-medium text-success' });
    const form = Form({
      fields: [
        { name: 'first_name', label: 'First name', required: true, autocomplete: 'given-name', value: me.first_name },
        { name: 'last_name', label: 'Last name', autocomplete: 'family-name', value: me.last_name },
      ],
      submitText: 'Save',
      onSubmit: async (values) => {
        saved.textContent = '';
        await api.patch('/auth/me/', values);
        saved.textContent = 'Saved.';
      },
    });
    const passwordSaved = createEl('p', { role: 'status', class: 'mt-4 text-sm font-medium text-success' });
    const passwordForm = Form({
      fields: [
        { name: 'current_password', label: 'Current password', type: 'password', required: true, autocomplete: 'current-password' },
        { name: 'new_password', label: 'New password', type: 'password', required: true, autocomplete: 'new-password', helperText: 'At least 8 characters, not only numbers, not a common password.' },
      ],
      submitText: 'Change password',
      onSubmit: async (values) => {
        passwordSaved.textContent = '';
        passwordSaved.textContent = `${await changePassword(values.current_password, values.new_password)} Other devices are logged out.`;
        // Don't leave the passwords in the boxes.
        passwordForm.querySelectorAll('input[type=password]').forEach((input) => {
          input.value = '';
        });
      },
    });
    const passwordCard = createEl('section', { 'aria-labelledby': 'password-title', class: 'mt-6 rounded-card bg-white p-6 shadow-soft' }, [
      createEl('h2', { id: 'password-title', class: 'mb-4 text-xl', text: 'Change password' }),
      passwordForm,
      passwordSaved,
    ]);
    const profileCard = createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, [
      createEl('dl', { class: 'mb-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm' }, [
        createEl('dt', { class: 'text-ink-600', text: 'Email' }),
        createEl('dd', { class: 'font-medium text-ink-900', text: me.email }),
        createEl('dt', { class: 'text-ink-600', text: 'Member since' }),
        createEl('dd', { class: 'text-ink-900', text: formatDate(me.date_joined) }),
      ]),
      form,
      saved,
    ]);
    return [profileCard, passwordCard];
  });
}
