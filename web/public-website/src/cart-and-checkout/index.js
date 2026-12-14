// Your cart page (cart and checkout).
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the Your cart page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): show cart items and the checkout steps.
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'Your cart' }),
    EmptyState({ icon: 'cart3', title: 'This section is being built', message: 'Check back soon.' }),
  );
}
