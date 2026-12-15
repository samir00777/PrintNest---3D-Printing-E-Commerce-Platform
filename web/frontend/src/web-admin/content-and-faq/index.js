// Admin Content & FAQ page: FAQ entries from Django with Add, Edit and Delete.
import { Button } from '@shared/components/Button.js';
import { confirmDialog } from '@shared/components/ConfirmDialog.js';
import { openFormDialog } from '@shared/components/FormDialog.js';
import { loadInto } from '@shared/components/PageStates.js';
import { Table } from '@shared/components/Table.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';

const PUBLISHED_OPTIONS = [
  { value: 'true', label: 'Yes, show it on the FAQ page' },
  { value: 'false', label: 'No, keep it as a draft' },
];

/** Form fields for an FAQ entry; `faq` fills them in when editing. */
function faqFields(faq = {}) {
  return [
    { name: 'question', label: 'Question', required: true, value: faq.question },
    { name: 'answer', label: 'Answer', type: 'textarea', required: true, value: faq.answer },
    { name: 'position', label: 'Position', type: 'number', min: 0, step: '1', value: faq.position ?? '0', helperText: 'Lower numbers are shown first.' },
    { name: 'is_published', label: 'Published', type: 'select', options: PUBLISHED_OPTIONS, value: String(faq.is_published ?? true) },
  ];
}

const toFaqBody = (values) => ({ ...values, is_published: values.is_published === 'true' });

/**
 * Draw the Content & FAQ page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const notice = createEl('p', { role: 'status', class: 'mb-4 text-sm font-medium text-success empty:hidden' });
  const body = createEl('div');
  const say = (text) => {
    notice.textContent = text;
  };

  const load = () =>
    loadInto(body, ctx, () => api.get('/content/faqs/'), (faqs) => {
      const addButton = Button({
        label: 'Add FAQ entry',
        icon: 'plus-lg',
        onClick: async () => {
          const saved = await openFormDialog({ title: 'Add FAQ entry', fields: faqFields(), submitText: 'Add', onSubmit: (values) => api.post('/content/faqs/', toFaqBody(values)) });
          if (saved) {
            say('FAQ entry added.');
            load();
          }
        },
      });

      const table = Table({
        caption: 'FAQ entries',
        rowLabel: (row) => row.question,
        columns: [
          { key: 'position', label: '#', align: 'right' },
          { key: 'question', label: 'Question' },
          { key: 'is_published', label: 'Published', render: (row) => (row.is_published ? 'Yes' : createEl('span', { class: 'text-ink-600', text: 'Draft' })) },
        ],
        rows: faqs,
        empty: { icon: 'question-circle', title: 'No FAQ entries yet' },
        actions: [
          {
            label: 'Edit',
            icon: 'pencil',
            onClick: async (faq) => {
              const saved = await openFormDialog({ title: 'Edit FAQ entry', fields: faqFields(faq), onSubmit: (values) => api.patch(`/content/faqs/${faq.id}/`, toFaqBody(values)) });
              if (saved) {
                say('FAQ entry saved.');
                load();
              }
            },
          },
          {
            label: 'Delete',
            icon: 'trash',
            variant: 'danger',
            onClick: async (faq) => {
              if (!(await confirmDialog({ message: `Delete "${faq.question}"?`, confirmText: 'Delete', danger: true }))) return;
              try {
                await api.delete(`/content/faqs/${faq.id}/`);
                say('FAQ entry deleted.');
              } catch (error) {
                say(`Could not delete: ${error.message}`);
              }
              load();
            },
          },
        ],
      });
      return [createEl('div', { class: 'mb-4 flex justify-end' }, addButton), table];
    });

  container.append(notice, body);
  load();
}
