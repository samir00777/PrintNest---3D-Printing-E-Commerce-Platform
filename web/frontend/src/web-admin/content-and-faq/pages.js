// Admin Pages screen: the policy pages (Shipping, Returns, Privacy, Terms)
// kept in Django. Staff change the title and text, or hide a page.
import { openFormDialog } from '@shared/components/FormDialog.js';
import { loadInto } from '@shared/components/PageStates.js';
import { StatusPill } from '@shared/components/StatusPill.js';
import { Table } from '@shared/components/Table.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { formatDate } from '@shared/utils/format.js';

const HOW_TO_WRITE = 'Plain text. A blank line starts a new paragraph, "## " starts a heading, "- " a list item.';

/** Form fields for editing a page. */
function pageFields(page) {
  return [
    { name: 'title', label: 'Title', required: true, value: page.title, maxlength: 80 },
    { name: 'body', label: 'Text', type: 'textarea', required: true, value: page.body, rows: 16, maxlength: 20000, helperText: HOW_TO_WRITE },
    {
      name: 'is_published',
      label: 'On the website',
      type: 'select',
      value: page.is_published ? 'yes' : 'no',
      options: [
        { value: 'yes', label: 'Shown (linked in the footer)' },
        { value: 'no', label: 'Hidden' },
      ],
    },
  ];
}

/**
 * Draw the Pages screen.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const notice = createEl('p', { role: 'status', class: 'mb-4 text-sm font-medium text-success empty:hidden' });
  const body = createEl('div');

  const load = () =>
    loadInto(body, ctx, () => api.get('/content/pages/'), (pages) =>
      Table({
        caption: 'Policy pages',
        rowLabel: (row) => row.title,
        columns: [
          { key: 'title', label: 'Title' },
          { key: 'is_published', label: 'Status', render: (row) => (row.is_published ? StatusPill('active', 'Shown') : StatusPill('off', 'Hidden')) },
          { key: 'updated_at', label: 'Last changed', render: (row) => formatDate(row.updated_at) },
        ],
        rows: pages,
        empty: { icon: 'file-earmark-text', title: 'No pages yet', message: 'Run "manage.py seed_demo" to add the starter pages.' },
        actions: [
          {
            label: 'View',
            icon: 'box-arrow-up-right',
            onClick: (page) => window.open(`#/page?slug=${encodeURIComponent(page.slug)}`, '_blank', 'noopener'),
          },
          {
            label: 'Edit',
            icon: 'pencil',
            onClick: async (page) => {
              const saved = await openFormDialog({
                title: `Edit ${page.title}`,
                fields: pageFields(page),
                onSubmit: (values) => api.patch(`/content/pages/${page.slug}/`, { ...values, is_published: values.is_published === 'yes' }),
              });
              if (saved) {
                notice.textContent = `Saved ${page.title}.`;
                load();
              }
            },
          },
        ],
      }),
    );

  container.append(
    createEl('p', { class: 'mb-4 max-w-2xl rounded-btn bg-brand-50 px-3 py-2 text-sm text-ink-900' }, [
      createEl('i', { class: 'bi bi-info-circle mr-2 text-brand-700', 'aria-hidden': 'true' }),
      'The starter text describes how this shop works today (pay on delivery, free delivery, cancel while pending). Read it and change what is different for your shop before you take real orders.',
    ]),
    notice,
    body,
  );
  load();
}
