// Admin Orders page: every order from Django, a status filter, and the
// next steps Django allows for each order (e.g. Pending -> Confirmed).
import { confirmDialog } from '@shared/components/ConfirmDialog.js';
import { Dialog } from '@shared/components/Dialog.js';
import { Input } from '@shared/components/Input.js';
import { loadInto } from '@shared/components/PageStates.js';
import { StatusPill } from '@shared/components/StatusPill.js';
import { Table } from '@shared/components/Table.js';
import { api } from '@shared/utils/api.js';
import { getChoices } from '@shared/utils/choices.js';
import { createEl } from '@shared/utils/dom.js';
import { formatDate, formatPrice } from '@shared/utils/format.js';

/** Label + value rows for the order pop-up. */
function details(rows) {
  return createEl(
    'dl',
    { class: 'grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm' },
    rows.filter(([, value]) => value).flatMap(([label, value]) => [
      createEl('dt', { class: 'text-ink-600', text: label }),
      createEl('dd', { class: 'whitespace-pre-line text-ink-900', text: value }),
    ]),
  );
}

/** What the pop-up shows about one order. */
function orderBody(order) {
  return createEl('div', { class: 'flex flex-col gap-4' }, [
    createEl('div', { class: 'flex items-center gap-2' }, [StatusPill(order.status, order.status_label), createEl('span', { class: 'text-sm', text: formatDate(order.created_at) })]),
    details([
      ['Customer', `${order.full_name} (${order.customer || 'no account'})`],
      ['Email', order.email],
      ['Phone', order.phone],
      ['Address', `${order.address}\n${order.city} ${order.postcode}`],
      ['Note', order.note],
    ]),
    createEl('ul', { class: 'border-t border-line pt-3 text-sm text-ink-900' }, order.items.map((item) =>
      createEl('li', { text: `${item.quantity} × ${item.product_name} (${item.sku}) · ${formatPrice(item.line_total)}` }),
    )),
    Number(order.discount) > 0 ? createEl('p', { class: 'text-sm text-success', text: `Coupon ${order.coupon_code}: - ${formatPrice(order.discount)}` }) : null,
    createEl('p', { class: 'font-semibold text-ink-900', text: `Total ${formatPrice(order.total)}` }),
    createEl('a', { href: `#/invoice?id=${order.id}`, target: '_blank', rel: 'noopener', class: 'inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent-700 underline underline-offset-4' }, [
      createEl('i', { class: 'bi bi-printer', 'aria-hidden': 'true' }),
      'Print invoice (opens in a new tab)',
    ]),
    order.next_statuses.length === 0 && createEl('p', { class: 'text-sm', text: 'This order is finished; its status can no longer change.' }),
  ]);
}

/**
 * Draw the Orders page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const notice = createEl('p', { role: 'status', class: 'mb-4 text-sm font-medium empty:hidden' });
  const say = (text, isError = false) => {
    notice.textContent = text;
    notice.classList.toggle('text-danger', isError);
    notice.classList.toggle('text-success', !isError);
  };
  const filter = Input({ label: 'Show', name: 'status', type: 'select', options: [{ value: '', label: 'All orders' }] });
  getChoices()
    .then((choices) => filter.input.append(...choices.order_statuses.map((s) => createEl('option', { value: s.value, text: s.label }))))
    .catch(() => {});
  const body = createEl('div');

  /** Send the new status to Django, which checks the step and fixes stock. */
  const changeStatus = async (order, status) => {
    if (status === 'cancelled') {
      const sure = await confirmDialog({ message: `Cancel order ${order.number}? Its items go back into stock.`, confirmText: 'Cancel order', cancelText: 'Keep it', danger: true });
      if (!sure) return;
    }
    try {
      const updated = await api.patch(`/orders/${order.id}/`, { status });
      say(`Order ${updated.number} is now ${updated.status_label}.`);
    } catch (error) {
      say(error.message, true);
    }
    load();
  };

  const openOrder = (order) => {
    Dialog({
      title: `Order ${order.number}`,
      body: orderBody(order),
      actions: [
        { label: 'Close', variant: 'secondary', value: '' },
        // One button per step Django allows next.
        ...order.next_statuses.map((next) => ({
          label: next.value === 'cancelled' ? 'Cancel order' : `Mark as ${next.label}`,
          variant: next.value === 'cancelled' ? 'danger' : 'primary',
          value: next.value,
        })),
      ],
      onClose: (status) => {
        if (status) changeStatus(order, status);
      },
    }).openModal();
  };

  const load = () => {
    const status = filter.getValue();
    loadInto(body, ctx, () => api.get(`/orders/${status ? `?status=${encodeURIComponent(status)}` : ''}`), (orders) =>
      Table({
        caption: 'Orders',
        rowLabel: (row) => row.number,
        columns: [
          { key: 'number', label: 'Order', mono: true },
          { key: 'created_at', label: 'Date', render: (row) => formatDate(row.created_at) },
          { key: 'full_name', label: 'Customer' },
          { key: 'status', label: 'Status', render: (row) => StatusPill(row.status, row.status_label) },
          { key: 'total', label: 'Total', align: 'right', render: (row) => formatPrice(row.total) },
        ],
        rows: orders,
        empty: { icon: 'receipt', title: status ? 'No orders with this status' : 'No orders yet' },
        actions: [{ label: 'Open', icon: 'box-arrow-up-right', onClick: openOrder }],
      }),
    );
  };
  filter.input.addEventListener('change', load);

  container.append(notice, createEl('div', { class: 'max-w-xs' }, filter), body);
  load();
}
