// Admin sidebar: one link per module with an active state. Always visible
// from 1024px; below that it is a slide-in drawer opened from the Topbar.
import { createEl } from '@shared/utils/dom.js';

const LINK_CLASSES =
  'flex min-h-11 items-center gap-3 rounded-btn px-3 text-sm font-medium text-ink-600 ' +
  'hover:bg-surface hover:text-ink-900 ' +
  'aria-[current=page]:bg-brand-50 aria-[current=page]:text-brand-700';

// Closed drawer on small screens: moved off-screen AND invisible, so its
// links can't be reached with Tab while it is closed.
const OFFSCREEN = 'max-lg:-translate-x-full';
const INVISIBLE = 'max-lg:invisible';
const SLIDE_MS = 200;

/**
 * Create the admin sidebar.
 *
 * @param {Object} options
 * @param {Array<{label: string, href: string, icon: string}>} options.items - Module links.
 * @param {Array<HTMLElement>} [options.inertWhileOpen=[]] - Everything else on the
 *   page; made `inert` while the mobile drawer is open so focus stays in the drawer.
 * @param {(isOpen: boolean) => void} [options.onToggle] - Called when the drawer opens or closes.
 * @returns {HTMLElement} The <aside>, with extra methods `open()`, `close()`,
 *   `setActive(href)` and a `backdrop` element to add to the page.
 */
export function Sidebar({ items, inertWhileOpen = [], onToggle }) {
  const links = items.map((item) =>
    createEl('a', { href: item.href, class: LINK_CLASSES }, [
      createEl('i', { class: `bi bi-${item.icon} text-lg`, 'aria-hidden': 'true' }),
      item.label,
    ]),
  );

  const closeButton = createEl(
    'button',
    {
      type: 'button',
      class: 'flex size-11 items-center justify-center rounded-btn text-xl text-ink-900 hover:bg-surface lg:hidden',
      'aria-label': 'Close menu',
    },
    createEl('i', { class: 'bi bi-x-lg', 'aria-hidden': 'true' }),
  );

  const aside = createEl(
    'aside',
    {
      id: 'admin-sidebar',
      class:
        'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-white ' +
        // Only transform is animated: visibility must switch at once on open,
        // or the drawer is still "hidden" when we move focus into it.
        `transition-transform duration-200 motion-reduce:transition-none ${OFFSCREEN} ${INVISIBLE}`,
    },
    [
      createEl('div', { class: 'flex min-h-16 items-center justify-between gap-2 border-b border-line px-4' }, [
        createEl('a', { href: '#/admin/dashboard', class: 'flex min-h-11 items-center gap-2 font-heading text-xl font-bold text-ink-900' }, [
          createEl('i', { class: 'bi bi-box-seam text-brand-500', 'aria-hidden': 'true' }),
          'PrintNest',
          createEl('span', { class: 'rounded-full bg-brand-50 px-2 py-0.5 font-sans text-xs font-semibold text-brand-700', text: 'Admin' }),
        ]),
        closeButton,
      ]),
      createEl('nav', { 'aria-label': 'Admin', class: 'flex-1 overflow-y-auto p-3' }, [
        createEl('ul', { class: 'flex flex-col gap-1' }, links.map((a) => createEl('li', {}, a))),
      ]),
    ],
  );

  const backdrop = createEl('div', { class: 'fixed inset-0 z-30 hidden bg-ink-900/50 lg:hidden', 'aria-hidden': 'true' });

  const isOpen = () => !aside.classList.contains(OFFSCREEN);
  let hideTimer = null;

  const onKeydown = (event) => {
    if (event.key === 'Escape') aside.close();
  };

  /**
   * Open the drawer (small screens) and move focus into it.
   *
   * @returns {void}
   */
  aside.open = () => {
    if (isOpen()) return;
    clearTimeout(hideTimer);
    aside.classList.remove(OFFSCREEN, INVISIBLE);
    backdrop.classList.remove('hidden');
    // inert: the page behind can't be clicked or tabbed to while the drawer is open.
    inertWhileOpen.forEach((el) => {
      el.inert = true;
    });
    document.addEventListener('keydown', onKeydown);
    (aside.querySelector('[aria-current=page]') || links[0]).focus();
    onToggle?.(true);
  };

  /**
   * Close the drawer. Focus goes back to the page (the Topbar puts it on the hamburger).
   *
   * @returns {void}
   */
  aside.close = () => {
    if (!isOpen()) return;
    aside.classList.add(OFFSCREEN);
    // Hide it only after the slide-out animation (at once if motion is reduced).
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    hideTimer = setTimeout(() => aside.classList.add(INVISIBLE), reduced ? 0 : SLIDE_MS);
    backdrop.classList.add('hidden');
    inertWhileOpen.forEach((el) => {
      el.inert = false;
    });
    document.removeEventListener('keydown', onKeydown);
    onToggle?.(false);
  };

  /**
   * Highlight the link of the current page.
   *
   * @param {string} href - e.g. "#/products".
   * @returns {void}
   */
  aside.setActive = (href) => {
    for (const a of links) {
      if (a.getAttribute('href') === href) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  };

  closeButton.addEventListener('click', () => aside.close());
  backdrop.addEventListener('click', () => aside.close());
  aside.addEventListener('click', (event) => {
    if (event.target.closest('a')) aside.close();
  });

  // If the window grows to desktop size while the drawer is open, close it
  // so the page is not left inert.
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (event) => {
    if (event.matches) aside.close();
  });

  aside.backdrop = backdrop;
  return aside;
}
