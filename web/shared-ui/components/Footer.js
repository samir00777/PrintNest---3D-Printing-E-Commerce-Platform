// Site footer: store text, contact email, a row of links, the "© <year> PrintNest"
// line and the policy page links (Shipping, Privacy, ...).
import { createEl } from '../utils/dom.js';

/**
 * Create the site footer.
 *
 * @param {Object} [options]
 * @param {Array<{label: string, href: string}>} [options.links=[]] - Footer links.
 * @param {string} [options.tagline='3D-printed products from our workshop.'] - Short text under the logo.
 * @returns {HTMLElement} The <footer> element, with `setStoreInfo({about, email})` to show
 *   the store's own description and contact email (from Django's store settings), and
 *   `setPolicyLinks(pages)` for the policy pages.
 */
export function Footer({ links = [], tagline = '3D-printed products from our workshop.' } = {}) {
  // The year is read when the page loads, so it never goes out of date.
  const year = new Date().getFullYear();

  const taglineEl = createEl('p', { class: 'text-sm text-ink-600', text: tagline });
  // Filled in by setStoreInfo once the email is known.
  const contactEl = createEl('p', { class: 'text-sm text-ink-600', hidden: true });
  // Filled in by setPolicyLinks once Django sends the pages.
  const policyNav = createEl('nav', { 'aria-label': 'Policies', hidden: true });

  const footer = createEl('footer', { class: 'mt-auto border-t border-line bg-white' }, [
    createEl('div', { class: 'container flex flex-col gap-4 py-8 md:flex-row md:items-center md:justify-between' }, [
      createEl('div', {}, [
        createEl('p', { class: 'font-heading text-lg font-bold text-ink-900', text: 'PrintNest' }),
        taglineEl,
        contactEl,
      ]),
      links.length > 0 &&
        createEl('nav', { 'aria-label': 'Footer' }, [
          createEl(
            'ul',
            { class: 'flex flex-wrap gap-x-2 gap-y-1' },
            links.map((link) =>
              createEl('li', {}, [
                createEl('a', {
                  href: link.href,
                  class: 'inline-flex min-h-11 items-center px-2 text-sm text-accent-700 underline-offset-4 hover:underline',
                  text: link.label,
                }),
              ]),
            ),
          ),
        ]),
    ]),
    createEl('div', { class: 'container flex flex-col gap-2 border-t border-line py-4 sm:flex-row sm:items-center sm:justify-between' }, [
      createEl('p', { class: 'text-sm text-ink-600', text: `© ${year} PrintNest. All rights reserved.` }),
      policyNav,
    ]),
  ]);

  /**
   * Show the store's description and contact email. Empty values keep the defaults.
   *
   * @param {{about?: string, email?: string}} info
   * @returns {void}
   */
  footer.setStoreInfo = ({ about, email } = {}) => {
    if (about) taglineEl.textContent = about;
    if (!email) return;
    contactEl.replaceChildren(
      'Questions? Email ',
      createEl('a', { href: `mailto:${email}`, class: 'font-medium text-accent-700 underline underline-offset-4', text: email }),
    );
    contactEl.hidden = false;
  };

  /**
   * Show links to the policy pages.
   *
   * @param {Array<{slug: string, title: string}>} pages - From GET /api/content/pages/.
   * @returns {void}
   */
  footer.setPolicyLinks = (pages = []) => {
    policyNav.replaceChildren(
      createEl(
        'ul',
        { class: 'flex flex-wrap gap-x-1' },
        pages.map((page) =>
          createEl('li', {}, [
            createEl('a', {
              href: `#/page?slug=${encodeURIComponent(page.slug)}`,
              class: 'inline-flex min-h-11 items-center px-2 text-sm text-ink-600 underline-offset-4 hover:text-ink-900 hover:underline',
              text: page.title,
            }),
          ]),
        ),
      ),
    );
    policyNav.hidden = pages.length === 0;
  };

  return footer;
}
