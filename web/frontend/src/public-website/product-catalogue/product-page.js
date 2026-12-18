// Product page (#/product?id=5): one product from Django with a big picture,
// stock, quantity + Add to cart (or Request it when sold out), the wishlist
// heart and more products from the same category.
import { Button } from '@shared/components/Button.js';
import { EmptyState } from '@shared/components/EmptyState.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { formatPrice } from '@shared/utils/format.js';
import { addToCart } from '../cart-and-checkout/cart.js';
import { ProductGrid, ProductMedia, StockBadge, restockUrl } from './product-card.js';
import { ReviewsSection } from './reviews.js';
import { WishlistButton } from './wishlist.js';

const MAX_PER_ORDER = 100;

/** "Shop / Toys & fidgets / Flexi dragon" links. */
function breadcrumb(product) {
  const link = (href, text) => createEl('a', { href, class: 'inline-flex min-h-11 items-center hover:text-brand-700 hover:underline', text });
  const sep = () => createEl('i', { class: 'bi bi-chevron-right text-xs', 'aria-hidden': 'true' });
  return createEl('nav', { 'aria-label': 'Breadcrumb', class: 'mb-6 flex flex-wrap items-center gap-2 text-sm text-ink-600' }, [
    link('#/shop', 'Shop'),
    product.category_slug && sep(),
    product.category_slug && link(`#/shop?category=${encodeURIComponent(product.category_slug)}`, product.category_name),
    sep(),
    createEl('span', { 'aria-current': 'page', class: 'text-ink-900', text: product.name }),
  ]);
}

/** − [2] + quantity picker. Django checks the stock again when ordering. */
function quantityPicker(max) {
  let value = 1;
  const output = createEl('output', { class: 'w-10 text-center text-lg font-semibold tabular-nums', 'aria-live': 'polite', text: '1' });
  const step = (by) => {
    value = Math.min(Math.max(1, value + by), max);
    output.textContent = String(value);
  };
  const stepButton = (by, icon, label) =>
    createEl('button', { type: 'button', class: 'flex size-11 items-center justify-center rounded-btn hover:bg-surface', 'aria-label': label, on: { click: () => step(by) } }, [
      createEl('i', { class: `bi bi-${icon}`, 'aria-hidden': 'true' }),
    ]);
  const picker = createEl('div', { role: 'group', 'aria-label': 'Quantity', class: 'inline-flex items-center rounded-btn border border-line bg-white' }, [
    stepButton(-1, 'dash-lg', 'One less'),
    output,
    stepButton(1, 'plus-lg', 'One more'),
  ]);
  picker.getValue = () => value;
  return picker;
}

/** Notes under the buy button (shop facts, not product data). */
const promises = () =>
  createEl(
    'ul',
    { class: 'mt-6 grid gap-2 border-t border-line pt-6 text-sm text-ink-600' },
    [
      ['truck', 'Ships in 2-3 working days'],
      ['lightbulb', 'Need another size or colour? Send a request'],
    ].map(([icon, text]) => createEl('li', { class: 'flex items-center gap-2' }, [createEl('i', { class: `bi bi-${icon} text-accent-700`, 'aria-hidden': 'true' }), text])),
  );

