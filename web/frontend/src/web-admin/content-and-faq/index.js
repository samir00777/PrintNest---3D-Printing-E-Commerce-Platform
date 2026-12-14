// Admin page: pages, FAQ and banners. The page title is shown in the Topbar.
import { EmptyState } from '@shared/components/EmptyState.js';

/**
 * Draw this admin page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): edit FAQ entries and home page banners.
  container.append(EmptyState({ icon: 'file-earmark-text', title: 'This section is being built', message: 'Check back soon.' }));
}
