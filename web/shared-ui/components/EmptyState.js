// EmptyState: a friendly "nothing here yet" box with an icon, title and message.
// Used for empty lists, placeholder pages and error messages.
import { createEl } from '../utils/dom.js';

const TONES = {
  neutral: 'text-brand-500',
  danger: 'text-danger',
};

/**
 * Create an empty-state box.
 *
 * @param {Object} options
 * @param {string} [options.icon='inbox'] - Bootstrap icon name without "bi-".
 * @param {string} options.title - Short heading, e.g. "No products yet".
 * @param {string} [options.message] - One or two sentences of explanation.
 * @param {Node} [options.action] - Optional button or link shown under the text.
 * @param {'neutral'|'danger'} [options.tone='neutral'] - Icon colour ("danger" for errors).
 * @returns {HTMLDivElement} The empty-state element.
 */
export function EmptyState({ icon = 'inbox', title, message, action, tone = 'neutral' } = {}) {
  return createEl(
    'div',
    { class: 'flex flex-col items-center gap-2 rounded-card border border-dashed border-line bg-white px-6 py-10 text-center' },
    [
      createEl('i', { class: `bi bi-${icon} text-4xl ${TONES[tone] || TONES.neutral}`, 'aria-hidden': 'true' }),
      createEl('p', { class: 'font-heading text-lg font-semibold text-ink-900', text: title }),
      message && createEl('p', { class: 'max-w-prose text-sm text-ink-600', text: message }),
      action && createEl('div', { class: 'mt-2' }, action),
    ],
  );
}
