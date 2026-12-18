// My orders page: the customer's orders and custom print requests from
// Django. Cancelling and answering quotes are Django actions too.
import { Button } from '@shared/components/Button.js';
import { confirmDialog } from '@shared/components/ConfirmDialog.js';
import { EmptyState } from '@shared/components/EmptyState.js';
import { loadInto } from '@shared/components/PageStates.js';
import { OrderTimeline } from '@shared/components/OrderTimeline.js';
import { StatusPill } from '@shared/components/StatusPill.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { formatDate, formatPrice } from '@shared/utils/format.js';

const CARD = 'rounded-card bg-white p-5 shadow-soft';
const LINK = 'font-medium text-accent-700 underline underline-offset-4';

/** Run a Django action from a button and show its error in `notice`. */
async function runAction(button, notice, action) {
  notice.textContent = '';
  button.setLoading(true);
  try {
    await action();
  } catch (error) {
    notice.textContent = error.message;
    button.setLoading(false);
  }
}

/** One order card, with Cancel while Django still allows it (pending). */
function orderCard(order, notice, reload) {
  let cancel = null;
  if (order.status === 'pending') {
    cancel = Button({ label: 'Cancel order', icon: 'x-circle', variant: 'secondary', size: 'sm', ariaLabel: `Cancel order ${order.number}` });
    cancel.addEventListener('click', async () => {
      const sure = await confirmDialog({ message: `Cancel order ${order.number}?`, confirmText: 'Cancel order', cancelText: 'Keep it', danger: true });
      if (sure) runAction(cancel, notice, async () => { await api.post(`/orders/${order.id}/cancel/`); reload(); });
    });
  }
  return createEl('article', { class: `pn-reveal ${CARD}`, 'aria-label': `Order ${order.number}` }, [
    createEl('div', { class: 'flex flex-wrap items-center justify-between gap-2' }, [
      createEl('p', { class: 'font-mono font-semibold', text: order.number }),
      StatusPill(order.status, order.status_label),
    ]),
    createEl('p', { class: 'mt-1 text-sm text-ink-600', text: `Ordered ${formatDate(order.created_at)}` }),
    OrderTimeline(order.timeline),
    createEl('ul', { class: 'mt-3 text-sm text-ink-900' }, order.items.map((item) =>
      createEl('li', { text: `${item.quantity} × ${item.product_name} (${formatPrice(item.line_total)})` }),
    )),
    createEl('div', { class: 'mt-3 flex flex-wrap items-center justify-between gap-2' }, [
      Number(order.discount) > 0 ? createEl('p', { class: 'text-sm text-success', text: `Coupon ${order.coupon_code}: - ${formatPrice(order.discount)}` }) : null,
      createEl('p', { class: 'font-semibold', text: `Total ${formatPrice(order.total)}` }),
      createEl('a', { href: `#/invoice?id=${order.id}`, class: `${LINK} inline-flex min-h-11 items-center gap-1 text-sm`, 'aria-label': `Invoice for order ${order.number}` }, [
        createEl('i', { class: 'bi bi-receipt', 'aria-hidden': 'true' }),
        'Invoice',
      ]),
      cancel,
    ]),
  ]);
}

/** One custom request card, with Accept / Decline when there is a quote. */
function requestCard(request, notice, reload) {
  const answer = (verb) => {
    const button = Button({
      label: verb === 'accept' ? 'Accept quote' : 'Decline',
      variant: verb === 'accept' ? 'primary' : 'secondary',
      size: 'sm',
      ariaLabel: `${verb === 'accept' ? 'Accept quote for' : 'Decline quote for'} ${request.title}`,
    });
    button.addEventListener('click', () =>
      runAction(button, notice, async () => { await api.post(`/requests/${request.id}/${verb}/`); reload(); }),
    );
    return button;
  };
  const hasQuote = request.status === 'quoted';

  return createEl('article', { class: CARD, 'aria-label': request.title }, [
    createEl('div', { class: 'flex flex-wrap items-center justify-between gap-2' }, [
      createEl('p', { class: 'font-semibold', text: request.title }),
      StatusPill(request.status, request.status_label),
    ]),
    createEl('p', { class: 'mt-1 text-sm text-ink-600', text: `${request.kind_label} · sent ${formatDate(request.created_at)} · ${request.quantity} × ${request.material_label}` }),
    request.quoted_price && createEl('p', { class: 'mt-3 font-semibold', text: `Quote: ${formatPrice(request.quoted_price)}` }),
    request.reply && createEl('p', { class: 'mt-2 whitespace-pre-line rounded-btn bg-surface p-3 text-sm text-ink-900', text: request.reply }),
    hasQuote && createEl('div', { class: 'mt-3 flex flex-wrap gap-2' }, [answer('accept'), answer('decline')]),
  ]);
}

/**
 * Draw the My orders page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const notice = createEl('p', { role: 'alert', class: 'mb-4 text-sm font-medium text-danger empty:hidden' });
  const orders = createEl('div');
  const requests = createEl('div');

  const loadOrders = () =>
    loadInto(orders, ctx, () => api.get('/orders/'), (list) =>
      list.length
        ? createEl('div', { class: 'grid gap-4 md:grid-cols-2' }, list.map((order) => orderCard(order, notice, loadOrders)))
        : EmptyState({ icon: 'bag', title: 'No orders yet', action: createEl('a', { href: '#/shop', class: `${LINK} inline-flex min-h-11 items-center`, text: 'Go to the shop' }) }),
    );
  const loadRequests = () =>
    loadInto(requests, ctx, () => api.get('/requests/'), (list) =>
      list.length
        ? createEl('div', { class: 'grid gap-4 md:grid-cols-2' }, list.map((request) => requestCard(request, notice, loadRequests)))
        : EmptyState({ icon: 'lightbulb', title: 'No requests yet', action: createEl('a', { href: '#/request', class: `${LINK} inline-flex min-h-11 items-center`, text: 'Request a product' }) }),
    );

  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'My orders' }),
    notice,
    orders,
    createEl('h2', { class: 'mb-4 mt-10 text-2xl', text: 'My requests' }),
    requests,
  );
  loadOrders();
  loadRequests();
}
