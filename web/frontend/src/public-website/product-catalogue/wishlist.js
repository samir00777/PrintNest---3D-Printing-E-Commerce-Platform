// Wishlist: Django stores each customer's saved products (/api/catalog/wishlist/).
// This file only sends the heart clicks and draws the heart button.
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { isLoggedIn } from '@shared/utils/jwt.js';
import { loginPathFor } from '../../user-panel/common/auth-guard.js';

/**
 * The logged-in customer's saved products, newest first.
 *
 * @returns {Promise<Array<{product: Object, added_at: string}>>}
 */
export const getWishlist = () => api.get('/catalog/wishlist/');

/**
 * Save a product to the wishlist, or remove it.
 *
 * @param {number} productId
 * @param {boolean} save - true to save, false to remove.
 * @returns {Promise<void>}
 */
export async function setSaved(productId, save) {
  if (save) await api.post('/catalog/wishlist/', { product: productId });
  else await api.delete(`/catalog/wishlist/${productId}/`);
}

/**
 * Heart button that saves or removes a product. Visitors are sent to the
 * login page first and come back to the same page afterwards.
 *
 * @param {Object} product - Product JSON (uses id, name and in_wishlist).
 * @param {Object} [options]
 * @param {(text: string) => void} [options.announce] - Screen reader message.
 * @param {(saved: boolean) => void} [options.onChange] - Called after Django saved the change.
 * @param {boolean} [options.withText=false] - Show the label as text next to the heart.
 * @returns {HTMLButtonElement}
 */
export function WishlistButton(product, { announce = () => {}, onChange, withText = false } = {}) {
  let saved = Boolean(product.in_wishlist);
  const icon = createEl('i', { 'aria-hidden': 'true' });
  const text = createEl('span', { class: withText ? '' : 'sr-only' });

  const button = createEl(
    'button',
    {
      type: 'button',
      class: withText
        ? 'inline-flex min-h-12 items-center justify-center gap-2 rounded-btn border border-line bg-white px-5 font-medium text-ink-900 hover:bg-surface disabled:opacity-60'
        : 'flex size-11 items-center justify-center rounded-full bg-white/95 text-xl shadow-soft hover:scale-105 disabled:opacity-60',
    },
    [icon, text],
  );

  // The label says what a click will do, so screen readers hear "Remove" once it is saved.
  const draw = () => {
    icon.className = saved ? 'bi bi-heart-fill text-rose-600' : 'bi bi-heart text-ink-600';
    if (withText) text.textContent = saved ? 'Remove from wishlist' : 'Save to wishlist';
    else text.textContent = saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`;
  };
  draw();

  button.addEventListener('click', async () => {
    if (!isLoggedIn()) {
      window.location.hash = loginPathFor(window.location.hash || '#/shop');
      return;
    }
    button.disabled = true;
    try {
      await setSaved(product.id, !saved);
      saved = !saved;
      draw();
      announce(saved ? `${product.name} saved to your wishlist.` : `${product.name} removed from your wishlist.`);
      onChange?.(saved);
    } catch (error) {
      announce(`Could not update the wishlist: ${error.message}`);
    } finally {
      button.disabled = false;
    }
  });

  return button;
}
