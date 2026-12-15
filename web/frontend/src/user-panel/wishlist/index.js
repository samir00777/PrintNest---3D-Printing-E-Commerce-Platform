// My wishlist (#/wishlist): the products this customer saved, from Django
// (GET /api/catalog/wishlist/). The heart on a card removes it again.
import { EmptyState } from '@shared/components/EmptyState.js';
import { loadInto } from '@shared/components/PageStates.js';
import { createEl } from '@shared/utils/dom.js';
import { ProductCard } from '../../public-website/product-catalogue/product-card.js';
import { getWishlist } from '../../public-website/product-catalogue/wishlist.js';

const LINK = 'font-medium text-accent-700 underline underline-offset-4';

const emptyWishlist = () =>
  EmptyState({
    icon: 'heart',
    title: 'Your wishlist is empty',
    message: 'Tap the heart on any product to save it for later.',
    action: createEl('a', { href: '#/shop', class: LINK, text: 'Go to the shop' }),
  });

/**
 * Draw the wishlist page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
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
  const count = createEl('p', { class: 'mb-6 text-ink-600 outline-none', tabindex: '-1' });
  const body = createEl('div');
  container.append(createEl('h1', { class: 'mb-1 text-3xl', text: 'My wishlist' }), count, status, body);

  const setCount = (n) => {
    count.textContent = n === 1 ? '1 saved product' : `${n} saved products`;
  };

  loadInto(body, ctx, getWishlist, (items) => {
    setCount(items.length);
    if (!items.length) return emptyWishlist();

    const grid = createEl('div', { class: 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4' });
    for (const { product } of items) {
      const card = ProductCard(product, {
        announce,
        // Un-hearted: Django removed it, so take the card off the page.
        onWishlistChange: (saved) => {
          if (saved) return;
          card.remove();
          setCount(grid.children.length);
          count.focus(); // the button is gone: keep keyboard users on the page
          if (!grid.children.length) body.replaceChildren(emptyWishlist());
        },
      });
      grid.append(card);
    }
    return grid;
  });
}
