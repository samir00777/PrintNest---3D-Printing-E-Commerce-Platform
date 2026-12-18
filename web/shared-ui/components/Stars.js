// Star rating display (e.g. 4.5 -> four full stars and a half star), read
// aloud as "Rated 4.5 out of 5".
import { createEl } from '../utils/dom.js';

/**
 * Show a rating as Bootstrap Icons stars.
 *
 * @param {number} rating - 0 to 5, halves allowed.
 * @param {Object} [options]
 * @param {number} [options.count] - Number of reviews, shown as "(3)".
 * @param {string} [options.size='text-sm'] - Tailwind text size of the stars.
 * @returns {HTMLElement}
 */
export function Stars(rating, { count, size = 'text-sm' } = {}) {
  const rounded = Math.round(Number(rating) * 2) / 2;
  const label = `Rated ${rounded} out of 5${count ? `, ${count} review${count === 1 ? '' : 's'}` : ''}`;
  const icons = [1, 2, 3, 4, 5].map((n) => {
    const kind = rounded >= n ? 'star-fill' : rounded >= n - 0.5 ? 'star-half' : 'star';
    return createEl('i', { class: `bi bi-${kind}`, 'aria-hidden': 'true' });
  });
  return createEl('span', { class: `inline-flex items-center gap-0.5 text-amber-500 ${size}`, role: 'img', 'aria-label': label }, [
    ...icons,
    count ? createEl('span', { class: 'ml-1 text-xs text-ink-600', 'aria-hidden': 'true', text: `(${count})` }) : null,
  ]);
}

/** Choices for a "Stars" select field in a form, 5 first. */
export const STAR_OPTIONS = [
  { value: '5', label: '5 stars - excellent' },
  { value: '4', label: '4 stars - good' },
  { value: '3', label: '3 stars - okay' },
  { value: '2', label: '2 stars - poor' },
  { value: '1', label: '1 star - bad' },
];
