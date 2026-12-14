// Site footer: a row of links and the "© <year> PrintNest" line.
import { createEl } from '../utils/dom.js';

/**
 * Create the site footer.
 *
 * @param {Object} [options]
 * @param {Array<{label: string, href: string}>} [options.links=[]] - Footer links.
 * @param {string} [options.tagline='3D-printed products, made to order.'] - Short text under the logo.
 * @returns {HTMLElement} The <footer> element.
 */
export function Footer({ links = [], tagline = '3D-printed products, made to order.' } = {}) {
  // The year is read when the page loads, so it never goes out of date.
  const year = new Date().getFullYear();

  return createEl('footer', { class: 'mt-auto border-t border-line bg-white' }, [
    createEl('div', { class: 'container flex flex-col gap-4 py-8 md:flex-row md:items-center md:justify-between' }, [
      createEl('div', {}, [
        createEl('p', { class: 'font-heading text-lg font-bold text-ink-900', text: 'PrintNest' }),
        createEl('p', { class: 'text-sm text-ink-600', text: tagline }),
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
    createEl('p', {
      class: 'container border-t border-line py-4 text-sm text-ink-600',
      text: `© ${year} PrintNest. All rights reserved.`,
    }),
  ]);
}
