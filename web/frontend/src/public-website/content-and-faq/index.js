// Frequently asked questions page (FAQ from the content app).
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the Frequently asked questions page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): load FAQ entries from GET /api/content/.
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'Frequently asked questions' }),
    EmptyState({ icon: 'question-circle', title: 'This section is being built', message: 'Check back soon.' }),
  );
}
