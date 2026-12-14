// Admin login page (form + dev login). Filled in by task W1-A4.
import { EmptyState } from '@shared/components/EmptyState.js';

/**
 * Draw the admin login page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-1): staff login form and dev login (task W1-A4).
  container.append(EmptyState({ icon: 'shield-lock', title: 'This section is being built', message: 'Check back soon.' }));
}
