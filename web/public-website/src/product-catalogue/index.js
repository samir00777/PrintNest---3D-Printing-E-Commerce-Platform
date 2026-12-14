// Shop page (product catalogue: browse ready-made 3D prints).
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the Shop page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): list products from GET /api/catalog/.
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'Shop' }),
    EmptyState({ icon: 'shop', title: 'This section is being built', message: 'Check back soon.' }),
  );
}
