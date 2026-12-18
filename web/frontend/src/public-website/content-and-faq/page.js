// A policy page (#/page?slug=privacy): title and text come from Django,
// where staff edit them on the admin Pages screen.
import { loadInto } from '@shared/components/PageStates.js';
import { PlainText } from '@shared/components/PlainText.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { formatDate } from '@shared/utils/format.js';

/**
 * Draw one policy page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context; `ctx.query.slug` names the page.
 * @returns {void}
 */
export function render(container, ctx) {
  const body = createEl('article', { class: 'mx-auto max-w-2xl' });
  container.append(body);
  const slug = encodeURIComponent(ctx.query.slug || '');
  // The login is sent when there is one, so staff can also read a hidden page.
  loadInto(body, ctx, () => api.get(`/content/pages/${slug}/`), (page) => {
    document.title = `${page.title} · PrintNest`;
    return [
      createEl('h1', { class: 'text-3xl', text: page.title }),
      createEl('p', { class: 'mt-2 text-sm text-ink-600', text: `Last updated ${formatDate(page.updated_at)}` }),
      createEl('div', { class: 'mt-4 rounded-card bg-white p-6 shadow-soft sm:p-8' }, PlainText(page.body)),
    ];
  });
}
