// FAQ page: published questions and answers from Django (GET /api/content/faqs/).
import { EmptyState } from '@shared/components/EmptyState.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';

/** One question that opens to show its answer (native <details>, keyboard friendly). */
function faqItem(faq) {
  return createEl('details', { class: 'group rounded-card bg-white p-5 shadow-soft' }, [
    createEl('summary', { class: 'flex cursor-pointer items-center justify-between gap-4 font-medium text-ink-900' }, [
      faq.question,
      createEl('i', { class: 'bi bi-chevron-down transition-transform group-open:rotate-180', 'aria-hidden': 'true' }),
    ]),
    createEl('p', { class: 'mt-3 whitespace-pre-line text-ink-600', text: faq.answer }),
  ]);
}

/**
 * Draw the FAQ page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const list = createEl('div');
  container.append(
    createEl('div', { class: 'mx-auto max-w-3xl' }, [createEl('h1', { class: 'mb-6 text-3xl', text: 'Frequently asked questions' }), list]),
  );
  loadInto(
    list,
    ctx,
    () => api.get('/content/faqs/'),
    (faqs) =>
      faqs.length
        ? createEl('div', { class: 'flex flex-col gap-3' }, faqs.map(faqItem))
        : EmptyState({ icon: 'question-circle', title: 'No questions yet', message: 'Check back soon.' }),
  );
}
