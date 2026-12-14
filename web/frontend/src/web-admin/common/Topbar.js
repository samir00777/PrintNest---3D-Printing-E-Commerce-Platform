// Admin top bar: hamburger (small screens), page title, admin name and Logout.
import { Button } from '@shared/components/Button.js';
import { createEl } from '@shared/utils/dom.js';

/**
 * Create the admin top bar.
 *
 * @param {Object} options
 * @param {string} options.sidebarId - id of the sidebar the hamburger controls.
 * @param {() => void} options.onMenuClick - Opens the sidebar drawer.
 * @param {() => void} options.onLogout - Called when Logout is clicked.
 * @returns {HTMLElement} The <header>, with extra methods `setTitle(text)`,
 *   `setUser(name)` and `setMenuExpanded(isOpen)`.
 */
export function Topbar({ sidebarId, onMenuClick, onLogout }) {
  const menuButton = createEl(
    'button',
    {
      type: 'button',
      class: 'flex size-11 shrink-0 items-center justify-center rounded-btn text-2xl text-ink-900 hover:bg-surface lg:hidden',
      'aria-label': 'Open menu',
      'aria-controls': sidebarId,
      'aria-expanded': 'false',
    },
    createEl('i', { class: 'bi bi-list', 'aria-hidden': 'true' }),
  );
  menuButton.addEventListener('click', onMenuClick);

  // The page title is the page's <h1>; admin pages don't add another one.
  const title = createEl('h1', { class: 'truncate text-xl sm:text-2xl' });

  // On phones the name is only visually hidden, so screen readers still read it.
  const userName = createEl('span', { class: 'sr-only max-w-40 truncate text-sm font-medium text-ink-900 sm:not-sr-only' });
  const userBox = createEl('div', { class: 'flex items-center gap-2' }, [
    createEl('i', { class: 'bi bi-person-circle text-2xl text-ink-600', 'aria-hidden': 'true' }),
    userName,
  ]);

  const logoutButton = Button({ label: 'Logout', icon: 'box-arrow-right', variant: 'ghost', size: 'sm', onClick: onLogout });

  const header = createEl('header', { class: 'sticky top-0 z-20 border-b border-line bg-white' }, [
    createEl('div', { class: 'flex min-h-16 items-center gap-3 px-4 sm:px-6 lg:px-8' }, [
      menuButton,
      createEl('div', { class: 'min-w-0 flex-1' }, title),
      userBox,
      logoutButton,
    ]),
  ]);

  /**
   * @param {string} text - Page title.
   * @returns {void}
   */
  header.setTitle = (text) => {
    title.textContent = text;
  };

  /**
   * Show the logged-in admin's name.
   *
   * @param {string} name
   * @returns {void}
   */
  header.setUser = (name) => {
    userName.textContent = name || '';
  };

  /**
   * Keep aria-expanded in step with the drawer and return focus when it closes.
   *
   * @param {boolean} isOpen
   * @returns {void}
   */
  header.setMenuExpanded = (isOpen) => {
    menuButton.setAttribute('aria-expanded', String(isOpen));
    if (!isOpen && window.matchMedia('(max-width: 1023px)').matches) menuButton.focus();
  };

  return header;
}
