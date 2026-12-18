// Invoice page for one order (#/invoice?id=12), ready to print or save as PDF.
// Every amount comes from Django; this page only lays them out.
import { Button } from '@shared/components/Button.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { formatDate, formatPrice } from '@shared/utils/format.js';

const CELL = 'px-3 py-2';

/** One "label ... amount" row under the lines. */
function sumRow(label, value, strong = false) {
  return createEl('tr', { class: strong ? 'border-t border-ink-900 text-base font-semibold' : '' }, [
    createEl('th', { scope: 'row', colspan: 3, class: `${CELL} text-right font-normal`, text: label }),
    createEl('td', { class: `${CELL} text-right tabular-nums`, text: value }),
  ]);
}

/** The invoice sheet itself. */
function invoiceSheet(order, store) {
  const lines = createEl('table', { class: 'mt-8 w-full text-sm' }, [
    createEl('caption', { class: 'sr-only', text: `Items in order ${order.number}` }),
    createEl('thead', {}, [
      createEl('tr', { class: 'border-b border-ink-900 text-left' }, [
        createEl('th', { scope: 'col', class: CELL, text: 'Item' }),
        createEl('th', { scope: 'col', class: `${CELL} text-right`, text: 'Price' }),
        createEl('th', { scope: 'col', class: `${CELL} text-right`, text: 'Qty' }),
        createEl('th', { scope: 'col', class: `${CELL} text-right`, text: 'Amount' }),
      ]),
    ]),
    createEl('tbody', {}, order.items.map((item) =>
      createEl('tr', { class: 'border-b border-line' }, [
        createEl('td', { class: CELL }, [
          createEl('span', { class: 'block text-ink-900', text: item.product_name }),
          createEl('span', { class: 'block font-mono text-xs text-ink-600', text: item.sku }),
        ]),
        createEl('td', { class: `${CELL} text-right tabular-nums`, text: formatPrice(item.unit_price) }),
        createEl('td', { class: `${CELL} text-right tabular-nums`, text: String(item.quantity) }),
        createEl('td', { class: `${CELL} text-right tabular-nums`, text: formatPrice(item.line_total) }),
      ]),
    )),
    createEl('tfoot', {}, [
      sumRow('Items', formatPrice(order.items_total)),
      Number(order.discount) > 0 ? sumRow(`Coupon ${order.coupon_code}`, `- ${formatPrice(order.discount)}`) : null,
      sumRow('Delivery', Number(order.delivery_fee) === 0 ? 'Free' : formatPrice(order.delivery_fee)),
      sumRow('Total', formatPrice(order.total), true),
    ]),
  ]);

  return createEl('article', { class: 'pn-invoice rounded-card bg-white p-6 shadow-soft sm:p-10', 'aria-label': `Invoice for order ${order.number}` }, [
    createEl('div', { class: 'flex flex-wrap items-start justify-between gap-4' }, [
      createEl('div', {}, [
        createEl('p', { class: 'flex items-center gap-2 font-heading text-2xl font-bold text-ink-900' }, [
          createEl('i', { class: 'bi bi-box-seam text-brand-500', 'aria-hidden': 'true' }),
          createEl('span', { text: store.store_name || 'PrintNest' }),
        ]),
        store.support_email ? createEl('p', { class: 'mt-1 text-sm text-ink-600', text: store.support_email }) : null,
      ]),
      createEl('div', { class: 'text-right' }, [
        createEl('h1', { class: 'text-2xl', text: 'Invoice' }),
        createEl('p', { class: 'font-mono text-sm text-ink-900', text: order.number }),
        createEl('p', { class: 'text-sm text-ink-600', text: `Date ${formatDate(order.created_at)}` }),
      ]),
    ]),
    createEl('div', { class: 'mt-8 grid gap-6 text-sm sm:grid-cols-2' }, [
      createEl('div', {}, [
        createEl('h2', { class: 'text-xs font-semibold tracking-wide text-ink-600 uppercase', text: 'Bill and deliver to' }),
        createEl('p', { class: 'mt-1 font-medium text-ink-900', text: order.full_name }),
        createEl('p', { class: 'whitespace-pre-line text-ink-900', text: `${order.address}\n${order.city} ${order.postcode}` }),
        createEl('p', { class: 'text-ink-600', text: `${order.phone} · ${order.email}` }),
      ]),
      createEl('div', { class: 'sm:text-right' }, [
        createEl('h2', { class: 'text-xs font-semibold tracking-wide text-ink-600 uppercase', text: 'Payment' }),
        createEl('p', { class: 'mt-1 text-ink-900', text: 'Pay on delivery (cash or UPI)' }),
        createEl('p', { class: 'text-ink-600', text: `Order status: ${order.status_label}` }),
      ]),
    ]),
    lines,
    createEl('p', { class: 'mt-10 text-center text-sm text-ink-600', text: 'Thank you for your order!' }),
  ]);
}

/**
 * Draw the invoice page for the order in `ctx.query.id`.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const body = createEl('div', { class: 'mx-auto max-w-3xl' });
  container.append(body);
  const id = encodeURIComponent(ctx.query.id || '');
  const load = () =>
    Promise.all([api.get(`/orders/${id}/`), api.get('/content/settings/', { auth: false }).catch(() => ({}))]);

  loadInto(body, ctx, load, ([order, store]) => {
    document.title = `Invoice ${order.number} · PrintNest`;
    const print = Button({ label: 'Print or save as PDF', icon: 'printer', onClick: () => window.print() });
    return [
      createEl('div', { class: 'pn-no-print mb-4 flex flex-wrap items-center justify-between gap-2' }, [
        createEl('a', { href: '#/orders', class: 'inline-flex min-h-11 items-center gap-1 font-medium text-accent-700 underline underline-offset-4' }, [
          createEl('i', { class: 'bi bi-arrow-left', 'aria-hidden': 'true' }),
          'My orders',
        ]),
        print,
      ]),
      invoiceSheet(order, store),
    ];
  });
}
