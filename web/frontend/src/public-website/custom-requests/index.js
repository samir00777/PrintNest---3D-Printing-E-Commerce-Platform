// Request page (#/request): ask for a product the shop doesn't sell, a
// sold-out product or your own design. Django checks and saves the request
// (POST /api/requests/); staff reply with a quote. No login needed.
import { Form } from '@shared/components/Form.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { currentUser } from '@shared/utils/auth.js';
import { getChoices } from '@shared/utils/choices.js';
import { createEl } from '@shared/utils/dom.js';
import { formatPrice } from '@shared/utils/format.js';

const LINK = 'font-medium text-accent-700 underline underline-offset-4';

// Icon and one-line help for each request type. The types themselves (and
// their names) come from Django: GET /api/choices/ -> request_kinds.
const KIND_INFO = {
  product: { icon: 'search-heart', help: "Something we don't sell yet, e.g. a stand for a special device." },
  restock: { icon: 'bell', help: 'A product from the shop that is sold out right now.' },
  custom: { icon: 'rulers', help: 'Your own 3D model or idea, printed for you.' },
};

/** Shown after Django saved the request. */
function requestSent(saved, loggedIn) {
  return createEl('div', { role: 'status', class: 'rounded-card bg-white p-8 text-center shadow-soft' }, [
    createEl('i', { class: 'bi bi-send-check text-5xl text-success', 'aria-hidden': 'true' }),
    createEl('h2', { class: 'mt-3 text-2xl', text: 'Request sent' }),
    // The site sends no emails: logged-in customers see the reply in My orders,
    // and staff answer visitors at the email address they gave.
    createEl('p', {
      class: 'mt-2 text-ink-600',
      text: loggedIn
        ? `We got "${saved.title}". Our reply with the price and date will show in My orders.`
        : `We got "${saved.title}". We will reply to ${saved.email} with the price and date.`,
    }),
    createEl('div', { class: 'mt-5 flex flex-wrap justify-center gap-4' }, [
      loggedIn && createEl('a', { href: '#/orders', class: LINK, text: 'Follow it in My orders' }),
      createEl('a', { href: '#/shop', class: LINK, text: 'Back to the shop' }),
    ]),
  ]);
}

/** Radio cards: "What do you need?" */
function kindPicker(kinds, selected, onPick) {
  return createEl('fieldset', { class: 'mb-6' }, [
    createEl('legend', { class: 'mb-3 text-lg font-semibold text-ink-900', text: 'What do you need?' }),
    createEl(
      'div',
      { class: 'grid gap-3 sm:grid-cols-3' },
      kinds.map((kind) => {
        const info = KIND_INFO[kind.value] || { icon: 'question-circle', help: '' };
        const radio = createEl('input', {
          type: 'radio',
          name: 'kind',
          value: kind.value,
          checked: kind.value === selected,
          class: 'peer sr-only',
          on: { change: () => onPick(kind.value) },
        });
        return createEl('label', { class: 'relative block cursor-pointer' }, [
          radio,
          createEl(
            'span',
            {
              class:
                'flex h-full flex-col gap-1 rounded-card border-2 border-line bg-white p-4 hover:border-brand-500 ' +
                'peer-checked:border-brand-700 peer-checked:bg-brand-50 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500',
            },
            [
              createEl('i', { class: `bi bi-${info.icon} text-2xl text-brand-700`, 'aria-hidden': 'true' }),
              createEl('span', { class: 'font-semibold text-ink-900', text: kind.label }),
              createEl('span', { class: 'text-sm text-ink-600', text: info.help }),
            ],
          ),
        ]);
      }),
    ),
  ]);
}

