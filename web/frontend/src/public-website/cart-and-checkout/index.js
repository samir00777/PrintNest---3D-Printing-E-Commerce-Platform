// Cart page: Django prices the cart (POST /api/orders/preview/) and places
// the order (POST /api/orders/). This page only shows and sends data.
import { Button } from '@shared/components/Button.js';
import { EmptyState } from '@shared/components/EmptyState.js';
import { Form } from '@shared/components/Form.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { currentUser } from '@shared/utils/auth.js';
import { createEl } from '@shared/utils/dom.js';
import { formatPrice } from '@shared/utils/format.js';
import { isLoggedIn } from '@shared/utils/jwt.js';
import { ProductMedia, productUrl } from '../product-catalogue/product-card.js';
import { clearCart, getCart, onCartChange, setQuantity } from './cart.js';

const LINK = 'font-medium text-accent-700 underline underline-offset-4';

/** Name shown for a line (Django sends no name for a product that is gone). */
const lineName = (line) => line.product_name || 'Unavailable product';

/** Quantity buttons and Remove for one line. */
function lineControls(line) {
  const minus = Button({ icon: 'dash', variant: 'secondary', size: 'sm', ariaLabel: `One less ${lineName(line)}` });
  const plus = Button({ icon: 'plus', variant: 'secondary', size: 'sm', ariaLabel: `One more ${lineName(line)}` });
  const remove = Button({ label: 'Remove', icon: 'trash', variant: 'ghost', size: 'sm', ariaLabel: `Remove ${lineName(line)}` });
  minus.addEventListener('click', () => setQuantity(line.product, line.quantity - 1));
  plus.addEventListener('click', () => setQuantity(line.product, line.quantity + 1));
  remove.addEventListener('click', () => setQuantity(line.product, 0));
  plus.disabled = !line.product_name || line.quantity >= line.stock;
  return createEl('div', { class: 'flex items-center gap-1' }, [
    minus,
    createEl('span', { class: 'w-8 text-center tabular-nums', text: String(line.quantity) }),
    plus,
    remove,
  ]);
}

/** One cart line as Django priced it. */
function cartLine(line) {
  // The picture: product photo or category art (sent by Django with the line).
  const picture = createEl('div', { class: 'size-16 shrink-0 overflow-hidden rounded-btn bg-surface', 'aria-hidden': 'true' }, [
    ProductMedia({ image: line.image, category_icon: line.category_icon, category_name: line.category_name, name: lineName(line) }, 'text-2xl'),
  ]);
  return createEl('li', { class: 'flex flex-col gap-3 border-t border-line py-4 first:border-t-0 sm:flex-row sm:items-center' }, [
    createEl('div', { class: 'flex flex-1 items-center gap-4' }, [
      picture,
      createEl('div', {}, [
        line.product_name
          ? createEl('a', { href: productUrl({ id: line.product }), class: 'font-medium text-ink-900 hover:text-brand-700 hover:underline', text: lineName(line) })
          : createEl('p', { class: 'font-medium text-ink-900', text: lineName(line) }),
        line.product_name && createEl('p', { class: 'text-sm text-ink-600', text: `${formatPrice(line.unit_price)} each` }),
        line.problem && createEl('p', { class: 'mt-1 text-sm font-medium text-danger', text: line.problem }),
      ]),
    ]),
    lineControls(line),
    createEl('p', { class: 'w-28 font-semibold tabular-nums sm:text-right', text: formatPrice(line.line_total) }),
  ]);
}

