// Admin dashboard: API status, shop numbers and the most-wished products,
// all worked out by Django (GET /api/dashboard/). The page title is shown in the Topbar.
import { ApiStatusBadge } from '@shared/components/ApiStatusBadge.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { formatPrice } from '@shared/utils/format.js';

/** One number tile that links to the page where it can be handled. */
function tile({ label, value, href, icon, hint }) {
  return createEl('a', { href, class: 'flex flex-col rounded-card bg-white p-5 shadow-soft hover:ring-2 hover:ring-brand-500/40' }, [
    createEl('span', { class: 'flex items-center gap-2 text-sm font-medium text-ink-600' }, [
      createEl('i', { class: `bi bi-${icon} text-brand-500`, 'aria-hidden': 'true' }),
      label,
    ]),
    createEl('span', { class: 'mt-2 font-heading text-3xl font-bold tabular-nums text-ink-900', text: String(value) }),
    hint && createEl('span', { class: 'mt-1 text-xs text-ink-600', text: hint }),
  ]);
}

/** The products customers saved most: a hint which ones to print more of. */
function mostWished(rows) {
  if (!rows.length) {
    return createEl('p', { class: 'rounded-card bg-white p-4 text-sm text-ink-600 shadow-soft', text: 'No customer has saved a product yet.' });
  }
  return createEl(
    'ol',
    { class: 'divide-y divide-line rounded-card bg-white shadow-soft' },
    rows.map((row) =>
      createEl('li', { class: 'flex items-center justify-between gap-3 px-4 py-3' }, [
        createEl('span', { class: 'font-medium text-ink-900', text: row.name }),
        createEl('span', { class: 'flex items-center gap-3 text-sm text-ink-600' }, [
          row.stock === 0 && createEl('span', { class: 'font-medium text-warning', text: 'Sold out' }),
          createEl('span', { class: 'inline-flex items-center gap-1 tabular-nums' }, [
            createEl('i', { class: 'bi bi-heart-fill text-rose-600', 'aria-hidden': 'true' }),
            `${row.saves} ${row.saves === 1 ? 'save' : 'saves'}`,
          ]),
        ]),
      ]),
    ),
  );
}

/**
 * Draw the dashboard.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {import('@shared/utils/router.js').RouteContext} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  // Staff see at a glance whether the backend is reachable.
  const apiStatus = ApiStatusBadge();
  ctx.onLeave(apiStatus.stop);
  const numbers = createEl('div');

  container.append(
    createEl('section', { 'aria-labelledby': 'system-status-title', class: 'mb-6 rounded-card bg-white p-4 shadow-soft sm:p-6' }, [
      createEl('h2', { id: 'system-status-title', class: 'mb-3 text-lg', text: 'System status' }),
      apiStatus,
    ]),
    createEl('section', { 'aria-labelledby': 'shop-numbers-title' }, [
      createEl('h2', { id: 'shop-numbers-title', class: 'mb-3 text-lg', text: 'Shop at a glance' }),
      numbers,
    ]),
  );

  loadInto(numbers, ctx, () => api.get('/dashboard/'), (data) => [
    createEl('div', { class: 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' }, [
      tile({ label: 'Orders to handle', value: data.orders.to_handle, href: '#/admin/orders', icon: 'receipt', hint: 'Pending, confirmed or printing' }),
      tile({ label: 'Sales', value: formatPrice(data.orders.sales_total), href: '#/admin/orders', icon: 'graph-up', hint: 'All orders except cancelled' }),
      tile({
        label: 'New requests',
        value: data.custom_requests.new,
        href: '#/admin/custom-requests',
        icon: 'lightbulb',
        hint: `Waiting for a quote · ${data.custom_requests.open_restock} for sold-out items`,
      }),
      tile({ label: 'Quotes waiting', value: data.custom_requests.waiting_for_customer, href: '#/admin/custom-requests', icon: 'hourglass-split', hint: 'Customer has not answered yet' }),
      tile({ label: 'Products in shop', value: data.products.shown, href: '#/admin/products', icon: 'box-seam', hint: `${data.products.hidden} hidden` }),
      tile({ label: 'Sold out', value: data.products.out_of_stock, href: '#/admin/products', icon: 'exclamation-triangle', hint: 'Shown in the shop with 0 stock' }),
    ]),
    createEl('section', { 'aria-labelledby': 'most-wished-title', class: 'mt-8' }, [
      createEl('h2', { id: 'most-wished-title', class: 'mb-3 text-lg', text: 'Most wished products' }),
      mostWished(data.most_wished),
    ]),
  ]);
}
