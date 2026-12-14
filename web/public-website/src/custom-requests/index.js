// Custom print page (send a custom 3D print request).
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the Custom print page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): add the custom print request form (POST /api/requests/).
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'Custom print' }),
    EmptyState({ icon: 'box-seam', title: 'This section is being built', message: 'Check back soon.' }),
  );
}