/** Checkout form, or "log in first" links. */
function checkoutSection(cart, onOrdered) {
  if (!isLoggedIn()) {
    const next = encodeURIComponent('#/cart');
    return createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, [
      createEl('h2', { class: 'text-xl', text: 'Check out' }),
      createEl('p', { class: 'mt-2 text-ink-600' }, [
        createEl('a', { href: `#/login?next=${next}`, class: LINK, text: 'Log in' }),
        ' or ',
        createEl('a', { href: `#/register?next=${next}`, class: LINK, text: 'create an account' }),
        ' to place your order. Your cart is kept.',
      ]),
    ]);
  }
  if (!cart.can_order) {
    return createEl('p', { role: 'alert', class: 'rounded-btn border border-danger bg-white px-3 py-2 text-sm font-medium text-danger', text: 'Fix the items marked in red before you check out.' });
  }

  // Fill in what we know from the login (the name is the email if none was given).
  const user = currentUser();
  const knownName = user && user.name !== user.email ? user.name : '';
  const form = Form({
    fields: [
      { name: 'full_name', label: 'Full name', required: true, autocomplete: 'name', value: knownName },
      { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email', value: user?.email },
      { name: 'phone', label: 'Phone', type: 'tel', required: true, autocomplete: 'tel' },
      { name: 'address', label: 'Address', type: 'textarea', required: true, autocomplete: 'street-address' },
      { name: 'city', label: 'City', required: true, autocomplete: 'address-level2' },
      { name: 'postcode', label: 'PIN code', required: true, autocomplete: 'postal-code', inputmode: 'numeric', maxlength: 6, helperText: '6 digits.' },
      { name: 'note', label: 'Note for us', type: 'textarea', helperText: 'Optional.' },
    ],
    submitText: `Place order (${formatPrice(cart.total)})`,
    // Only ids and quantities are sent: Django works out the price again.
    // The coupon is checked again by Django; if it stopped working, the form shows why.
    onSubmit: async (values) => onOrdered(await api.post('/orders/', { ...values, items: getCart(), coupon: cart.coupon?.code || '' }), cart.payment_note),
  });
  return createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, [
    createEl('h2', { class: 'mb-4 text-xl', text: 'Delivery details' }),
    // How to pay comes from Django (orders/services.py), like the prices.
    createEl('p', { class: 'mb-4 flex gap-2 rounded-btn bg-brand-50 px-3 py-2 text-sm text-ink-900' }, [
      createEl('i', { class: 'bi bi-cash-coin text-brand-700', 'aria-hidden': 'true' }),
      cart.payment_note,
    ]),
    form,
  ]);
}

// The coupon code typed in the cart, kept while the visitor moves around the site.
const COUPON_KEY = 'printnest.coupon';
const savedCoupon = () => sessionStorage.getItem(COUPON_KEY) || '';
const saveCoupon = (code) => (code ? sessionStorage.setItem(COUPON_KEY, code) : sessionStorage.removeItem(COUPON_KEY));

/**
 * "Have a coupon?" box: shows the applied coupon from Django, or why it
 * doesn't work, and lets the visitor apply or remove a code.
 *
 * @param {Object} cart - Cart preview from Django (coupon, coupon_error).
 * @param {function(string): void} onCode - Called with the new code ('' = remove).
 * @returns {HTMLElement}
 */
function couponBox(cart, onCode) {
  if (cart.coupon) {
    return createEl('div', { class: 'flex flex-wrap items-center justify-between gap-2 rounded-btn bg-success/10 px-3 py-2 text-sm' }, [
      createEl('p', { class: 'flex items-center gap-2 font-medium text-success' }, [
        createEl('i', { class: 'bi bi-ticket-perforated', 'aria-hidden': 'true' }),
        createEl('span', { text: `${cart.coupon.code} applied${cart.coupon.description ? `: ${cart.coupon.description}` : ''}` }),
      ]),
      Button({ label: 'Remove', variant: 'ghost', size: 'sm', ariaLabel: `Remove coupon ${cart.coupon.code}`, onClick: () => onCode('') }),
    ]);
  }
  const input = createEl('input', {
    id: 'coupon-code', name: 'coupon', autocomplete: 'off', maxlength: 30, value: savedCoupon(),
    class: 'min-h-11 min-w-0 flex-1 rounded-btn border border-line bg-white px-3 uppercase',
    'aria-describedby': cart.coupon_error ? 'coupon-error' : false,
    'aria-invalid': cart.coupon_error ? 'true' : false,
  });
  const form = createEl('form', { class: 'flex gap-2', novalidate: true }, [
    input,
    Button({ label: 'Apply', type: 'submit', variant: 'secondary' }),
  ]);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onCode(input.value.trim());
  });
  return createEl('div', {}, [
    createEl('label', { for: 'coupon-code', class: 'mb-1 block text-sm font-medium', text: 'Have a coupon?' }),
    form,
    cart.coupon_error ? createEl('p', { id: 'coupon-error', role: 'alert', class: 'mt-1 text-sm text-danger', text: cart.coupon_error }) : null,
  ]);
}

