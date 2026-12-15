// Admin Store settings page: loaded from and saved in Django
// (GET / PATCH /api/content/settings/).
import { Form } from '@shared/components/Form.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the Store settings page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const body = createEl('div', { class: 'max-w-xl' });
  container.append(body);

  loadInto(body, ctx, () => api.get('/content/settings/'), (settings) => {
    const saved = createEl('p', { role: 'status', class: 'mt-4 text-sm font-medium text-success' });
    const form = Form({
      fields: [
        { name: 'store_name', label: 'Store name', required: true, minLength: 3, value: settings.store_name },
        { name: 'support_email', label: 'Support email', type: 'email', autocomplete: 'email', value: settings.support_email, helperText: 'Customers see this on order emails.' },
        { name: 'about', label: 'Short description', type: 'textarea', value: settings.about, helperText: 'Shown in the website footer. Optional.' },
      ],
      submitText: 'Save settings',
      onSubmit: async (values) => {
        saved.textContent = '';
        const result = await api.patch('/content/settings/', values);
        saved.textContent = `Saved "${result.store_name}" settings.`;
      },
    });
    return createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, [form, saved]);
  });
}
