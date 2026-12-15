// Admin Categories page: shop categories from Django with Add, Edit and
// Delete. Deleting a category keeps its products (Django makes them uncategorised).
import { Button } from '@shared/components/Button.js';
import { confirmDialog } from '@shared/components/ConfirmDialog.js';
import { openFormDialog } from '@shared/components/FormDialog.js';
import { loadInto } from '@shared/components/PageStates.js';
import { Table } from '@shared/components/Table.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';

/** Form fields for a category; `category` fills them in when editing. */
function categoryFields(category = {}) {
  return [
    { name: 'name', label: 'Name', required: true, value: category.name, placeholder: 'e.g. Laptop stands' },
    { name: 'slug', label: 'Link name', required: true, value: category.slug, placeholder: 'e.g. laptop-stands', helperText: 'Small letters, numbers and dashes. Used in shop links.' },
    { name: 'icon', label: 'Icon', required: true, value: category.icon || 'box-seam', helperText: 'A Bootstrap icon name, e.g. laptop, phone, puzzle, gift (icons.getbootstrap.com).' },
    { name: 'description', label: 'Short description', value: category.description },
    { name: 'position', label: 'Position', type: 'number', min: 0, step: '1', value: category.position ?? '0', helperText: 'Lower numbers are shown first.' },
  ];
}

/**
 * Draw the Categories page.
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
    loadInto(body, ctx, () => api.get('/catalog/categories/'), (categories) => {
      const addButton = Button({
        label: 'Add category',
        icon: 'plus-lg',
        onClick: async () => {
          const saved = await openFormDialog({ title: 'Add category', fields: categoryFields(), submitText: 'Add', onSubmit: (values) => api.post('/catalog/categories/', values) });
          if (saved) {
            say('Category added.');
            load();
          }
        },
      });

      const table = Table({
        caption: 'Categories',
        rowLabel: (row) => row.name,
        columns: [
          { key: 'position', label: '#', align: 'right' },
          {
            key: 'name',
            label: 'Name',
            render: (row) =>
              createEl('span', { class: 'inline-flex items-center gap-2' }, [
                createEl('i', { class: `bi bi-${row.icon} text-brand-500`, 'aria-hidden': 'true' }),
                row.name,
              ]),
          },
          { key: 'slug', label: 'Link name', mono: true },
          { key: 'product_count', label: 'Products in shop', align: 'right' },
        ],
        rows: categories,
        empty: { icon: 'tags', title: 'No categories yet', message: 'Add one, or run "manage.py seed_demo" for demo categories.' },
        actions: [
          {
            label: 'Edit',
            icon: 'pencil',
            onClick: async (category) => {
              const saved = await openFormDialog({ title: `Edit ${category.name}`, fields: categoryFields(category), onSubmit: (values) => api.patch(`/catalog/categories/${category.id}/`, values) });
              if (saved) {
                say(`Saved ${category.name}.`);
                load();
              }
            },
          },
          {
            label: 'Delete',
            icon: 'trash',
            variant: 'danger',
            onClick: async (category) => {
              const sure = await confirmDialog({
                message: `Delete "${category.name}"? Its products stay in the shop without a category.`,
                confirmText: 'Delete',
                danger: true,
              });
              if (!sure) return;
              try {
                await api.delete(`/catalog/categories/${category.id}/`);
                say(`Deleted ${category.name}.`);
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