/** One "label ... amount" row of the cart summary. */
function summaryRow(label, value, extra = 'text-ink-600') {
  return createEl('div', { class: `flex justify-between ${extra}` }, [
    createEl('dt', { text: label }),
    createEl('dd', { class: 'tabular-nums', text: value }),
  ]);
}

/** Thank-you box after Django saved the order, with how to pay (from Django). */
function orderPlaced(order, paymentNote) {
  return createEl('div', { role: 'status', class: 'rounded-card bg-white p-6 text-center shadow-soft' }, [
    createEl('i', { class: 'bi bi-bag-check text-4xl text-success', 'aria-hidden': 'true' }),
    createEl('h2', { class: 'mt-2 text-2xl', text: 'Thank you! Your order is placed.' }),
    createEl('p', { class: 'mt-2 text-ink-600' }, [
      'Order number ',
      createEl('span', { class: 'font-mono font-semibold text-ink-900', text: order.number }),
      ` · total ${formatPrice(order.total)}`,
    ]),
    paymentNote && createEl('p', { class: 'mt-1 text-ink-600', text: paymentNote }),
    createEl('a', { href: '#/orders', class: `${LINK} mt-4 inline-block`, text: 'See my orders' }),
  ]);
}

/**
 * Draw the Cart page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const body = createEl('div');
  container.append(createEl('h1', { class: 'mb-6 text-3xl', text: 'Cart' }), body);

  const showOrdered = (order, paymentNote) => {
    // Stop first: otherwise emptying the cart reloads it and hides the thank-you.
    stopWatching();
    clearCart();
    saveCoupon('');
    body.replaceChildren(orderPlaced(order, paymentNote));
  };

  const draw = (cart) => {
    if (cart.lines.length === 0) {
      return EmptyState({
        icon: 'cart3',
        title: 'Your cart is empty',
        message: 'Find something you like in the shop.',
        action: createEl('a', { href: '#/shop', class: LINK, text: 'Go to the shop' }),
      });
    }
    return createEl('div', { class: 'grid items-start gap-6 lg:grid-cols-[1fr_24rem]' }, [
      createEl('section', { 'aria-label': 'Items', class: 'rounded-card bg-white px-6 py-2 shadow-soft' }, [
        createEl('ul', {}, cart.lines.map(cartLine)),
        // All the amounts are worked out by Django.
        createEl('dl', { class: 'border-t border-line py-4' }, [
          summaryRow('Items', formatPrice(cart.subtotal)),
          cart.coupon && Number(cart.discount) > 0 ? summaryRow(`Coupon ${cart.coupon.code}`, `- ${formatPrice(cart.discount)}`, 'text-success') : null,
          summaryRow('Delivery', Number(cart.delivery_fee) === 0 ? 'Free' : formatPrice(cart.delivery_fee)),
          summaryRow('Total', formatPrice(cart.total), 'mt-2 text-lg font-semibold text-ink-900'),
        ]),
        createEl('div', { class: 'border-t border-line py-4' }, couponBox(cart, (code) => {
          saveCoupon(code);
          load();
        })),
      ]),
      checkoutSection(cart, showOrdered),
    ]);
  };

  const load = () => loadInto(body, ctx, () => api.post('/orders/preview/', { items: getCart(), coupon: savedCoupon() }, { auth: false }), draw);

  // Any change to the cart (+, -, Remove) asks Django for the new prices.
  const stopWatching = onCartChange(() => load());
  ctx.onLeave(stopWatching);
  load();
}
