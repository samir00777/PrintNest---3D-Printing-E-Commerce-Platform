// Admin page: dashboard and reports (sales, orders, stock). The page title is shown in the Topbar.
import { ApiStatusBadge } from '@shared/components/ApiStatusBadge.js';
import { EmptyState } from '@shared/components/EmptyState.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Draw this admin page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {import('@shared/utils/router.js').RouteContext} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  // Staff see at a glance whether the backend is reachable.
  const apiStatus = ApiStatusBadge();
  ctx.onLeave(apiStatus.stop);

  container.append(
    createEl('section', { 'aria-labelledby': 'system-status-title', class: 'mb-6 rounded-card bg-white p-4 shadow-soft sm:p-6' }, [
      createEl('h2', { id: 'system-status-title', class: 'mb-3 text-lg', text: 'System status' }),
      apiStatus,
    ]),
  );

  // TODO(week-2): add sales and order summary cards.
  container.append(EmptyState({ icon: 'speedometer2', title: 'This section is being built', message: 'Check back soon.' }));
}
