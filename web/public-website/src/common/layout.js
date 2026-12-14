// Page layout for the public website: skip link, Header, <main> and Footer.
import { Footer } from '@shared/components/Footer.js';
import { Header } from '@shared/components/Header.js';
import { createEl } from '@shared/utils/dom.js';
import { FOOTER_LINKS, LOGIN_URL, NAV_LINKS } from './nav-config.js';

const ACTION_CLASSES =
  'inline-flex min-h-11 items-center gap-2 rounded-btn px-3 text-sm font-medium hover:bg-brand-50';

/**
 * Build the layout and put it into the root element.
 *
 * @param {HTMLElement} root - The #app element.
 * @returns {{header: HTMLElement, main: HTMLElement, setCartCount: (count: number) => void}}
 *   `main` is where pages are drawn.
 */
export function createLayout(root) {
  const cartCount = createEl('span', { text: '0' });

  // TODO(week-2): read the real cart count from the cart module.
  const cartLink = createEl('a', { href: '#/cart', class: `${ACTION_CLASSES} text-ink-900` }, [
    createEl('i', { class: 'bi bi-cart3 text-lg', 'aria-hidden': 'true' }),
    createEl('span', {}, ['Cart (', cartCount, ')']),
  ]);

  const loginLink = createEl('a', { href: LOGIN_URL, class: `${ACTION_CLASSES} text-accent-700` }, [
    createEl('i', { class: 'bi bi-person-circle text-lg', 'aria-hidden': 'true' }),
    createEl('span', { class: 'hidden sm:inline', text: 'Login' }),
    // On narrow screens only the icon shows, so keep the name for screen readers.
    createEl('span', { class: 'sr-only sm:hidden', text: 'Login' }),
  ]);

  const header = Header({ links: NAV_LINKS, actions: [cartLink, loginLink] });
  // tabindex -1: <main> can receive focus from code (skip link, route change)
  // without becoming a Tab stop.
  const main = createEl('main', { id: 'main', tabindex: '-1', class: 'container flex-1 py-8 outline-none' });

  // Lets keyboard users jump past the header straight to the page content.
  // We focus <main> ourselves: following href="#main" would change the hash
  // route to "/main" and show the 404 page.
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

  root.replaceChildren(
    skipLink,
    header,
    main,
    Footer({ links: FOOTER_LINKS }),
  );

  return {
    header,
    main,
    setCartCount: (count) => {
      cartCount.textContent = String(count);
    },
  };
}
