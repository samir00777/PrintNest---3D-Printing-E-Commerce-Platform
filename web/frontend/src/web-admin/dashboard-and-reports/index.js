// Admin dashboard: API status and shop numbers worked out by Django
// (GET /api/dashboard/). The page title is shown in the Topbar.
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

  loadInto(numbers, ctx, () => api.get('/dashboard/'), (data) =>
    createEl('div', { class: 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' }, [
      tile({ label: 'Orders to handle', value: data.orders.to_handle, href: '#/admin/orders', icon: 'receipt', hint: 'Pending, confirmed or printing' }),
      tile({ label: 'Sales', value: formatPrice(data.orders.sales_total), href: '#/admin/orders', icon: 'graph-up', hint: 'All orders except cancelled' }),
      tile({ label: 'New custom requests', value: data.custom_requests.new, href: '#/admin/custom-requests', icon: 'rulers', hint: 'Waiting for a quote' }),
      tile({ label: 'Quotes waiting', value: data.custom_requests.waiting_for_customer, href: '#/admin/custom-requests', icon: 'hourglass-split', hint: 'Customer has not answered yet' }),
      tile({ label: 'Products in shop', value: data.products.shown, href: '#/admin/products', icon: 'box-seam', hint: `${data.products.hidden} hidden` }),
      tile({ label: 'Out of stock', value: data.products.out_of_stock, href: '#/admin/products', icon: 'exclamation-triangle', hint: 'Shown in the shop with 0 stock' }),
    ]),
  );
}
