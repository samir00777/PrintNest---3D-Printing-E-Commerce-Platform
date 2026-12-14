// Admin Store settings page: a demo Form (nothing is saved yet).
import { Form } from '@shared/components/Form.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the Store settings page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  const saved = createEl('p', { role: 'status', class: 'mt-4 text-sm font-medium text-success' });

  const form = Form({
    fields: [
      { name: 'store_name', label: 'Store name', required: true, value: 'PrintNest', minLength: 3 },
      { name: 'support_email', label: 'Support email', type: 'email', required: true, autocomplete: 'email', helperText: 'Customers see this on order emails.' },
      { name: 'about', label: 'Short description', type: 'textarea', helperText: 'Shown in the website footer. Optional.' },
    ],
    submitText: 'Save settings',
    onSubmit: async (values) => {
      saved.textContent = '';
      // TODO(week-2): send to PATCH /api/content/settings/ instead of this pretend delay.
      await new Promise((resolve) => setTimeout(resolve, 600));
      saved.textContent = `Demo only: "${values.store_name}" settings were checked but not saved.`;
    },
  });

  container.append(createEl('div', { class: 'max-w-xl rounded-card bg-white p-6 shadow-soft' }, [form, saved]));
}
