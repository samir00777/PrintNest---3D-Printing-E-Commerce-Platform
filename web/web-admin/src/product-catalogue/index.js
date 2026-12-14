// Admin Products page: a demo Table filled from sample-data.js, with a
// Delete button that asks "Are you sure?" first.
import { confirmDialog } from '@shared/components/ConfirmDialog.js';
import { Table } from '@shared/components/Table.js';
import { createEl } from '@shared/utils/dom.js';
import { SAMPLE_PRODUCTS } from './sample-data.js';

// Indian rupees, e.g. "₹1,299.00".
const price = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

/**
 * Draw the Products page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // A copy, so deleting rows on this page never changes the imported sample data.
  let products = [...SAMPLE_PRODUCTS];

  const table = Table({
    caption: 'Products (sample data)',
    rowLabel: (row) => row.name,
    columns: [
      { key: 'sku', label: 'SKU', mono: true },
      { key: 'name', label: 'Name' },
      { key: 'material', label: 'Material' },
      { key: 'price', label: 'Price', align: 'right', render: (row) => price.format(row.price) },
      {
        key: 'stock',
        label: 'Stock',
        align: 'right',
        render: (row) =>
          row.stock > 0
            ? String(row.stock)
            : createEl('span', { class: 'font-medium text-warning', text: 'Out of stock' }),
      },
    ],
    rows: products,
    empty: { icon: 'box-seam', title: 'No products', message: 'All sample products were deleted. Reload the page to get them back.' },
    actions: [
      {
        label: 'Delete',
        icon: 'trash',
        variant: 'danger',
        onClick: async (row) => {
          const confirmed = await confirmDialog({
            title: 'Are you sure?',
            message: `Delete "${row.name}"? This only removes it from this demo page.`,
            confirmText: 'Delete',
            danger: true,
          });
          if (!confirmed) return;
          // TODO(week-2): call api.delete(`/catalog/products/${row.id}/`) before removing the row.
          products = products.filter((p) => p.id !== row.id);
          table.setRows(products);
        },
      },
    ],
  });

  container.append(
    createEl('p', { class: 'mb-4 flex items-center gap-2 rounded-btn border border-warning bg-white px-3 py-2 text-sm text-warning' }, [
      createEl('i', { class: 'bi bi-info-circle', 'aria-hidden': 'true' }),
      'Sample data for the demo. Real products arrive when the catalog API is built.',
    ]),
    table,
  );
}
