// Small coloured label for an order or custom-request status from the API.
import { createEl } from '../utils/dom.js';

// Colour by meaning: waiting, in progress, done well, stopped.
const TONE_BY_STATUS = {
  pending: 'border-warning text-warning',
  new: 'border-warning text-warning',
  quoted: 'border-accent-700 text-accent-700',
  confirmed: 'border-accent-700 text-accent-700',
  printing: 'border-accent-700 text-accent-700',
  shipped: 'border-accent-700 text-accent-700',
  accepted: 'border-success text-success',
  delivered: 'border-success text-success',
  completed: 'border-success text-success',
  cancelled: 'border-danger text-danger',
  declined: 'border-danger text-danger',
  rejected: 'border-danger text-danger',
  // Coupons and other things that are switched on or off.
  active: 'border-success text-success',
  off: 'border-line text-ink-600',
};

/**
 * Create a status label, e.g. StatusPill('shipped', 'Shipped').
 *
 * @param {string} status - Status value from Django, e.g. "pending".
 * @param {string} label - Readable text from Django, e.g. "Pending".
 * @returns {HTMLSpanElement}
 */
export function StatusPill(status, label) {
  const tone = TONE_BY_STATUS[status] || 'border-line text-ink-600';
  return createEl('span', {
    class: `inline-flex items-center rounded-full border bg-white px-2.5 py-0.5 text-xs font-semibold ${tone}`,
    text: label,
  });
}
