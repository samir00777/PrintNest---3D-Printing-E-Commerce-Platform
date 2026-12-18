// Admin Reviews page: every customer review, with Hide / Show. Staff can't
// change a customer's words. The page title is shown in the Topbar.
import { loadInto } from '@shared/components/PageStates.js';
import { Stars } from '@shared/components/Stars.js';
import { Table } from '@shared/components/Table.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { formatDate } from '@shared/utils/format.js';

const FILTERS = [
  ['', 'All reviews'],
  ['1', 'Shown in the shop'],
  ['0', 'Hidden'],
];

/**
 * Draw the admin Reviews page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const notice = createEl('p', { role: 'status', class: 'mb-4 text-sm font-medium text-success empty:hidden' });
  const filter = createEl(
    'select',
    { id: 'review-filter', class: 'min-h-11 rounded-btn border border-line bg-white px-3' },
    FILTERS.map(([value, label]) => createEl('option', { value, text: label })),
  );
  const body = createEl('div');
  container.append(
    createEl('div', { class: 'mb-4 flex flex-wrap items-center gap-3' }, [
      createEl('label', { for: 'review-filter', class: 'text-sm font-medium', text: 'Show' }),
      filter,
    ]),
    notice,
    body,
  );

  const load = () =>
    loadInto(body, ctx, () => api.get(`/catalog/reviews/${filter.value ? `?visible=${filter.value}` : ''}`), (reviews) =>
      Table({
        caption: 'Customer reviews',
        rowLabel: (row) => `${row.product_name} by ${row.author}`,
        columns: [
          { key: 'product_name', label: 'Product' },
          { key: 'rating', label: 'Stars', render: (row) => Stars(row.rating) },
          { key: 'text', label: 'Review', render: (row) => createEl('div', { class: 'max-w-md' }, [row.title && createEl('p', { class: 'font-medium', text: row.title }), createEl('p', { class: 'line-clamp-3 text-ink-700', text: row.text || '-' })]) },
          { key: 'author', label: 'By' },
          { key: 'created_at', label: 'Date', render: (row) => formatDate(row.created_at) },
          { key: 'is_visible', label: 'In shop', render: (row) => (row.is_visible ? 'Shown' : createEl('span', { class: 'font-medium text-danger', text: 'Hidden' })) },
        ],
        rows: reviews,
        empty: { icon: 'star', title: 'No reviews here', message: 'Customers can review products once their order is delivered.' },
        actions: [
          {
            label: (row) => (row.is_visible ? 'Hide' : 'Show'),
            icon: 'eye-slash',
            onClick: async (row) => {
              try {
                await api.patch(`/catalog/reviews/${row.id}/`, { is_visible: !row.is_visible });
                notice.textContent = row.is_visible ? 'Review hidden from the shop.' : 'Review shown in the shop again.';
              } catch (error) {
                notice.textContent = `Could not change it: ${error.message}`;
              }
              load();
            },
          },
        ],
      }),
    );
  filter.addEventListener('change', load);
  load();
}
