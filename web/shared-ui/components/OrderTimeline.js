// Order timeline: the steps Django sends (placed, confirmed, printing,
// shipped, delivered, or cancelled) with a tick and the date of each done step.
import { createEl } from '../utils/dom.js';
import { formatDate } from '../utils/format.js';

const ICONS = { pending: 'bag-check', confirmed: 'clipboard-check', printing: 'printer', shipped: 'truck', delivered: 'house-check', cancelled: 'x-circle' };

/**
 * Draw an order's timeline: across the card on wide screens, a list on phones.
 *
 * @param {Array<{status: string, label: string, done: boolean, at: ?string}>} steps - From Django.
 * @returns {HTMLElement}
 */
export function OrderTimeline(steps = []) {
  const current = steps.filter((step) => step.done).at(-1)?.status;
  return createEl(
    'ol',
    { class: 'pn-timeline mt-4 grid gap-3 sm:grid-flow-col sm:auto-cols-fr sm:gap-0', 'aria-label': 'Order progress' },
    steps.map((step, index) => {
      const cancelled = step.status === 'cancelled';
      const isCurrent = step.status === current;
      const dot = cancelled ? 'bg-danger text-white' : step.done ? 'bg-brand-700 text-white' : 'bg-surface text-ink-600 ring-1 ring-line';
      return createEl('li', { class: 'relative flex items-center gap-3 sm:flex-col sm:text-center', 'aria-current': isCurrent ? 'step' : false }, [
        // The line to the next step (wide screens only).
        index < steps.length - 1
          ? createEl('span', { class: `absolute left-1/2 top-5 hidden h-0.5 w-full sm:block ${steps[index + 1].done ? 'bg-brand-700' : 'bg-line'}`, 'aria-hidden': 'true' })
          : null,
        createEl('span', { class: `relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full ${dot} ${isCurrent && !cancelled ? 'pn-pulse' : ''}`, 'aria-hidden': 'true' }, [
          createEl('i', { class: `bi bi-${step.done && !isCurrent && !cancelled ? 'check-lg' : ICONS[step.status] || 'circle'}` }),
        ]),
        createEl('span', { class: 'sm:mt-2' }, [
          createEl('span', { class: `block text-sm font-medium ${step.done ? 'text-ink-900' : 'text-ink-600'}`, text: step.label }),
          createEl('span', { class: 'block text-xs text-ink-600', text: step.done ? formatDate(step.at) : 'Not yet' }),
        ]),
      ]);
    }),
  );
}
