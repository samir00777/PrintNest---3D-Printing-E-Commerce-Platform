// My orders page (the customer's orders and their status).
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the My orders page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): list orders from GET /api/orders/.
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'My orders' }),
    EmptyState({ icon: 'bag-check', title: 'This section is being built', message: 'Check back soon.' }),
  );
}