/** Form fields for one request type; `values` keeps what was already typed. */
function fieldsFor(kind, choices, soldOut, values) {
  const contact = [
    { name: 'name', label: 'Your name', required: true, autocomplete: 'name', value: values.name },
    { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email', value: values.email },
    { name: 'phone', label: 'Phone', type: 'tel', autocomplete: 'tel', helperText: 'Optional.', value: values.phone },
  ];
  const quantity = { name: 'quantity', label: 'How many?', type: 'number', required: true, min: 1, max: 1000, value: values.quantity || '1' };
  const material = { name: 'material', label: 'Material', type: 'select', required: true, options: choices.materials, value: values.material || 'PLA' };

  if (kind === 'restock') {
    return [
      {
        name: 'product',
        label: 'Sold-out product',
        type: 'select',
        required: true,
        options: [{ value: '', label: 'Choose a product' }, ...soldOut.map((p) => ({ value: String(p.id), label: `${p.name} (${formatPrice(p.price)})` }))],
        value: values.product || '',
        helperText: soldOut.length ? 'We print it again for you.' : 'Nothing is sold out right now.',
      },
      quantity,
      { name: 'description', label: 'Anything else?', type: 'textarea', helperText: 'Optional: colour, when you need it.', value: values.description },
      ...contact,
    ];
  }
  const isProduct = kind === 'product';
  return [
    {
      name: 'title',
      label: isProduct ? 'What product do you need?' : 'What should we print?',
      required: true,
      placeholder: isProduct ? 'e.g. Stand for an 18-inch laptop' : 'e.g. Replacement knob for my oven',
      value: values.title,
    },
    { name: 'description', label: 'Details', type: 'textarea', required: true, helperText: 'Size, colour, what it is for, when you need it.', value: values.description },
    material,
    quantity,
    {
      name: 'model_link',
      label: isProduct ? 'Link to a picture or example' : 'Link to your 3D model',
      type: 'url',
      helperText: isProduct ? 'Optional, e.g. a product page that shows what you mean.' : 'Optional, e.g. a Printables or Google Drive link to the STL file.',
      value: values.model_link,
    },
    ...contact,
  ];
}

/**
 * Draw the Request page. ?kind=restock&product=5 or ?kind=product&title=...
 * pick the type and fill in the form (links from the shop use them).
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const body = createEl('div');
  container.append(
    createEl('div', { class: 'mx-auto max-w-3xl' }, [
      createEl('h1', { class: 'text-3xl sm:text-4xl', text: 'Request a product' }),
      createEl('p', { class: 'mb-8 mt-2 text-ink-600', text: 'Tell us what you need. We reply with a price, and you decide.' }),
      body,
    ]),
  );

  const user = currentUser();
  const loggedIn = Boolean(user);
  // What was typed so far, so switching the type doesn't clear the form.
  const values = {
    name: user && user.name !== user.email ? user.name : '',
    email: user?.email || '',
    title: ctx.query.title || '',
    product: ctx.query.product || '',
  };

  // Request types, materials and the sold-out products all come from Django.
  loadInto(
    body,
    ctx,
    () => Promise.all([getChoices(), api.get('/catalog/products/?in_stock=0')]),
    ([choices, soldOut]) => {
      const kinds = choices.request_kinds;
      let kind = kinds.some((k) => k.value === ctx.query.kind) ? ctx.query.kind : kinds[0].value;
      const formSlot = createEl('div');

      const drawForm = () => {
        const form = Form({
          fields: fieldsFor(kind, choices, soldOut, values),
          submitText: 'Send request',
          onSubmit: async (typed) => {
            const request = { ...typed, kind };
            if (kind === 'restock') {
              // The product name becomes the request title; Django checks the product.
              const product = soldOut.find((p) => String(p.id) === typed.product);
              request.title = product ? product.name : 'Sold-out product';
              request.product = Number(typed.product) || null;
              if (product) request.material = product.material;
            }
            const saved = await api.post('/requests/', request);
            if (ctx.isCurrent()) body.replaceChildren(requestSent(saved, loggedIn));
          },
        });
        // Remember typing, so it survives a switch between request types.
        form.addEventListener('input', (event) => {
          if (event.target.name) values[event.target.name] = event.target.value;
        });
        form.addEventListener('change', (event) => {
          if (event.target.name) values[event.target.name] = event.target.value;
        });
        formSlot.replaceChildren(form);
      };

      const picker = kindPicker(kinds, kind, (picked) => {
        kind = picked;
        drawForm();
      });
      drawForm();

      return createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft sm:p-8' }, [
        picker,
        formSlot,
      ]);
    },
  );
}
