// Admin page: all customer orders and their status. The page title is shown in the Topbar.
import { EmptyState } from '@shared/components/EmptyState.js';

/**
 * Draw this admin page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): list orders and let staff change their status.
  container.append(EmptyState({ icon: 'receipt', title: 'This section is being built', message: 'Check back soon.' }));
}
