// Tabs shown at the top of every customer account page (orders, wishlist, reviews, account).
import { createEl } from '@shared/utils/dom.js';
import { ACCOUNT_LINKS } from './nav-config.js';

const TAB_CLASSES =
  'inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-btn px-3 text-sm font-medium text-ink-600 ' +
  'hover:bg-brand-50 aria-[current=page]:bg-brand-50 aria-[current=page]:text-brand-700';

/**
 * Create the account tabs, with the current page marked.
 *
 * @param {string} currentHref - e.g. "#/orders".
 * @returns {HTMLElement} A <nav> element.
 */
export function AccountNav(currentHref) {
  return createEl('nav', { 'aria-label': 'My account', class: 'mb-6 overflow-x-auto border-b border-line pb-2' }, [
    createEl(
      'ul',
      { class: 'flex gap-1' },
      ACCOUNT_LINKS.map((link) =>
        createEl('li', {}, [
          createEl('a', { href: link.href, class: TAB_CLASSES, 'aria-current': link.href === currentHref ? 'page' : null }, [
            createEl('i', { class: `bi bi-${link.icon}`, 'aria-hidden': 'true' }),
            link.label,
          ]),
        ]),
      ),
    ),
  ]);
}

/**
 * Wrap an account page's render function so the tabs are drawn above it.
 *
 * @param {(container: HTMLElement, ctx: Object) => void} render - The page's render function.
 * @returns {(container: HTMLElement, ctx: Object) => void} A render function with tabs.
 */
export function withAccountNav(render) {
  return (container, ctx) => {
    container.append(AccountNav(`#${ctx.path}`));
    return render(container, ctx);
  };
}
