// Admin Requests page: customer requests from Django (missing products,
// sold-out products, own designs); staff send quotes, reject or complete
// them. Django decides which steps are allowed.
import { openFormDialog } from '@shared/components/FormDialog.js';
import { Input } from '@shared/components/Input.js';
import { loadInto } from '@shared/components/PageStates.js';
import { StatusPill } from '@shared/components/StatusPill.js';
import { Table } from '@shared/components/Table.js';
import { api } from '@shared/utils/api.js';
import { getChoices } from '@shared/utils/choices.js';
import { createEl } from '@shared/utils/dom.js';
import { formatDate, formatPrice } from '@shared/utils/format.js';

/** What the customer asked for, shown above the staff form. */
function requestDetails(request) {
  const rows = [
    ['Status', StatusPill(request.status, request.status_label)],
    ['Type', request.product_name ? `${request.kind_label}: ${request.product_name}` : request.kind_label],
    ['From', `${request.name} · ${request.email}${request.phone ? ` · ${request.phone}` : ''}`],
    ['Wants', `${request.quantity} × ${request.material_label}`],
    ['Details', request.description],
    ['Quote', request.quoted_price ? formatPrice(request.quoted_price) : null],
  ];
  return createEl('div', { class: 'text-sm' }, [
    createEl(
      'dl',
      { class: 'grid grid-cols-[auto_1fr] gap-x-4 gap-y-1' },
      rows.filter(([, value]) => value).flatMap(([label, value]) => [
        createEl('dt', { class: 'text-ink-600', text: label }),
        createEl('dd', { class: 'whitespace-pre-line text-ink-900' }, value),
      ]),
    ),
    // A link the customer typed: shown as text + a safe link (no javascript: URLs).
    /^https?:\/\//i.test(request.model_link) &&
      createEl('a', { href: request.model_link, target: '_blank', rel: 'noopener noreferrer', class: 'mt-2 inline-block font-medium text-accent-700 underline', text: 'Open the 3D model link' }),
  ]);
}

/**
 * Draw the Custom requests page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const notice = createEl('p', { role: 'status', class: 'mb-4 text-sm font-medium text-success empty:hidden' });
  const filter = Input({ label: 'Status', name: 'status', type: 'select', options: [{ value: '', label: 'All statuses' }] });
  const kindFilter = Input({ label: 'Type', name: 'kind', type: 'select', options: [{ value: '', label: 'All types' }] });
  // Statuses and request types come from Django (GET /api/choices/).
  getChoices()
    .then((choices) => {
      filter.input.append(...choices.request_statuses.map((s) => createEl('option', { value: s.value, text: s.label })));
      kindFilter.input.append(...choices.request_kinds.map((k) => createEl('option', { value: k.value, text: k.label })));
    })
    .catch(() => {});
  const body = createEl('div');

  const openRequest = async (request) => {
    const statusOptions = [
      { value: '', label: `Keep "${request.status_label}" (only save the message)` },
      ...request.next_statuses.map((next) => ({ value: next.value, label: next.value === 'quoted' ? 'Send quote' : next.label })),
    ];
    const saved = await openFormDialog({
      title: request.title,
      intro: requestDetails(request),
      submitText: 'Save',
      fields: [
        { name: 'status', label: 'Next step', type: 'select', options: statusOptions },
        { name: 'quoted_price', label: 'Quote price (₹)', type: 'number', min: 0, step: '0.01', value: request.quoted_price, helperText: 'Needed for "Send quote".' },
        { name: 'reply', label: 'Message to the customer', type: 'textarea', value: request.reply },
      ],
      onSubmit: (values) => {
        // Only send what was filled in; Django checks the step and the price.
        const change = { reply: values.reply };
        if (values.status) change.status = values.status;
        if (values.quoted_price !== '') change.quoted_price = values.quoted_price;
        return api.patch(`/requests/${request.id}/`, change);
      },
    });
    if (saved) {
      notice.textContent = `Saved "${request.title}".`;
      load();
    }
  };

  const load = () => {
    const status = filter.getValue();
    const query = new URLSearchParams();
    if (status) query.set('status', status);
    if (kindFilter.getValue()) query.set('kind', kindFilter.getValue());
    const queryText = query.toString();
    loadInto(body, ctx, () => api.get(`/requests/${queryText ? `?${queryText}` : ''}`), (requests) =>
      Table({
        caption: 'Customer requests',
        rowLabel: (row) => row.title,
        columns: [
          { key: 'created_at', label: 'Date', render: (row) => formatDate(row.created_at) },
          { key: 'title', label: 'Request' },
          { key: 'kind_label', label: 'Type' },
          { key: 'name', label: 'Customer' },
          { key: 'material_label', label: 'Material' },
          { key: 'quantity', label: 'Qty', align: 'right' },
          { key: 'status', label: 'Status', render: (row) => StatusPill(row.status, row.status_label) },
          { key: 'quoted_price', label: 'Quote', align: 'right', render: (row) => formatPrice(row.quoted_price) },
        ],
        rows: requests,
        empty: { icon: 'lightbulb', title: queryText ? 'No requests match these filters' : 'No requests yet' },
        actions: [{ label: 'Open', icon: 'box-arrow-up-right', onClick: openRequest }],
      }),
    );
  };
  filter.input.addEventListener('change', load);
  kindFilter.input.addEventListener('change', load);

  container.append(notice, createEl('div', { class: 'grid max-w-xl gap-x-4 sm:grid-cols-2' }, [filter, kindFilter]), body);
  load();
}