/** The buy box: price, stock, quantity and buttons. */
function buyBox(product, announce) {
  const wishlist = WishlistButton(product, { announce, withText: true });
  const children = [
    createEl('p', { class: 'text-sm font-medium uppercase tracking-wide text-accent-700', text: product.category_name || 'PrintNest' }),
    createEl('h1', { class: 'mt-1 text-3xl leading-tight sm:text-4xl', text: product.name }),
    createEl('p', { class: 'mt-4 font-heading text-3xl font-bold tabular-nums text-ink-900', text: formatPrice(product.price) }),
    createEl('div', { class: 'mt-3 flex flex-wrap items-center gap-2 text-sm' }, [
      product.in_stock
        ? createEl('span', { class: 'inline-flex items-center gap-1 font-medium text-success' }, [
            createEl('i', { class: 'bi bi-check-circle-fill', 'aria-hidden': 'true' }),
            `In stock (${product.stock})`,
          ])
        : StockBadge(product),
      createEl('span', { class: 'rounded-full bg-surface px-2.5 py-1 text-ink-600', text: product.material_label }),
      createEl('span', { class: 'font-mono text-xs text-ink-600', text: product.sku }),
    ]),
    product.description && createEl('p', { class: 'mt-5 whitespace-pre-line text-ink-900', text: product.description }),
  ];

  if (product.in_stock) {
    const picker = quantityPicker(Math.min(product.stock, MAX_PER_ORDER));
    const add = Button({
      label: 'Add to cart',
      icon: 'cart-plus',
      size: 'lg',
      className: 'flex-1',
      onClick: () => {
        addToCart(product.id, picker.getValue());
        announce(`${picker.getValue()} × ${product.name} added to your cart.`);
      },
    });
    children.push(
      createEl('div', { class: 'mt-6 flex flex-wrap items-center gap-3' }, [picker, add, wishlist]),
      createEl('a', { href: '#/cart', class: 'mt-3 inline-block text-sm font-medium text-accent-700 underline underline-offset-4', text: 'Go to cart' }),
    );
  } else {
    children.push(
      createEl('div', { class: 'mt-6 rounded-card border border-brand-500/40 bg-brand-50 p-4' }, [
        createEl('p', { class: 'font-medium text-ink-900', text: 'Sold out right now' }),
        createEl('p', { class: 'mt-1 text-sm text-ink-600', text: 'Ask us to print one for you. We reply with the price and the date.' }),
        createEl('div', { class: 'mt-4 flex flex-wrap gap-3' }, [
          createEl(
            'a',
            { href: restockUrl(product), class: 'inline-flex min-h-12 items-center gap-2 rounded-btn bg-brand-700 px-5 font-medium text-white hover:brightness-95' },
            [createEl('i', { class: 'bi bi-bell', 'aria-hidden': 'true' }), 'Request this item'],
          ),
          wishlist,
        ]),
      ]),
    );
  }
  children.push(promises());
  return createEl('div', {}, children);
}

/**
 * Draw the product page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context (ctx.query.id is the product id).
 * @returns {void}
 */
export function render(container, ctx) {
  const status = createEl('p', { role: 'status', class: 'sr-only' });
  const announce = (text) => {
    status.textContent = '';
    window.setTimeout(() => {
      status.textContent = text;
    }, 50);
  };
  const body = createEl('div');
  const related = createEl('section', { 'aria-labelledby': 'related-title', class: 'mt-14 empty:hidden' });
  container.append(status, body, related);

  const id = Number.parseInt(ctx.query.id, 10);
  const notFound = () =>
    EmptyState({
      icon: 'box-seam',
      title: 'Product not found',
      message: 'It may have been removed from the shop.',
      action: createEl('a', { href: '#/shop', class: 'font-medium text-accent-700 underline', text: 'Back to the shop' }),
    });
  if (!Number.isInteger(id) || id < 1) {
    body.append(notFound());
    return;
  }

  loadInto(
    body,
    ctx,
    () => api.get(`/catalog/products/${id}/`).catch((error) => (error.status === 404 ? null : Promise.reject(error))),
    (product) => {
      if (!product) return notFound();
      document.title = `${product.name} · PrintNest`;
      if (product.category_slug) showRelated(product);
      return [
        breadcrumb(product),
        createEl('div', { class: 'grid gap-8 lg:grid-cols-2 lg:gap-12' }, [
          createEl('div', { class: `aspect-square overflow-hidden rounded-card bg-white shadow-soft ${product.in_stock ? '' : 'opacity-70 grayscale'}` }, [
            ProductMedia(product, 'text-[10rem]'),
          ]),
          buyBox(product, announce),
        ]),
        ReviewsSection(product, ctx),
      ];
    },
  );

  // "More in Toys & fidgets": 4 other products from the same category.
  function showRelated(product) {
    api
      .get(`/catalog/products/?category=${encodeURIComponent(product.category_slug)}`)
      .then((products) => {
        const others = products.filter((p) => p.id !== product.id).slice(0, 4);
        if (!ctx.isCurrent() || !others.length) return;
        related.replaceChildren(
          createEl('h2', { id: 'related-title', class: 'mb-5 text-2xl', text: `More in ${product.category_name}` }),
          ProductGrid(others, { announce, columns: 'sm:grid-cols-2 lg:grid-cols-4' }),
        );
      })
      .catch(() => {}); // extra section only: no error message needed
  }
}
