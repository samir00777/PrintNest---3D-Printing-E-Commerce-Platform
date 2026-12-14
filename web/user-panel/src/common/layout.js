// Page layout for the user panel: skip link, Header, <main> and Footer.
import { Footer } from '@shared/components/Footer.js';
import { Header } from '@shared/components/Header.js';
import { createEl } from '@shared/utils/dom.js';
import { NAV_LINKS, SHOP_URL } from './nav-config.js';

/**
 * Build the layout and put it into the root element.
 *
 * @param {HTMLElement} root - The #app element.
 * @param {Object} [options]
 * @param {Array<Node>} [options.actions=[]] - Extra header buttons (e.g. Logout).
 * @returns {{header: HTMLElement, main: HTMLElement}} `main` is where pages are drawn.
 */
export function createLayout(root, { actions = [] } = {}) {
  const shopLink = createEl(
    'a',
    {
      href: SHOP_URL,
      class: 'inline-flex min-h-11 items-center gap-2 rounded-btn px-3 text-sm font-medium text-accent-700 hover:bg-brand-50',
    },
    [
      createEl('i', { class: 'bi bi-shop text-lg', 'aria-hidden': 'true' }),
      createEl('span', { class: 'hidden sm:inline', text: 'Shop' }),
      createEl('span', { class: 'sr-only sm:hidden', text: 'Shop' }),
    ],
  );

  const header = Header({ links: NAV_LINKS, actions: [shopLink, ...actions], brandHref: '#/orders', brandSuffix: 'Account' });
  // tabindex -1: <main> can receive focus from code without becoming a Tab stop.
  const main = createEl('main', { id: 'main', tabindex: '-1', class: 'container flex-1 py-8 outline-none' });

  // The skip link focuses <main> itself; href="#main" would be read as a route.
  const skipLink = createEl('a', {
    href: '#main',
    class:
      'sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-btn focus:bg-white focus:px-4 focus:py-2 focus:shadow-soft',
    text: 'Skip to main content',
    on: {
      click: (event) => {
        event.preventDefault();
        main.focus();
      },
    },
  });

  root.replaceChildren(skipLink, header, main, Footer({ tagline: 'Your PrintNest customer account.' }));
  return { header, main };
}
