// My account page (profile, addresses and password).
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the My account page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): add profile and address forms.
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'My account' }),
    EmptyState({ icon: 'person-gear', title: 'This section is being built', message: 'Check back soon.' }),
  );
}
