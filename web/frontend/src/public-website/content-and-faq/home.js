// Home page of the shop: hero, shop promises, categories, bestsellers from
// Django (?featured=1), "how requests work" and the API status badge.
import { ApiStatusBadge } from '@shared/components/ApiStatusBadge.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { ProductArt, ProductGrid, ProductMedia } from '../product-catalogue/product-card.js';

const PRIMARY_LINK =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-btn bg-brand-700 px-6 font-medium text-white hover:brightness-95';
const SECONDARY_LINK =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-btn border border-line bg-white px-6 font-medium text-ink-900 hover:bg-surface';

/** A link styled as a button, with an icon. */
const linkButton = (href, icon, text, classes) =>
  createEl('a', { href, class: classes }, [createEl('i', { class: `bi bi-${icon}`, 'aria-hidden': 'true' }), text]);

/** Section heading with an optional "See all" link on the right. */
function sectionHeading(id, title, intro, link) {
  return createEl('div', { class: 'mb-6 flex flex-wrap items-end justify-between gap-3' }, [
    createEl('div', {}, [
      createEl('h2', { id, class: 'text-2xl sm:text-3xl', text: title }),
      intro && createEl('p', { class: 'mt-1 text-ink-600', text: intro }),
    ]),
    link &&
      createEl('a', { href: link.href, class: 'inline-flex min-h-11 items-center gap-1 font-medium text-accent-700 hover:underline' }, [
        link.text,
        createEl('i', { class: 'bi bi-arrow-right', 'aria-hidden': 'true' }),
      ]),
  ]);
}

/**
 * Hero: headline, buttons, API status and a 2x2 collage. The collage shows
 * category art first and bestseller photos once Django sent them
 * (`hero.showPhotos(products)`).
 */
function hero(apiStatus) {
  const collage = createEl(
    'div',
    { class: 'grid grid-cols-2 gap-3', 'aria-hidden': 'true' },
    [
      ['laptop', 'Laptop stands'],
      ['puzzle', 'Toys'],
      ['phone', 'Phone & tablet stands'],
      ['flower1', 'Planters'],
    ].map(([icon, key]) => createEl('div', { class: 'aspect-square overflow-hidden rounded-card shadow-soft' }, ProductArt(icon, key, 'text-6xl sm:text-7xl'))),
  );

  const section = createEl(
    'section',
    {
      'aria-labelledby': 'hero-title',
      class: 'grid items-center gap-10 overflow-hidden rounded-card bg-white p-6 shadow-soft sm:p-10 lg:grid-cols-[1.1fr_1fr] xl:p-14',
    },
    [
      createEl('div', {}, [
        apiStatus,
        createEl('h1', { id: 'hero-title', class: 'mt-6 text-4xl leading-tight sm:text-5xl xl:text-6xl', text: '3D prints for your desk, home and play' }),
        createEl('p', {
          class: 'mt-4 max-w-xl text-lg text-ink-600',
          text: "Laptop stands, phone stands, toys and more, printed in our workshop. Can't find it? Request it and we print it for you.",
        }),
        createEl('div', { class: 'mt-8 flex flex-col gap-3 sm:flex-row' }, [
          linkButton('#/shop', 'shop', 'Shop now', PRIMARY_LINK),
          linkButton('#/request', 'lightbulb', 'Request a product', SECONDARY_LINK),
        ]),
      ]),
      collage,
    ],
  );

  /** Swap the art for up to four bestseller photos (products without a photo are skipped). */
  section.showPhotos = (products) => {
    const withPhoto = products.filter((product) => product.image).slice(0, 4);
    if (withPhoto.length < 4) return; // keep the full 2x2 art rather than a half-empty collage
    collage.replaceChildren(
      ...withPhoto.map((product) => createEl('div', { class: 'aspect-square overflow-hidden rounded-card bg-surface shadow-soft' }, ProductMedia(product))),
    );
  };
  return section;
}

/** Four short shop promises under the hero. */
const promises = () =>
  createEl(
    'ul',
    { class: 'mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4' },
    [
      ['printer', 'Printed in-house', 'PLA, PETG, TPU and resin'],
      ['truck', 'Ships in 2-3 days', 'Ready-made prints'],
      ['bell', 'Sold out?', 'Ask us to print more'],
      ['lightbulb', 'Request anything', 'We reply with a price'],
    ].map(([icon, title, text]) =>
      createEl('li', { class: 'flex items-center gap-3 rounded-card bg-white p-4 shadow-soft' }, [
        createEl('span', { class: 'flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xl text-brand-700' }, [
          createEl('i', { class: `bi bi-${icon}`, 'aria-hidden': 'true' }),
        ]),
        createEl('span', {}, [
          createEl('span', { class: 'block font-medium text-ink-900', text: title }),
          createEl('span', { class: 'block text-sm text-ink-600', text }),
        ]),
      ]),
    ),
  );

