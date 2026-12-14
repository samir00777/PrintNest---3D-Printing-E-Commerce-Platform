// Admin page: AI assistant for staff. The page title is shown in the Topbar.
import { EmptyState } from '@shared/components/EmptyState.js';

/**
 * Draw this admin page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): design the assistant (needs approval of any AI service first).
  container.append(EmptyState({ icon: 'stars', title: 'This section is being built', message: 'Check back soon.' }));
}
