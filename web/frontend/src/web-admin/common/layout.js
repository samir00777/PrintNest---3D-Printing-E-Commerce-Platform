// Admin page layout: Sidebar + (Topbar and <main>). The login page uses
// "auth mode", which hides the sidebar and top bar.
import { createEl } from '@shared/utils/dom.js';
import { SIDEBAR_ITEMS } from './nav-config.js';
import { Sidebar } from './Sidebar.js';
import { Topbar } from './Topbar.js';

/**
 * Build the admin layout and put it into the root element.
 *
 * @param {HTMLElement} root - The #app element.
 * @param {Object} options
 * @param {() => void} options.onLogout - Called when Logout is clicked.
 * @returns {{main: HTMLElement, sidebar: HTMLElement, topbar: HTMLElement,
 *   setAuthMode: (isAuthPage: boolean) => void}} `main` is where pages are drawn.
 */
export function createLayout(root, { onLogout }) {
  // tabindex -1: <main> can receive focus from code without becoming a Tab stop.
  const main = createEl('main', { id: 'main', tabindex: '-1', class: 'mx-auto w-full max-w-page flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8' });
  const content = createEl('div', { class: 'flex min-h-dvh flex-col lg:pl-64' });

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

  let topbar;
  const sidebar = Sidebar({
    items: SIDEBAR_ITEMS,
    inertWhileOpen: [skipLink, content],
    onToggle: (isOpen) => topbar.setMenuExpanded(isOpen),
  });
  topbar = Topbar({ sidebarId: sidebar.id, onMenuClick: () => sidebar.open(), onLogout });
  content.append(topbar, main);

  root.replaceChildren(skipLink, sidebar.backdrop, sidebar, content);

  /**
   * Show the full admin shell, or only <main> (for the login page).
   *
   * @param {boolean} isAuthPage
   * @returns {void}
   */
  const setAuthMode = (isAuthPage) => {
    sidebar.close();
    sidebar.hidden = isAuthPage;
    topbar.hidden = isAuthPage;
    content.classList.toggle('lg:pl-64', !isAuthPage);
  };

  return { main, sidebar, topbar, setAuthMode };
}
