// Create an account page (customer sign-up).
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the Create an account page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-2): add the sign-up form (POST /api/auth/register).
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'Create an account' }),
    EmptyState({ icon: 'person-plus', title: 'This section is being built', message: 'Check back soon.' }),
  );
}
