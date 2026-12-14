// Admin page: customer reviews to approve or hide. The page title is shown in the Topbar.
import { EmptyState } from '@shared/components/EmptyState.js';

/**
 * Draw this admin page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): list reviews with approve and hide actions.
  container.append(EmptyState({ icon: 'star', title: 'This section is being built', message: 'Check back soon.' }));
}
