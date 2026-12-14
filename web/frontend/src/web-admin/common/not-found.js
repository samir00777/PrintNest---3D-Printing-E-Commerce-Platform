// 404 page shown by the router for unknown admin routes.
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the "Page not found" page (the title is shown in the Topbar).
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function renderNotFound(container) {
  container.append(
    EmptyState({
      icon: 'signpost-split',
      title: "We couldn't find that page",
      message: 'Pick a section from the menu.',
      action: createEl('a', {
        href: '#/admin/dashboard',
        class: 'inline-flex min-h-11 items-center rounded-btn bg-brand-700 px-4 font-medium text-white hover:brightness-95',
        text: 'Go to the dashboard',
      }),
    }),
  );
}
