// Admin Products page: the product list from Django, with Add, Edit and
// Delete. Django checks every value and that the user is staff.
import { Button } from '@shared/components/Button.js';
import { confirmDialog } from '@shared/components/ConfirmDialog.js';
import { openFormDialog } from '@shared/components/FormDialog.js';
import { loadInto } from '@shared/components/PageStates.js';
import { Table } from '@shared/components/Table.js';
import { api } from '@shared/utils/api.js';
import { getChoices } from '@shared/utils/choices.js';
import { createEl } from '@shared/utils/dom.js';
import { formatPrice } from '@shared/utils/format.js';

const SHOWN_OPTIONS = [
  { value: 'true', label: 'Yes, show it in the shop' },
  { value: 'false', label: 'No, hide it' },
];

/** Form fields for a product; `product` fills them in when editing. */
function productFields(materials, product = {}) {
  return [
    { name: 'name', label: 'Name', required: true, value: product.name },
    { name: 'sku', label: 'SKU', required: true, value: product.sku, helperText: 'Unique stock code, e.g. PN-005.' },
    { name: 'material', label: 'Material', type: 'select', required: true, options: materials, value: product.material || 'PLA' },
    { name: 'price', label: 'Price (₹)', type: 'number', required: true, min: 0, step: '0.01', value: product.price },
    { name: 'stock', label: 'Stock', type: 'number', required: true, min: 0, step: '1', value: product.stock ?? '0' },
    { name: 'is_active', label: 'Shown in shop', type: 'select', options: SHOWN_OPTIONS, value: String(product.is_active ?? true) },
    { name: 'description', label: 'Description', type: 'textarea', value: product.description },
  ];
}

/** The select sends "true"/"false" text; Django wants a real true/false. */
const toProductBody = (values) => ({ ...values, is_active: values.is_active === 'true' });

/**
 * Draw the Products page.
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
    loadInto(body, ctx, () => Promise.all([api.get('/catalog/products/'), getChoices()]), ([products, choices]) => {
      const editProduct = async (product) => {
        const saved = await openFormDialog({
          title: `Edit ${product.name}`,
          fields: productFields(choices.materials, product),
          onSubmit: (values) => api.patch(`/catalog/products/${product.id}/`, toProductBody(values)),
        });
        if (saved) {
          say(`Saved ${product.name}.`);
          load();
        }
      };

      const deleteProduct = async (product) => {
        const sure = await confirmDialog({
          title: 'Are you sure?',
          message: `Delete "${product.name}"? Old orders keep its name and price.`,
          confirmText: 'Delete',
          danger: true,
        });
        if (!sure) return;
        try {
          await api.delete(`/catalog/products/${product.id}/`);
          say(`Deleted ${product.name}.`);
          load();
        } catch (error) {
          say(`Could not delete: ${error.message}`);
        }
      };

      const addButton = Button({
        label: 'Add product',
        icon: 'plus-lg',
        onClick: async () => {
          const saved = await openFormDialog({
            title: 'Add product',
            fields: productFields(choices.materials),
            submitText: 'Add product',
            onSubmit: (values) => api.post('/catalog/products/', toProductBody(values)),
          });
          if (saved) {
            say('Product added.');
            load();
          }
        },
      });

      const table = Table({
        caption: 'Products',
        rowLabel: (row) => row.name,
        columns: [
          { key: 'sku', label: 'SKU', mono: true },
          { key: 'name', label: 'Name' },
          { key: 'material_label', label: 'Material' },
          { key: 'price', label: 'Price', align: 'right', render: (row) => formatPrice(row.price) },
          {
            key: 'stock',
            label: 'Stock',
            align: 'right',
            render: (row) => (row.stock > 0 ? String(row.stock) : createEl('span', { class: 'font-medium text-warning', text: 'Out of stock' })),
          },
          { key: 'is_active', label: 'In shop', render: (row) => (row.is_active ? 'Shown' : createEl('span', { class: 'text-ink-600', text: 'Hidden' })) },
        ],
        rows: products,
        empty: { icon: 'box-seam', title: 'No products yet', message: 'Add your first product, or run "manage.py seed_demo" for demo products.' },
        actions: [
          { label: 'Edit', icon: 'pencil', variant: 'ghost', onClick: editProduct },
          { label: 'Delete', icon: 'trash', variant: 'danger', onClick: deleteProduct },
        ],
      });

      return [createEl('div', { class: 'mb-4 flex justify-end' }, addButton), table];
    });

  container.append(notice, body);
  load();
}
