// My reviews page: products waiting for a review, and the reviews the
// customer wrote (edit or delete). Django decides who may review what.
import { Button } from '@shared/components/Button.js';
import { confirmDialog } from '@shared/components/ConfirmDialog.js';
import { EmptyState } from '@shared/components/EmptyState.js';
import { openFormDialog } from '@shared/components/FormDialog.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { ProductMedia, productUrl } from '../../public-website/product-catalogue/product-card.js';
import { ReviewItem, reviewFields, writeReview } from '../../public-website/product-catalogue/reviews.js';

/** A product waiting for a review, with a "Write a review" button. */
function toWriteCard(product, onDone) {
  return createEl('li', { class: 'pn-reveal flex items-center gap-4 rounded-card bg-white p-4 shadow-soft ring-1 ring-line/70' }, [
    createEl('a', { href: productUrl(product), class: 'size-16 shrink-0 overflow-hidden rounded-btn bg-surface', 'aria-label': product.name }, ProductMedia(product, 'text-2xl')),
    createEl('div', { class: 'min-w-0 flex-1' }, [
      createEl('p', { class: 'font-medium', text: product.name }),
      createEl('p', { class: 'text-sm text-ink-600', text: 'Delivered to you. How do you like it?' }),
    ]),
    Button({
      label: 'Write a review',
      icon: 'star',
      onClick: async () => {
        if (await writeReview(product)) onDone('Thank you! Your review is posted.');
      },
    }),
  ]);
}

/**
 * Draw the My reviews page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const notice = createEl('p', { role: 'status', class: 'mb-4 text-sm font-medium text-success empty:hidden' });
  const body = createEl('div');
  container.append(createEl('h1', { class: 'mb-6 text-3xl', text: 'My reviews' }), notice, body);

  const load = (message = '') => {
    notice.textContent = message;
    loadInto(body, ctx, () => Promise.all([api.get('/catalog/reviews/to-write/'), api.get('/catalog/reviews/')]), ([toWrite, mine]) => {
      const parts = [];
      if (toWrite.length) {
        parts.push(
          createEl('h2', { class: 'mb-3 text-xl', text: 'Waiting for your review' }),
          createEl('ul', { class: 'mb-10 grid gap-3' }, toWrite.map((product) => toWriteCard(product, load))),
        );
      }
      parts.push(createEl('h2', { class: 'mb-3 text-xl', text: 'Reviews you wrote' }));
      if (!mine.length) {
        parts.push(
          EmptyState({
            icon: 'star',
            title: 'No reviews yet',
            message: 'You can review a product once your order is delivered.',
            action: createEl('a', { href: '#/orders', class: 'inline-flex min-h-11 items-center font-medium text-accent-700 underline', text: 'See my orders' }),
          }),
        );
        return parts;
      }
      const items = mine.map((review) =>
        ReviewItem({ ...review, title: review.title ? `${review.product_name}: ${review.title}` : review.product_name }, [
          review.is_visible ? null : createEl('span', { class: 'self-center text-sm text-ink-600', text: 'Hidden by the shop' }),
          Button({
            label: 'Edit',
            icon: 'pencil',
            variant: 'secondary',
            onClick: async () => {
              const saved = await openFormDialog({
                title: `Edit review: ${review.product_name}`,
                fields: reviewFields(review),
                onSubmit: (values) => api.patch(`/catalog/reviews/${review.id}/`, { ...values, rating: Number(values.rating) }),
              });
              if (saved) load('Review saved.');
            },
          }),
          Button({
            label: 'Delete',
            icon: 'trash',
            variant: 'danger',
            onClick: async () => {
              if (!(await confirmDialog({ message: `Delete your review of "${review.product_name}"?`, confirmText: 'Delete', danger: true }))) return;
              await api.delete(`/catalog/reviews/${review.id}/`).catch(() => {});
              load('Review deleted.');
            },
          }),
        ].filter(Boolean)),
      );
      parts.push(createEl('ul', { class: 'grid gap-4 md:grid-cols-2' }, items));
      return parts;
    });
  };
  load();
}
