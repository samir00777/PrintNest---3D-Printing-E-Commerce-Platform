// My account page: the profile Django keeps (GET / PATCH /api/auth/me/).
import { Form } from '@shared/components/Form.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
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
    return createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, [
      createEl('dl', { class: 'mb-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm' }, [
        createEl('dt', { class: 'text-ink-600', text: 'Email' }),
        createEl('dd', { class: 'font-medium text-ink-900', text: me.email }),
        createEl('dt', { class: 'text-ink-600', text: 'Member since' }),
        createEl('dd', { class: 'text-ink-900', text: formatDate(me.date_joined) }),
      ]),
      form,
      saved,
    ]);
  });
}
