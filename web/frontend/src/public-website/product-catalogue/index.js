// Shop page: categories, search, material, sort and "in stock only". Django
// does the filtering and sorting (GET /api/catalog/products/?...); this page
// only sends the choices and draws the product cards.
import { Button } from '@shared/components/Button.js';
import { EmptyState } from '@shared/components/EmptyState.js';
import { Input } from '@shared/components/Input.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { getChoices } from '@shared/utils/choices.js';
import { createEl } from '@shared/utils/dom.js';
import { ProductGrid } from './product-card.js';

const FILTER_KEYS = ['search', 'category', 'material', 'sort', 'in_stock'];

/** Shop link for a category (keeps the sort order the customer picked). */
const categoryUrl = (slug, sort) => {
  const query = new URLSearchParams();
  if (slug) query.set('category', slug);
  if (sort) query.set('sort', sort);
  const text = query.toString();
  return `#/shop${text ? `?${text}` : ''}`;
};

/** Link to the request form, e.g. when a search finds nothing. */
function requestLink(searchText) {
  const query = new URLSearchParams({ kind: 'product' });
  if (searchText) query.set('title', searchText);
  return createEl(
    'a',
    {
      href: `#/request?${query}`,
      class: 'inline-flex min-h-11 items-center gap-2 rounded-btn bg-brand-700 px-5 font-medium text-white hover:brightness-95',
    },
    [createEl('i', { class: 'bi bi-lightbulb', 'aria-hidden': 'true' }), 'Request this product'],
  );
}

/** Category list: a sidebar on big screens, scrollable chips on phones. */
function categoryNav(categories, filters) {
  const all = { slug: '', name: 'All products', icon: 'grid', product_count: categories.reduce((n, c) => n + c.product_count, 0) };
  const items = [all, ...categories];
  const isCurrent = (slug) => (filters.category || '') === slug;

  const sideLink = (c) =>
    createEl(
      'a',
      {
        href: categoryUrl(c.slug, filters.sort),
        'aria-current': isCurrent(c.slug) ? 'page' : null,
        class:
          'flex min-h-11 items-center gap-3 rounded-btn px-3 text-sm text-ink-900 hover:bg-brand-50 ' +
          'aria-[current=page]:bg-brand-50 aria-[current=page]:font-semibold aria-[current=page]:text-brand-700',
      },
      [
        createEl('i', { class: `bi bi-${c.icon} text-base`, 'aria-hidden': 'true' }),
        createEl('span', { class: 'flex-1', text: c.name }),
        createEl('span', { class: 'text-xs tabular-nums text-ink-600', text: String(c.product_count) }),
      ],
    );

  const chip = (c) =>
    createEl(
      'a',
      {
        href: categoryUrl(c.slug, filters.sort),
        'aria-current': isCurrent(c.slug) ? 'page' : null,
        class:
          'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm text-ink-900 ' +
          'aria-[current=page]:border-brand-700 aria-[current=page]:bg-brand-700 aria-[current=page]:text-white',
      },
      [createEl('i', { class: `bi bi-${c.icon}`, 'aria-hidden': 'true' }), c.name],
    );

  return {
    sidebar: createEl('nav', { 'aria-label': 'Categories', class: 'sticky top-20 hidden rounded-card bg-white p-3 shadow-soft lg:block' }, [
      createEl('p', { class: 'px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-ink-600', text: 'Categories' }),
      createEl('ul', { class: 'flex flex-col gap-0.5' }, items.map((c) => createEl('li', {}, sideLink(c)))),
    ]),
    chips: createEl('nav', { 'aria-label': 'Categories', class: '-mx-4 overflow-x-auto px-4 pb-2 lg:hidden' }, [
      createEl('ul', { class: 'flex gap-2' }, items.map((c) => createEl('li', {}, chip(c)))),
    ]),
  };
}

