// Site layout for the shop and the customer account pages: skip link,
// Header, <main> and Footer. (Admin pages use web-admin/common/layout.js.)
import { Button } from '@shared/components/Button.js';
import { Footer } from '@shared/components/Footer.js';
import { Header } from '@shared/components/Header.js';
import { createEl } from '@shared/utils/dom.js';
import { ACCOUNT_URL, FOOTER_LINKS, LOGIN_URL, NAV_LINKS, WISHLIST_URL } from './nav-config.js';

const ACTION_CLASSES =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-btn px-2 text-sm font-medium hover:bg-brand-50 sm:px-3';

/**
 * Build the layout and put it into the root element.
 *
 * @param {HTMLElement} root - The #app element.
 * @param {Object} options
 * @param {() => void} options.onLogout - Called when Logout is clicked.
 * @returns {{header: HTMLElement, main: HTMLElement, setCartCount: (count: number) => void,
 *   setLoggedIn: (loggedIn: boolean) => void}} `main` is where pages are drawn.
 */
export function createLayout(root, { onLogout }) {
  const cartCount = createEl('span', { text: '0' });

  // The count is set by main.js from the cart (cart-and-checkout/cart.js).
  const cartLink = createEl('a', { href: '#/cart', class: `${ACTION_CLASSES} text-ink-900` }, [
    createEl('i', { class: 'bi bi-cart3 text-lg', 'aria-hidden': 'true' }),
    // On phones only "(0)" shows next to the icon, so the header fits on one
    // line; screen readers still hear "Cart (0)".
    createEl('span', { class: 'whitespace-nowrap' }, [
      createEl('span', { class: 'sr-only sm:not-sr-only', text: 'Cart ' }),
      '(',
      cartCount,
      ')',
    ]),
  ]);

  // Heart icon only (the header is full on laptops); the name is for screen readers.
  // Phones get a "Wishlist" link in the menu instead (nav-config.js).
  const wishlistLink = createEl('a', { href: WISHLIST_URL, class: `${ACTION_CLASSES.replace('inline-flex', 'hidden sm:inline-flex')} text-ink-900`, title: 'Wishlist' }, [
    createEl('i', { class: 'bi bi-heart text-lg', 'aria-hidden': 'true' }),
    createEl('span', { class: 'sr-only', text: 'Wishlist' }),
  ]);

  const loginLink = createEl('a', { href: LOGIN_URL, class: `${ACTION_CLASSES} text-accent-700` }, [
    createEl('i', { class: 'bi bi-person-circle text-lg', 'aria-hidden': 'true' }),
    createEl('span', { class: 'hidden sm:inline', text: 'Login' }),
    // On narrow screens only the icon shows, so keep the name for screen readers.
    createEl('span', { class: 'sr-only sm:hidden', text: 'Login' }),
  ]);

  // Shown instead of Login once the customer is logged in.
  const accountLink = createEl('a', { href: ACCOUNT_URL, class: `${ACTION_CLASSES} text-accent-700` }, [
    createEl('i', { class: 'bi bi-person-check text-lg', 'aria-hidden': 'true' }),
    createEl('span', { class: 'hidden sm:inline', text: 'My account' }),
    createEl('span', { class: 'sr-only sm:hidden', text: 'My account' }),
  ]);
  const logoutButton = Button({ label: 'Logout', icon: 'box-arrow-right', variant: 'ghost', size: 'sm', onClick: onLogout });
  // On phones only the icon shows; the accessible name stays "Logout".
  logoutButton.querySelector('span:not([aria-hidden])')?.classList.add('sr-only', 'sm:not-sr-only');
  logoutButton.setAttribute('aria-label', 'Logout');
  logoutButton.classList.replace('px-3', 'px-2');
  logoutButton.classList.add('sm:px-3');

  const header = Header({ links: NAV_LINKS, actions: [wishlistLink, cartLink, loginLink, accountLink, logoutButton] });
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

  /**
   * Show Login, or My account + Logout, depending on the login state.
   *
   * @param {boolean} loggedIn
   * @returns {void}
   */
  const setLoggedIn = (loggedIn) => {
    loginLink.hidden = loggedIn;
    accountLink.hidden = !loggedIn;
    logoutButton.hidden = !loggedIn;
  };
  setLoggedIn(false);

  return {
    header,
    main,
    setLoggedIn,
    setCartCount: (count) => {
      cartCount.textContent = String(count);
    },
  };
}
