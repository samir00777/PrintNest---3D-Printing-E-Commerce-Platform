// 404 page shown by the router for unknown routes.
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw the "Page not found" page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @returns {void}
 */
export function renderNotFound(container) {
  container.append(
    createEl('h1', { class: 'mb-6 text-3xl', text: 'Page not found' }),
    EmptyState({
      icon: 'signpost-split',
      title: "We couldn't find that page",
      message: 'The link may be old or mistyped.',
      action: createEl('a', {
        href: '#/orders',
        class: 'inline-flex min-h-11 items-center rounded-btn bg-brand-700 px-4 font-medium text-white hover:brightness-95',
        text: 'Go to my orders',
      }),
    }),
  );
}
