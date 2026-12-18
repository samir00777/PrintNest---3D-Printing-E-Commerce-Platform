// Track order page: order number + email -> Django (POST /api/orders/track/)
// answers with the status. No login needed.
import { Form } from '@shared/components/Form.js';
import { OrderTimeline } from '@shared/components/OrderTimeline.js';
import { StatusPill } from '@shared/components/StatusPill.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { formatDate, formatPrice } from '@shared/utils/format.js';

/** The result card for a found order. */
function trackedOrder(order) {
  return createEl('section', { 'aria-label': `Order ${order.number}`, class: 'mt-6 rounded-card bg-white p-6 shadow-soft' }, [
    createEl('div', { class: 'flex flex-wrap items-center justify-between gap-2' }, [
      createEl('p', { class: 'font-mono text-lg font-semibold', text: order.number }),
      StatusPill(order.status, order.status_label),
    ]),
    createEl('p', { class: 'mt-1 text-sm text-ink-600', text: `Ordered ${formatDate(order.created_at)} · last update ${formatDate(order.updated_at)}` }),
    OrderTimeline(order.timeline),
    createEl('ul', { class: 'mt-4 list-inside list-disc text-ink-900' }, order.items.map((item) => createEl('li', { text: `${item.quantity} × ${item.product_name}` }))),
    Number(order.discount) > 0 ? createEl('p', { class: 'mt-4 text-sm text-success', text: `Coupon ${order.coupon_code}: - ${formatPrice(order.discount)}` }) : null,
    createEl('p', { class: 'font-semibold', text: `Total ${formatPrice(order.total)}` }),
  ]);
}

/**
 * Draw the Track order page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const result = createEl('div', { 'aria-live': 'polite' });

  const form = Form({
    fields: [
      // The link in order emails fills in the number (#/track-order?number=PN-...).
      { name: 'number', label: 'Order number', required: true, placeholder: 'PN-XXXXXXXX', helperText: 'It is in your order confirmation email.', value: ctx.query.number || '' },
      { name: 'email', label: 'Email used for the order', type: 'email', required: true, autocomplete: 'email' },
    ],
    submitText: 'Track order',
    onSubmit: async (values) => {
      result.replaceChildren();
      // A 404 ("No order matches...") is shown by the form as its error.
      const order = await api.post('/orders/track/', values, { auth: false });
      if (ctx.isCurrent()) result.replaceChildren(trackedOrder(order));
    },
  });

  container.append(
    createEl('div', { class: 'mx-auto max-w-2xl' }, [
      createEl('h1', { class: 'text-3xl', text: 'Track order' }),
      createEl('p', { class: 'mb-6 mt-2 text-ink-600', text: 'Enter your order number and email to see where your order is.' }),
      createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, form),
      result,
    ]),
  );
}
