// Loading and error boxes for parts of a page that wait for the API.
import { appendChildren, createEl } from '../utils/dom.js';
import { Button } from './Button.js';
import { EmptyState } from './EmptyState.js';

/**
 * A "Loading…" box: shimmering placeholder bars and a spinner line,
 * announced to screen readers.
 *
 * @param {string} [text='Loading…']
 * @returns {HTMLDivElement}
 */
export function Loading(text = 'Loading…') {
  const bar = (width) => createEl('div', { class: `pn-skeleton h-4 ${width}` });
  return createEl('div', { role: 'status', class: 'py-6' }, [
    createEl('div', { class: 'mx-auto flex max-w-md flex-col gap-3', 'aria-hidden': 'true' }, [bar('w-3/4'), bar('w-full'), bar('w-5/6')]),
    createEl('p', { class: 'mt-5 flex items-center justify-center gap-3 text-sm text-ink-600' }, [
      createEl('span', {
        class: 'size-4 animate-spin rounded-full border-2 border-brand-500 border-r-transparent motion-reduce:animate-none',
        'aria-hidden': 'true',
      }),
      text,
    ]),
  ]);
}

/**
 * An error box with the API's message and an optional "Try again" button.
 *
 * @param {Error} error - Usually an ApiError; its message is safe to show.
 * @param {() => void} [onRetry] - Shows a "Try again" button that calls this.
 * @returns {HTMLDivElement}
 */
export function ErrorState(error, onRetry) {
  const offline = error?.code === 'NETWORK';
  return EmptyState({
    icon: offline ? 'wifi-off' : 'exclamation-triangle',
    tone: 'danger',
    title: offline ? "Can't reach the server" : 'Something went wrong',
    message: offline ? 'Check that the backend is running, then try again.' : error?.message || 'Please try again.',
    action: onRetry ? Button({ label: 'Try again', icon: 'arrow-clockwise', variant: 'secondary', onClick: onRetry }) : null,
  });
}

/**
 * Show Loading in `target`, call `load()`, then show `draw(data)` - or an
 * error box with "Try again". Draws nothing if the user has left the page.
 *
 * @param {HTMLElement} target - Where to draw.
 * @param {{isCurrent: () => boolean}} ctx - Router context of the page.
 * @param {() => Promise<*>} load - Gets the data, usually an api.get(...).
 * @param {(data: *) => (Node|Array<Node>)} draw - Builds the content from the data.
 * @returns {Promise<void>}
 */
export async function loadInto(target, ctx, load, draw) {
  const run = async () => {
    target.replaceChildren(Loading());
    try {
      const data = await load();
      if (!ctx.isCurrent()) return;
      target.replaceChildren();
      appendChildren(target, draw(data));
    } catch (error) {
      if (ctx.isCurrent()) target.replaceChildren(ErrorState(error, run));
    }
  };
  return run();
}
