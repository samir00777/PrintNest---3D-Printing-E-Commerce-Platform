// Shop page: products from Django (GET /api/catalog/products/), with search
// and material filters that Django applies, and "Add to cart" buttons.
import { Button } from '@shared/components/Button.js';
import { EmptyState } from '@shared/components/EmptyState.js';
import { Input } from '@shared/components/Input.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { getChoices } from '@shared/utils/choices.js';
import { createEl } from '@shared/utils/dom.js';
import { formatPrice } from '@shared/utils/format.js';
import { addToCart } from '../cart-and-checkout/cart.js';

/** One product card. `announce` tells screen readers what was added. */
function productCard(product, announce) {
  const addButton = Button({
    label: product.in_stock ? 'Add to cart' : 'Out of stock',
    icon: product.in_stock ? 'cart-plus' : null,
    variant: product.in_stock ? 'primary' : 'secondary',
    className: 'w-full',
    disabled: !product.in_stock,
    onClick: () => {
      addToCart(product.id);
      announce(`${product.name} added to your cart.`);
    },
  });

  return createEl('article', { class: 'flex flex-col rounded-card bg-white p-5 shadow-soft' }, [
    createEl('p', { class: 'font-mono text-xs text-ink-600', text: `${product.material_label} · ${product.sku}` }),
    createEl('h2', { class: 'mt-1 text-xl', text: product.name }),
    product.description && createEl('p', { class: 'mt-2 text-sm text-ink-600', text: product.description }),
    createEl('div', { class: 'mt-auto flex items-baseline justify-between gap-2 pt-4' }, [
      createEl('p', { class: 'text-lg font-semibold tabular-nums text-ink-900', text: formatPrice(product.price) }),
      createEl('p', {
        class: `text-sm ${product.in_stock ? 'text-success' : 'font-medium text-warning'}`,
        text: product.in_stock ? `${product.stock} in stock` : 'Out of stock',
      }),
    ]),
    createEl('div', { class: 'mt-4' }, addButton),
  ]);
}

/**
 * Draw the Shop page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const results = createEl('div', { class: 'mt-6' });
  // Polite live region: "Benchy boat added to your cart."
  const status = createEl('p', { role: 'status', class: 'sr-only' });
  const announce = (text) => {
    status.textContent = '';
    window.setTimeout(() => {
      status.textContent = text;
    }, 50);
  };

  const search = Input({ label: 'Search', name: 'search', type: 'search', placeholder: 'e.g. vase' });
  const material = Input({ label: 'Material', name: 'material', type: 'select', options: [{ value: '', label: 'All materials' }] });
  // Material names come from Django (GET /api/choices/).
  getChoices()
    .then((choices) => material.input.append(...choices.materials.map((m) => createEl('option', { value: m.value, text: m.label }))))
    .catch(() => {});

  const load = () => {
    const query = new URLSearchParams();
    if (search.getValue()) query.set('search', search.getValue());
    if (material.getValue()) query.set('material', material.getValue());
    const queryText = query.toString();
    loadInto(
      results,
      ctx,
      () => api.get(`/catalog/products/${queryText ? `?${queryText}` : ''}`),
      (products) =>
        products.length
          ? createEl('div', { class: 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' }, products.map((p) => productCard(p, announce)))
          : EmptyState({ icon: 'search', title: 'No products found', message: 'Try another word or material.' }),
    );
  };

  const filters = createEl(
    'form',
    {
      role: 'search',
      class: 'grid items-end gap-x-4 sm:grid-cols-[1fr_14rem_auto]',
      on: {
        submit: (event) => {
          event.preventDefault();
          load();
        },
      },
    },
    [search, material, createEl('div', { class: 'mb-4' }, Button({ label: 'Search', icon: 'search', type: 'submit', className: 'w-full' }))],
  );
  material.input.addEventListener('change', load);

  container.append(
    createEl('h1', { class: 'mb-2 text-3xl', text: 'Shop' }),
    createEl('p', { class: 'mb-6 text-ink-600', text: 'Ready-made prints, checked and packed by us.' }),
    filters,
    status,
    results,
  );
  load();
}