/**
 * Draw the Shop page. Filters are kept in the address (#/shop?category=toys&sort=price),
 * so links from the home page work and the page can be shared.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, ctx.query[key] || '']));

  const heading = createEl('h1', { class: 'text-3xl sm:text-4xl', text: 'Shop' });
  const intro = createEl('p', { class: 'mt-2 text-ink-600', text: 'Ready-made 3D prints, checked and packed by us.' });
  const results = createEl('div', { class: 'mt-6' });
  const count = createEl('p', { class: 'text-sm text-ink-600', 'aria-live': 'polite' });
  // Polite live region: "Flexi dragon added to your cart."
  const status = createEl('p', { role: 'status', class: 'sr-only' });
  const announce = (text) => {
    status.textContent = '';
    window.setTimeout(() => {
      status.textContent = text;
    }, 50);
  };

  const search = Input({ label: 'Search', name: 'search', type: 'search', placeholder: 'e.g. laptop stand', value: filters.search });
  const material = Input({ label: 'Material', name: 'material', type: 'select', options: [{ value: '', label: 'All materials' }] });
  const sort = Input({ label: 'Sort by', name: 'sort', type: 'select', options: [] });
  const inStock = createEl('input', { type: 'checkbox', id: 'shop-in-stock', class: 'size-5 accent-brand-700', checked: filters.in_stock === '1' });

  /** Read the controls, put them in the address bar and ask Django for the products. */
  const load = () => {
    filters.search = search.getValue();
    filters.material = material.getValue();
    filters.sort = sort.getValue();
    filters.in_stock = inStock.checked ? '1' : '';
    const query = new URLSearchParams();
    for (const key of FILTER_KEYS) if (filters[key]) query.set(key, filters[key]);
    const queryText = query.toString();
    // replaceState: update the address without drawing the page again.
    window.history.replaceState(null, '', `#/shop${queryText ? `?${queryText}` : ''}`);

    loadInto(
      results,
      ctx,
      () => api.get(`/catalog/products/${queryText ? `?${queryText}` : ''}`),
      (products) => {
        count.textContent = `${products.length} ${products.length === 1 ? 'product' : 'products'}`;
        if (!products.length) {
          return EmptyState({
            icon: 'search',
            title: 'No products found',
            message: 'Try another word or category, or ask us to print it for you.',
            action: requestLink(filters.search),
          });
        }
        return ProductGrid(products, { announce, columns: 'sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4' });
      },
    );
  };

  const toolbar = createEl(
    'form',
    {
      role: 'search',
      // Phones: search on its own row, then material and sort side by side, so the products show sooner.
      class: 'grid grid-cols-2 items-end gap-x-3 rounded-card bg-white p-4 shadow-soft sm:gap-x-4 lg:grid-cols-[1fr_12rem_12rem_auto]',
      on: {
        submit: (event) => {
          event.preventDefault();
          load();
        },
      },
    },
    [
      search,
      material,
      sort,
      createEl('div', { class: 'col-span-2 mb-4 lg:col-span-1' }, Button({ label: 'Search', icon: 'search', type: 'submit', className: 'w-full' })),
    ],
  );
  search.classList.add('col-span-2', 'lg:col-span-1');
  material.input.addEventListener('change', load);
  sort.input.addEventListener('change', load);
  inStock.addEventListener('change', load);

  const sidebarSlot = createEl('div');
  const chipsSlot = createEl('div');

  container.append(
    createEl('div', { class: 'grid gap-8 lg:grid-cols-[15rem_1fr]' }, [
      createEl('aside', {}, sidebarSlot),
      createEl('div', { class: 'min-w-0' }, [
        createEl('div', { class: 'mb-6' }, [heading, intro]),
        chipsSlot,
        toolbar,
        createEl('div', { class: 'mt-4 flex flex-wrap items-center justify-between gap-3' }, [
          count,
          createEl('label', { for: 'shop-in-stock', class: 'flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-ink-900' }, [
            inStock,
            'In stock only',
          ]),
        ]),
        status,
        results,
        createEl('section', { class: 'mt-12 flex flex-col items-start gap-4 rounded-card bg-ink-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8' }, [
          createEl('div', {}, [
            createEl('h2', { class: 'text-2xl text-white', text: "Can't find what you need?" }),
            createEl('p', { class: 'mt-1 text-white/80', text: 'Tell us what it is. We reply with a price and print it for you.' }),
          ]),
          requestLink(''),
        ]),
      ]),
    ]),
  );

  // Categories, materials and sort orders all come from Django.
  Promise.all([api.get('/catalog/categories/'), getChoices()])
    .then(([categories, choices]) => {
      if (!ctx.isCurrent()) return;
      const nav = categoryNav(categories, filters);
      sidebarSlot.replaceChildren(nav.sidebar);
      chipsSlot.replaceChildren(nav.chips);
      const current = categories.find((c) => c.slug === filters.category);
      if (current) {
        heading.textContent = current.name;
        intro.textContent = current.description || intro.textContent;
      }
      material.input.append(...choices.materials.map((m) => createEl('option', { value: m.value, text: m.label })));
      sort.input.append(...choices.product_sorts.map((s) => createEl('option', { value: s.value, text: s.label })));
      material.setValue(filters.material);
      sort.setValue(filters.sort || 'name');
    })
    .catch(() => {}) // the product list shows its own error and Try again button
    .finally(() => {
      if (ctx.isCurrent()) load();
    });
}
