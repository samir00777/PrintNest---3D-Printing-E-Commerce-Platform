// Site header: "PrintNest" logo, nav links from a config and an actions slot.
// Below 1024px the links move into a hamburger menu (Esc or a link click closes it).
import { createEl } from '../utils/dom.js';

const LINK_CLASSES =
  'flex min-h-11 items-center gap-2 rounded-btn px-3 text-ink-900 hover:bg-brand-50 ' +
  'aria-[current=page]:font-semibold aria-[current=page]:text-brand-700';

/**
 * Create the site header.
 *
 * @param {Object} options
 * @param {Array<{label: string, href: string, icon?: string, className?: string}>} [options.links=[]] -
 *   Nav links; `icon` is a Bootstrap icon name without "bi-"; `className` is added to
 *   the link's <li>, e.g. "sm:hidden" for a link that only phones need in the menu.
 * @param {Array<HTMLElement>} [options.menuActions=[]] - Extra items (e.g. a Logout button)
 *   added at the end of the menu list, each in its own <li>.
 * @param {Array<Node>} [options.actions=[]] - Extra elements on the right (cart, login...).
 * @param {string} [options.brandHref='#/'] - Where the logo links to.
 * @param {string} [options.brandSuffix] - Small tag after the logo, e.g. "Admin".
 * @returns {HTMLElement} The <header>, with extra methods:
 *   `setActive(href)` highlights the current link and `closeMenu()` closes the mobile menu.
 */
export function Header({ links = [], actions = [], menuActions = [], brandHref = '#/', brandSuffix } = {}) {
  const navId = `site-nav-${Math.random().toString(36).slice(2, 8)}`;

  const logo = createEl(
    'a',
    { href: brandHref, class: 'flex min-h-11 items-center gap-2 font-heading text-xl font-bold text-ink-900' },
    [
      createEl('i', { class: 'bi bi-box-seam text-brand-500', 'aria-hidden': 'true' }),
      createEl('span', { text: 'PrintNest' }),
      brandSuffix &&
        createEl('span', {
          class: 'rounded-full bg-brand-50 px-2 py-0.5 font-sans text-xs font-semibold text-brand-700',
          text: brandSuffix,
        }),
    ],
  );

  const linkEls = links.map((link) =>
    createEl('a', { href: link.href, class: LINK_CLASSES }, [
      link.icon && createEl('i', { class: `bi bi-${link.icon}`, 'aria-hidden': 'true' }),
      link.label,
    ]),
  );

  // On small screens the nav is a drop-down panel; from lg (1024px) it sits inline.
  const nav = createEl(
    'nav',
    {
      id: navId,
      'aria-label': 'Main',
      class:
        'hidden absolute inset-x-0 top-full border-b border-line bg-white px-4 py-2 shadow-soft ' +
        'lg:static lg:flex lg:items-center lg:gap-1 lg:border-0 lg:p-0 lg:shadow-none',
    },
    [
      createEl('ul', { class: 'flex flex-col gap-1 lg:flex-row' }, [
        ...linkEls.map((a, i) => createEl('li', { class: links[i].className || null }, a)),
        ...menuActions.map((item) => createEl('li', {}, item)),
      ]),
    ],
  );

  const toggle = createEl(
    'button',
    {
      type: 'button',
      class: 'flex size-11 items-center justify-center rounded-btn text-2xl text-ink-900 hover:bg-brand-50 lg:hidden',
      'aria-controls': navId,
      'aria-expanded': 'false',
      'aria-label': 'Open menu',
    },
    createEl('i', { class: 'bi bi-list', 'aria-hidden': 'true' }),
  );

  const header = createEl('header', { class: 'sticky top-0 z-30 border-b border-line bg-white' }, [
    createEl('div', { class: 'container relative flex min-h-16 items-center justify-between gap-2' }, [
      logo,
      nav,
      createEl('div', { class: 'flex items-center gap-1' }, [...actions, toggle]),
    ]),
  ]);

  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  const onKeydown = (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      toggle.focus(); // return focus to where the keyboard user was
    }
  };

  const onOutsideClick = (event) => {
    if (!header.contains(event.target)) closeMenu();
  };

  function openMenu() {
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close menu');
    toggle.firstChild.className = 'bi bi-x-lg';
    nav.classList.remove('hidden');
    // Listen only while open, so a closed menu doesn't react to every key press.
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('click', onOutsideClick);
  }

  function closeMenu() {
    if (!isOpen()) return;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
    toggle.firstChild.className = 'bi bi-list';
    nav.classList.add('hidden');
    document.removeEventListener('keydown', onKeydown);
    document.removeEventListener('click', onOutsideClick);
  }

  toggle.addEventListener('click', () => (isOpen() ? closeMenu() : openMenu()));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu();
  });

  /**
   * Mark the link whose href matches as the current page.
   *
   * @param {string} href - The current route, e.g. "#/shop".
   * @returns {void}
   */
  header.setActive = (href) => {
    for (const a of linkEls) {
      if (a.getAttribute('href') === href) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  };

  header.closeMenu = closeMenu;
  return header;
}
