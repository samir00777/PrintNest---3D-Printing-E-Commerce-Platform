// Product reviews: the list on the product page and the write/edit form.
// Django decides who may review (only after delivery) and works out the rating.
import { Button } from '@shared/components/Button.js';
import { openFormDialog } from '@shared/components/FormDialog.js';
import { STAR_OPTIONS, Stars } from '@shared/components/Stars.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { formatDate } from '@shared/utils/format.js';

/**
 * Form fields for a review; `review` fills them in when editing.
 *
 * @param {Object} [review]
 * @returns {Array<Object>}
 */
export function reviewFields(review = {}) {
  return [
    { name: 'rating', label: 'Stars', type: 'select', required: true, options: STAR_OPTIONS, value: String(review.rating ?? '5') },
    { name: 'title', label: 'Title', maxlength: 80, value: review.title, helperText: 'Optional, e.g. "Sturdy and neat".' },
    { name: 'text', label: 'Your review', type: 'textarea', maxlength: 1000, value: review.text, helperText: 'Optional. What did you like? How do you use it?' },
  ];
}

/**
 * Open the "Write a review" dialog and send it to Django.
 *
 * @param {{id: number, name: string}} product
 * @returns {Promise<Object|null>} The saved review, or null when cancelled.
 */
export function writeReview(product) {
  return openFormDialog({
    title: `Review: ${product.name}`,
    fields: reviewFields(),
    submitText: 'Post review',
    onSubmit: (values) => api.post('/catalog/reviews/', { ...values, product: product.id, rating: Number(values.rating) }),
  });
}

/**
 * One review: stars, title, words, author and date.
 *
 * @param {Object} review - Review JSON from Django.
 * @param {Array<HTMLElement>} [actions] - Buttons shown under it (Edit, Delete).
 * @returns {HTMLElement}
 */
export function ReviewItem(review, actions = []) {
  return createEl('li', { class: 'pn-reveal rounded-card bg-white p-5 shadow-soft ring-1 ring-line/70' }, [
    createEl('div', { class: 'flex flex-wrap items-center justify-between gap-2' }, [
      Stars(review.rating),
      createEl('span', { class: 'text-xs text-ink-600', text: formatDate(review.created_at) }),
    ]),
    review.title && createEl('h3', { class: 'mt-2 text-base font-semibold', text: review.title }),
    review.text && createEl('p', { class: 'mt-1 whitespace-pre-line text-ink-700', text: review.text }),
    createEl('p', { class: 'mt-3 text-sm text-ink-600' }, [
      createEl('i', { class: 'bi bi-patch-check-fill mr-1 text-success', 'aria-hidden': 'true' }),
      `${review.author} · verified buyer`,
    ]),
    actions.length ? createEl('div', { class: 'mt-3 flex gap-2' }, actions) : null,
  ]);
}

/**
 * "Customer reviews" section for the product page (fills itself from Django).
 *
 * @param {Object} product - Product JSON (id, name).
 * @param {{isCurrent: function(): boolean}} ctx - Router context.
 * @returns {HTMLElement}
 */
export function ReviewsSection(product, ctx) {
  const list = createEl('ul', { class: 'grid gap-4 md:grid-cols-2' });
  const head = createEl('div', { class: 'mb-5 flex flex-wrap items-end justify-between gap-3' });
  const section = createEl('section', { 'aria-labelledby': 'reviews-title', class: 'mt-14' }, [head, list]);

  const load = () =>
    api
      .get(`/catalog/products/${product.id}/reviews/`)
      .then(({ reviews, rating_average: average, review_count: count, can_review: canReview }) => {
        if (!ctx.isCurrent()) return;
        // replaceChildren prints null as the text "null", so an empty string stands for "no button".
        head.replaceChildren(
          createEl('div', {}, [
            createEl('h2', { id: 'reviews-title', class: 'text-2xl', text: 'Customer reviews' }),
            count
              ? createEl('p', { class: 'mt-1 flex items-center gap-2 text-ink-600' }, [Stars(average, { size: 'text-base' }), `${average} out of 5 · ${count} review${count === 1 ? '' : 's'}`])
              : createEl('p', { class: 'mt-1 text-ink-600', text: 'No reviews yet. Customers can review a product once it is delivered.' }),
          ]),
          canReview
            ? Button({
                label: 'Write a review',
                icon: 'star',
                onClick: async () => {
                  if (await writeReview(product)) load();
                },
              })
            : '',
        );
        list.replaceChildren(...reviews.map((review) => ReviewItem(review)));
      })
      .catch(() => section.remove()); // extra section: hide it if Django can't answer
  load();
  return section;
}
