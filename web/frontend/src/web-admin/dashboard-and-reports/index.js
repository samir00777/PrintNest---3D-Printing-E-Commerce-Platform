// Admin page: dashboard and reports (sales, orders, stock). The page title is shown in the Topbar.
import { EmptyState } from '@shared/components/EmptyState.js';

/**
 * Draw this admin page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): add sales and order summary cards.
  container.append(EmptyState({ icon: 'speedometer2', title: 'This section is being built', message: 'Check back soon.' }));
}
