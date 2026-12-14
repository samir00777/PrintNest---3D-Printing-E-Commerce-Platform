// My reviews page (reviews the customer has written).
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the My reviews page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): list and write product reviews.
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'My reviews' }),
    EmptyState({ icon: 'star', title: 'This section is being built', message: 'Check back soon.' }),
  );
}