/** Category tiles (from Django) linking to the filtered shop. */
const categoryTiles = (categories) =>
  createEl(
    'ul',
    { class: 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4' },
    categories.map((c) =>
      createEl('li', { class: 'pn-reveal' }, [
        createEl('a', { href: `#/shop?category=${encodeURIComponent(c.slug)}`, class: 'group block overflow-hidden rounded-card bg-white shadow-soft ring-1 ring-line/70 transition hover:-translate-y-0.5 hover:shadow-lg' }, [
          // A photo from the category (chosen by Django), or the category icon art.
          createEl(
            'div',
            { class: 'aspect-[16/10] overflow-hidden bg-surface' },
            c.cover_image
              ? createEl('img', { src: c.cover_image, alt: '', loading: 'lazy', class: 'h-full w-full object-cover transition group-hover:scale-105' })
              : ProductArt(c.icon, c.name, 'text-5xl sm:text-6xl'),
          ),
          createEl('div', { class: 'flex items-center justify-between gap-2 p-3 sm:p-4' }, [
            createEl('span', { class: 'font-medium text-ink-900 group-hover:text-brand-700', text: c.name }),
            createEl('span', { class: 'text-xs tabular-nums text-ink-600', text: `${c.product_count} items` }),
          ]),
        ]),
      ]),
    ),
  );

/** "Can't find it?" band with the three request steps. */
const requestSteps = () =>
  createEl('section', { 'aria-labelledby': 'request-title', class: 'mt-16 rounded-card bg-ink-900 p-6 text-white sm:p-10' }, [
    createEl('div', { class: 'grid gap-8 lg:grid-cols-[1fr_2fr] lg:items-center' }, [
      createEl('div', {}, [
        createEl('h2', { id: 'request-title', class: 'text-3xl text-white', text: "Can't find it? Request it." }),
        createEl('p', { class: 'mt-3 text-white/80', text: 'A product we do not sell, a sold-out item or your own design: we print it for you.' }),
        createEl('div', { class: 'mt-6' }, linkButton('#/request', 'send', 'Send a request', PRIMARY_LINK)),
      ]),
      createEl(
        'ol',
        { class: 'grid gap-4 sm:grid-cols-3' },
        [
          ['chat-square-text', 'Tell us', 'What you need, the size and the colour. A link to a 3D model helps.'],
          ['tag', 'Get a quote', 'We reply with a price. You accept or decline in My orders.'],
          ['box-seam', 'We print & ship', 'Printed, checked and delivered to your door.'],
        ].map(([icon, title, text], index) =>
          createEl('li', { class: 'rounded-card bg-white/10 p-5' }, [
            createEl('span', { class: 'flex items-center gap-2 text-sm font-semibold text-brand-500' }, [
              createEl('i', { class: `bi bi-${icon} text-lg`, 'aria-hidden': 'true' }),
              `Step ${index + 1}`,
            ]),
            createEl('h3', { class: 'mt-2 text-lg text-white', text: title }),
            createEl('p', { class: 'mt-1 text-sm text-white/80', text }),
          ]),
        ),
      ),
    ]),
  ]);

/**
 * Draw the home page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {import('@shared/utils/router.js').RouteContext} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  // Keeps checking the API; stop that when the user leaves this page.
  const apiStatus = ApiStatusBadge();
  ctx.onLeave(apiStatus.stop);

  const status = createEl('p', { role: 'status', class: 'sr-only' });
  const announce = (text) => {
    status.textContent = '';
    window.setTimeout(() => {
      status.textContent = text;
    }, 50);
  };
  const categoriesSlot = createEl('div');
  const featuredSlot = createEl('div');

  const categoriesSection = createEl('section', { 'aria-labelledby': 'categories-title', class: 'mt-16', hidden: true }, [
    sectionHeading('categories-title', 'Shop by category', null, { href: '#/shop', text: 'All products' }),
    categoriesSlot,
  ]);
  const featuredSection = createEl('section', { 'aria-labelledby': 'featured-title', class: 'mt-16', hidden: true }, [
    sectionHeading('featured-title', 'Bestsellers', 'Picked by the PrintNest team.', { href: '#/shop', text: 'See all' }),
    featuredSlot,
  ]);

  const heroSection = hero(apiStatus);
  container.append(heroSection, promises(), status, categoriesSection, featuredSection, requestSteps());

  // The sections only appear when Django answers (the badge above explains
  // what is wrong when it does not).
  api
    .get('/catalog/categories/')
    .then((categories) => {
      const shown = categories.filter((c) => c.product_count > 0);
      if (!ctx.isCurrent() || !shown.length) return;
      categoriesSlot.replaceChildren(categoryTiles(shown));
      categoriesSection.hidden = false;
    })
    .catch(() => {});
  api
    .get('/catalog/products/?featured=1')
    .then((products) => {
      if (!ctx.isCurrent() || !products.length) return;
      featuredSlot.replaceChildren(ProductGrid(products.slice(0, 8), { announce, columns: 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' }));
      heroSection.showPhotos(products);
      featuredSection.hidden = false;
    })
    .catch(() => {});
}
