// Admin Products page: the product list from Django, with Add, Edit, Photo
// and Delete. Django checks every value, the photo file and that the user is staff.
import { Button } from '@shared/components/Button.js';
import { confirmDialog } from '@shared/components/ConfirmDialog.js';
import { Dialog } from '@shared/components/Dialog.js';
import { openFormDialog } from '@shared/components/FormDialog.js';
import { Input } from '@shared/components/Input.js';
import { loadInto } from '@shared/components/PageStates.js';
import { Table } from '@shared/components/Table.js';
import { api } from '@shared/utils/api.js';
import { getChoices } from '@shared/utils/choices.js';
import { createEl } from '@shared/utils/dom.js';
import { formatPrice } from '@shared/utils/format.js';
import { ProductMedia } from '../../public-website/product-catalogue/product-card.js';

const YES_NO = (yes, no) => [
  { value: 'true', label: yes },
  { value: 'false', label: no },
];

/** Form fields for a product; `product` fills them in when editing. */
function productFields(materials, categories, product = {}) {
  return [
    { name: 'name', label: 'Name', required: true, value: product.name },
    { name: 'sku', label: 'SKU', required: true, value: product.sku, helperText: 'Unique stock code, e.g. PN-LS-004.' },
    {
      name: 'category',
      label: 'Category',
      type: 'select',
      options: [{ value: '', label: 'No category' }, ...categories.map((c) => ({ value: String(c.id), label: c.name }))],
      value: product.category ? String(product.category) : '',
    },
    { name: 'material', label: 'Material', type: 'select', required: true, options: materials, value: product.material || 'PLA' },
    { name: 'price', label: 'Price (₹)', type: 'number', required: true, min: 0, step: '0.01', value: product.price },
    { name: 'stock', label: 'Stock', type: 'number', required: true, min: 0, step: '1', value: product.stock ?? '0', helperText: '0 shows the product as "Sold out" with a Request button.' },
    { name: 'is_active', label: 'Shown in shop', type: 'select', options: YES_NO('Yes, show it in the shop', 'No, hide it'), value: String(product.is_active ?? true) },
    { name: 'is_featured', label: 'Bestseller on home page', type: 'select', options: YES_NO('Yes', 'No'), value: String(product.is_featured ?? false) },
    { name: 'description', label: 'Description', type: 'textarea', value: product.description },
  ];
}

/** Selects send text; Django wants true/false and a category id or null. */
const toProductBody = (values) => ({
  ...values,
  category: values.category ? Number(values.category) : null,
  is_active: values.is_active === 'true',
  is_featured: values.is_featured === 'true',
});

/** Pop-up to upload or remove a product photo (Django checks the file). */
function openPhotoDialog(product, onDone) {
  const file = Input({ label: 'Photo', name: 'image', type: 'file', helperText: 'JPG, PNG or WebP, up to 2 MB. Square photos look best.' });
  file.input.setAttribute('accept', 'image/jpeg,image/png,image/webp');
  const preview = createEl('div', { class: 'mb-4 aspect-[4/3] w-full overflow-hidden rounded-card bg-surface' }, ProductMedia(product, 'text-6xl'));
  let dialog = null;

  const run = async (button, action) => {
    file.setError('');
    button.disabled = true;
    try {
      await action();
      dialog.close('saved');
      onDone();
    } catch (error) {
      file.setError(error.message);
    } finally {
      button.disabled = false;
    }
  };

  const upload = Button({
    label: 'Upload photo',
    icon: 'upload',
    onClick: () =>
      run(upload, async () => {
        const chosen = file.input.files[0];
        if (!chosen) throw new Error('Choose a photo first.');
        const form = new FormData();
        form.append('image', chosen);
        await api.post(`/catalog/products/${product.id}/image/`, form, { timeout: 30_000 });
      }),
  });
  const remove = Button({
    label: 'Remove photo',
    icon: 'trash',
    variant: 'danger',
    onClick: () => run(remove, () => api.delete(`/catalog/products/${product.id}/image/`)),
  });
  remove.hidden = !product.image;

  dialog = Dialog({
    title: `Photo of ${product.name}`,
    body: createEl('div', {}, [preview, file, createEl('div', { class: 'flex flex-wrap justify-end gap-2' }, [remove, upload])]),
    // The buttons are in the body; Esc or the X closes without changes.
    actions: [],
  });
  dialog.openModal();
}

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
    loadInto(
      body,
      ctx,
      () => Promise.all([api.get('/catalog/products/'), getChoices(), api.get('/catalog/categories/')]),
      ([products, choices, categories]) => {
        const editProduct = async (product) => {
          const saved = await openFormDialog({
            title: `Edit ${product.name}`,
            fields: productFields(choices.materials, categories, product),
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
              fields: productFields(choices.materials, categories),
              submitText: 'Add product',
              onSubmit: (values) => api.post('/catalog/products/', toProductBody(values)),
            });
            if (saved) {
              say('Product added. Use "Photo" to add a picture.');
              load();
            }
          },
        });

        const table = Table({
          caption: 'Products',
          rowLabel: (row) => row.name,
          columns: [
            {
              key: 'image',
              label: 'Photo',
              render: (row) => createEl('div', { class: 'size-12 overflow-hidden rounded-btn bg-surface' }, ProductMedia(row, 'text-xl')),
            },
            { key: 'sku', label: 'SKU', mono: true },
            { key: 'name', label: 'Name' },
            { key: 'category_name', label: 'Category', render: (row) => row.category_name || createEl('span', { class: 'text-ink-600', text: '—' }) },
            { key: 'price', label: 'Price', align: 'right', render: (row) => formatPrice(row.price) },
            {
              key: 'stock',
              label: 'Stock',
              align: 'right',
              render: (row) => (row.stock > 0 ? String(row.stock) : createEl('span', { class: 'font-medium text-warning', text: 'Sold out' })),
            },
            {
              key: 'is_active',
              label: 'In shop',
              render: (row) =>
                createEl('span', {}, [
                  row.is_active ? 'Shown' : createEl('span', { class: 'text-ink-600', text: 'Hidden' }),
                  row.is_featured && createEl('span', { class: 'ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700', text: 'Bestseller' }),
                ]),
            },
          ],
          rows: products,
          empty: { icon: 'box-seam', title: 'No products yet', message: 'Add your first product, or run "manage.py seed_demo" for demo products.' },
          actions: [
            { label: 'Edit', icon: 'pencil', variant: 'ghost', onClick: editProduct },
            { label: 'Photo', icon: 'image', variant: 'ghost', onClick: (product) => openPhotoDialog(product, () => { say(`Photo of ${product.name} updated.`); load(); }) },
            { label: 'Delete', icon: 'trash', variant: 'danger', onClick: deleteProduct },
          ],
        });

        return [
          createEl('div', { class: 'mb-4 flex flex-wrap items-center justify-between gap-3' }, [
            createEl('a', { href: '#/admin/categories', class: 'inline-flex min-h-11 items-center gap-2 font-medium text-accent-700 hover:underline' }, [
              createEl('i', { class: 'bi bi-tags', 'aria-hidden': 'true' }),
              'Manage categories',
            ]),
            addButton,
          ]),
          table,
        ];
      },
    );

  container.append(notice, body);
  load();
}
