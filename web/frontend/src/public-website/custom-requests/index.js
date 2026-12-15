// Custom print page: the request form is sent to Django (POST /api/requests/),
// which checks it and saves it. No login needed.
import { Form } from '@shared/components/Form.js';
import { loadInto } from '@shared/components/PageStates.js';
import { api } from '@shared/utils/api.js';
import { currentUser } from '@shared/utils/auth.js';
import { getChoices } from '@shared/utils/choices.js';
import { createEl } from '@shared/utils/dom.js';

const LINK = 'font-medium text-accent-700 underline underline-offset-4';

/** Shown after Django saved the request. */
function requestSent(saved, loggedIn) {
  return createEl('div', { role: 'status', class: 'rounded-card bg-white p-6 text-center shadow-soft' }, [
    createEl('i', { class: 'bi bi-send-check text-4xl text-success', 'aria-hidden': 'true' }),
    createEl('h2', { class: 'mt-2 text-2xl', text: 'Request sent' }),
    createEl('p', { class: 'mt-2 text-ink-600', text: `We got "${saved.title}" and will email a quote to ${saved.email}.` }),
    loggedIn && createEl('a', { href: '#/orders', class: `${LINK} mt-4 inline-block`, text: 'Follow it in My orders' }),
  ]);
}

/**
 * Draw the Custom print page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const body = createEl('div');
  container.append(
    createEl('div', { class: 'mx-auto max-w-2xl' }, [
      createEl('h1', { class: 'text-3xl', text: 'Custom print' }),
      createEl('p', { class: 'mb-6 mt-2 text-ink-600', text: 'Tell us what you need. We reply with a price, and you decide.' }),
      body,
    ]),
  );

  const user = currentUser();
  const knownName = user && user.name !== user.email ? user.name : '';

  // The material list comes from Django (GET /api/choices/).
  loadInto(body, ctx, getChoices, (choices) => {
    const form = Form({
      fields: [
        { name: 'name', label: 'Your name', required: true, autocomplete: 'name', value: knownName },
        { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email', value: user?.email },
        { name: 'phone', label: 'Phone', type: 'tel', autocomplete: 'tel', helperText: 'Optional.' },
        { name: 'title', label: 'What should we print?', required: true, placeholder: 'e.g. Phone stand' },
        { name: 'description', label: 'Details', type: 'textarea', required: true, helperText: 'Size, colour, what it is for, when you need it.' },
        { name: 'material', label: 'Material', type: 'select', required: true, options: choices.materials, value: 'PLA' },
        { name: 'quantity', label: 'How many?', type: 'number', required: true, min: 1, max: 1000, value: '1' },
        { name: 'model_link', label: 'Link to your 3D model', type: 'url', helperText: 'Optional, e.g. a Printables or Google Drive link to the STL file.' },
      ],
      submitText: 'Send request',
      onSubmit: async (values) => {
        const saved = await api.post('/requests/', values);
        if (ctx.isCurrent()) body.replaceChildren(requestSent(saved, Boolean(user)));
      },
    });
    return createEl('div', { class: 'rounded-card bg-white p-6 shadow-soft' }, form);
  });
}
