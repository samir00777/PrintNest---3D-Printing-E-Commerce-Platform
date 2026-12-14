// Track your order page (look up an order's status).
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the Track your order page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): add the order lookup form (order ID + email).
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'Track your order' }),
    EmptyState({ icon: 'truck', title: 'This section is being built', message: 'Check back soon.' }),
  );
}
