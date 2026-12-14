// Home page of the public website.
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the home page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function render(container) {
  // TODO(week-1): hero, API status badge and "Start a custom print" (task W1-P3).
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'Welcome to PrintNest' }),
    EmptyState({ icon: 'house', title: 'This section is being built', message: 'Check back soon.' }),
  );
}
