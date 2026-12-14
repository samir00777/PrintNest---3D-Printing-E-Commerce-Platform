// Admin page: custom 3D print requests and quotes. The page title is shown in the Topbar.
import { EmptyState } from '@shared/components/EmptyState.js';

/**
 * Draw this admin page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): list requests and send quotes.
  container.append(EmptyState({ icon: 'rulers', title: 'This section is being built', message: 'Check back soon.' }));
}
