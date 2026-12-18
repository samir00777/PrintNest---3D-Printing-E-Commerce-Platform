// Product picture, badges and the product card used by the home, shop,
// product and wishlist pages. All values (price, stock, category) come from Django.
import { Stars } from '@shared/components/Stars.js';
import { Button } from '@shared/components/Button.js';
import { createEl } from '@shared/utils/dom.js';
import { formatPrice } from '@shared/utils/format.js';
import { addToCart } from '../cart-and-checkout/cart.js';
import { WishlistButton } from './wishlist.js';

// Category colours for products without a photo. Full class names are
// written out so Tailwind finds them when it scans this file.
const ART_COLOURS = [
  'from-orange-100 to-amber-50 text-orange-600',
  'from-sky-100 to-cyan-50 text-sky-700',
  'from-emerald-100 to-lime-50 text-emerald-700',
  'from-violet-100 to-fuchsia-50 text-violet-700',
  'from-rose-100 to-pink-50 text-rose-600',
  'from-teal-100 to-emerald-50 text-teal-700',
  'from-indigo-100 to-blue-50 text-indigo-600',
  'from-yellow-100 to-orange-50 text-amber-700',
];

/** Same category -> same colour, worked out from the category name. */
function artColour(key = '') {
  let sum = 0;
  for (const char of key) sum += char.charCodeAt(0);
  return ART_COLOURS[sum % ART_COLOURS.length];
}

/** Link to a product's own page. */
export const productUrl = (product) => `#/product?id=${encodeURIComponent(product.id)}`;

/** Link that opens the request form for a sold-out product. */
export const restockUrl = (product) => `#/request?kind=restock&product=${encodeURIComponent(product.id)}`;

/**
 * A coloured tile with a big category icon (used when there is no photo,
 * and for category tiles).
 *
 * @param {string} icon - Bootstrap icon name, e.g. "laptop".
 * @param {string} key - Picks the colour, e.g. the category name.
 * @param {string} [size='text-7xl'] - Tailwind text size of the icon.
 * @returns {HTMLElement}
 */
export function ProductArt(icon, key, size = 'text-7xl') {
  return createEl('div', { class: `pn-art flex h-full w-full items-center justify-center bg-linear-to-br ${artColour(key)}` }, [
    createEl('i', { class: `pn-art__icon bi bi-${icon || 'box-seam'} ${size}`, 'aria-hidden': 'true' }),
  ]);
}

/**
 * The product photo, or the category art when there is none.
 *
 * @param {Object} product - Product JSON from Django.
 * @param {string} [iconSize] - Icon size for the art, e.g. "text-8xl".
 * @returns {HTMLElement}
 */
export function ProductMedia(product, iconSize) {
  if (product.image) {
    // alt is empty: the product name is right next to the picture.
    return createEl('img', { src: product.image, alt: '', loading: 'lazy', class: 'h-full w-full object-cover' });
  }
  return ProductArt(product.category_icon, product.category_name || product.name, iconSize);
}

/**
 * "Sold out", "Only 3 left" or "Featured" badge, or null.
 *
 * @param {Object} product
 * @returns {HTMLElement|null}
 */
export function StockBadge(product) {
  const badge = (text, colours) =>
    createEl('span', { class: `rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${colours}`, text });
  if (!product.in_stock) return badge('Sold out', 'bg-ink-900 text-white');
  if (product.stock <= 5) return badge(`Only ${product.stock} left`, 'bg-warning text-white');
  if (product.is_featured) return badge('Bestseller', 'bg-brand-700 text-white');
  return null;
}

/**
 * Product card for grids.
 *
 * @param {Object} product - Product JSON from Django.
 * @param {Object} [options]
 * @param {(text: string) => void} [options.announce] - Tells screen readers what happened.
 * @param {(saved: boolean) => void} [options.onWishlistChange] - Called after the heart was clicked.
 * @returns {HTMLElement} An <article>.
 */
export function ProductCard(product, { announce = () => {}, onWishlistChange } = {}) {
  const soldOut = !product.in_stock;

  const action = soldOut
    ? createEl(
        'a',
        {
          href: restockUrl(product),
          class:
            'inline-flex min-h-11 items-center gap-1.5 rounded-btn border border-brand-700 px-3 text-sm font-medium text-brand-700 hover:bg-brand-50',
          'aria-label': `Request ${product.name}`,
        },
        [createEl('i', { class: 'bi bi-bell', 'aria-hidden': 'true' }), 'Request'],
      )
    : Button({
        label: 'Add',
        icon: 'cart-plus',
        size: 'sm',
        ariaLabel: `Add ${product.name} to cart`,
        onClick: () => {
          addToCart(product.id);
          announce(`${product.name} added to your cart.`);
        },
      });

  const badge = StockBadge(product);

  return createEl(
    'article',
    {
      class:
        'pn-reveal group flex flex-col overflow-hidden rounded-card bg-white shadow-soft ring-1 ring-line/70 transition hover:-translate-y-0.5 hover:shadow-lg',
    },
    [
      // overflow-hidden keeps the 4:3 box: a tall photo would stretch it otherwise.
      createEl('div', { class: 'relative aspect-[4/3] overflow-hidden bg-surface' }, [
        // The picture links to the product page too. It is skipped by Tab (the name
        // below is the keyboard link) but still has a name for screen readers.
        createEl('a', { href: productUrl(product), tabindex: '-1', 'aria-label': product.name, class: `block h-full ${soldOut ? 'opacity-60 grayscale' : ''}` }, [
          ProductMedia(product),
        ]),
        badge && createEl('div', { class: 'absolute left-3 top-3' }, badge),
        createEl('div', { class: 'absolute right-2 top-2' }, WishlistButton(product, { announce, onChange: onWishlistChange })),
      ]),
      createEl('div', { class: 'flex flex-1 flex-col p-4' }, [
        createEl('p', {
          class: 'text-xs font-medium uppercase tracking-wide text-ink-600',
          text: `${product.category_name || 'PrintNest'} · ${product.material_label}`,
        }),
        createEl('h3', { class: 'mt-1 text-lg leading-snug' }, [
          createEl('a', { href: productUrl(product), class: 'inline-block py-2.5 hover:text-brand-700 hover:underline', text: product.name }),
        ]),
        // Star rating from Django (only when the product has reviews).
        product.review_count ? Stars(product.rating_average, { count: product.review_count }) : null,
        createEl('div', { class: 'mt-auto flex flex-wrap items-center justify-between gap-2 pt-2' }, [
          createEl('p', { class: 'text-xl font-semibold tabular-nums text-ink-900', text: formatPrice(product.price) }),
          action,
        ]),
      ]),
    ],
  );
}

/**
 * A responsive grid of product cards.
 *
 * @param {Array<Object>} products
 * @param {Object} [options] - Passed to every ProductCard.
 * @param {string} [options.columns] - Tailwind grid column classes.
 * @returns {HTMLElement}
 */
export function ProductGrid(products, { columns = 'sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4', ...options } = {}) {
  return createEl('div', { class: `grid gap-5 ${columns}` }, products.map((product) => ProductCard(product, options)));
}
