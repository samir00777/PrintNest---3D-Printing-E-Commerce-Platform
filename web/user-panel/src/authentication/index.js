// Log in page (customer login).
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the Log in page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): the login form arrives in task W1-U3.
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'Log in' }),
    EmptyState({ icon: 'box-arrow-in-right', title: 'This section is being built', message: 'Check back soon.' }),
  );
}
