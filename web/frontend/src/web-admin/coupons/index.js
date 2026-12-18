// Admin Coupons page: discount codes kept in Django. Staff add, edit, switch
// off and delete them; Django checks the rules and works out every discount.
import { Button } from '@shared/components/Button.js';
import { confirmDialog } from '@shared/components/ConfirmDialog.js';
import { openFormDialog } from '@shared/components/FormDialog.js';
import { loadInto } from '@shared/components/PageStates.js';
import { StatusPill } from '@shared/components/StatusPill.js';
import { Table } from '@shared/components/Table.js';
import { api } from '@shared/utils/api.js';
import { createEl } from '@shared/utils/dom.js';
import { formatDate, formatPrice } from '@shared/utils/format.js';

const KINDS = [
  { value: 'percent', label: 'Percent off the items' },
  { value: 'amount', label: 'Fixed amount off' },
];

/** Form fields for a coupon; `coupon` fills them in when editing. */
function couponFields(coupon = {}) {
  return [
    { name: 'code', label: 'Code', required: true, value: coupon.code, placeholder: 'e.g. DIWALI15', helperText: 'What customers type. Letters, digits, - and _.' },
    { name: 'description', label: 'Shown in the cart', value: coupon.description, placeholder: 'e.g. 15% off for Diwali' },
    { name: 'kind', label: 'Type', type: 'select', required: true, options: KINDS, value: coupon.kind || 'percent' },
    { name: 'value', label: 'Value', type: 'number', required: true, min: 0.01, step: '0.01', value: coupon.value, helperText: 'Percent (e.g. 10) or rupees (e.g. 100).' },
    { name: 'min_order', label: 'Minimum items total (Rs.)', type: 'number', min: 0, step: '0.01', value: coupon.min_order ?? '0' },
    { name: 'max_discount', label: 'Most it can take off (Rs.)', type: 'number', min: 0, step: '0.01', value: coupon.max_discount ?? '', helperText: 'Percent coupons only. Empty = no limit.' },
    { name: 'usage_limit', label: 'How many orders may use it', type: 'number', min: 1, step: '1', value: coupon.usage_limit ?? '', helperText: 'Empty = no limit.' },
    { name: 'valid_until', label: 'Last day', type: 'date', value: coupon.valid_until ? coupon.valid_until.slice(0, 10) : '', helperText: 'Empty = no end date.' },
  ];
}

/** Form values -> what Django expects (empty boxes become "no value"). */
function toApi(values) {
  const body = { ...values };
  ['max_discount', 'usage_limit', 'valid_until'].forEach((key) => {
    if (body[key] === '') body[key] = null;
  });
  // The coupon works until the end of the last day.
  if (body.valid_until) body.valid_until = `${body.valid_until}T23:59:59`;
  return body;
}

/** "10%" or "Rs. 100", plus the cap and minimum, in words. */
function describeDiscount(coupon) {
  const off = coupon.kind === 'percent' ? `${Number(coupon.value)}% off` : `${formatPrice(coupon.value)} off`;
  const cap = coupon.kind === 'percent' && coupon.max_discount ? `, max ${formatPrice(coupon.max_discount)}` : '';
  const min = Number(coupon.min_order) > 0 ? `, from ${formatPrice(coupon.min_order)}` : '';
  return `${off}${cap}${min}`;
}

/**
 * Draw the Coupons page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {Object} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  const notice = createEl('p', { role: 'status', class: 'mb-4 text-sm font-medium text-success empty:hidden' });
  const body = createEl('div');
  const say = (text) => {
    notice.textContent = text;
  };

  const load = () =>
    loadInto(body, ctx, () => api.get('/orders/coupons/'), (coupons) => {
      const addButton = Button({
        label: 'Add coupon',
        icon: 'plus-lg',
        onClick: async () => {
          const saved = await openFormDialog({ title: 'Add coupon', fields: couponFields(), submitText: 'Add', onSubmit: (values) => api.post('/orders/coupons/', toApi(values)) });
          if (saved) {
            say('Coupon added.');
            load();
          }
        },
      });

      const table = Table({
        caption: 'Coupons',
        rowLabel: (row) => row.code,
        columns: [
          { key: 'code', label: 'Code', mono: true },
          { key: 'discount', label: 'Discount', render: describeDiscount },
          { key: 'valid_until', label: 'Last day', render: (row) => (row.valid_until ? formatDate(row.valid_until) : 'No end') },
          { key: 'times_used', label: 'Used', align: 'right', render: (row) => (row.usage_limit ? `${row.times_used} / ${row.usage_limit}` : String(row.times_used)) },
          { key: 'is_active', label: 'Status', render: (row) => (row.is_active ? StatusPill('active', 'Active') : StatusPill('off', 'Off')) },
        ],
        rows: coupons,
        empty: { icon: 'ticket-perforated', title: 'No coupons yet', message: 'Add a code customers can type in the cart.' },
        actions: [
          {
            label: 'Edit',
            icon: 'pencil',
            onClick: async (coupon) => {
              const saved = await openFormDialog({ title: `Edit ${coupon.code}`, fields: couponFields(coupon), onSubmit: (values) => api.patch(`/orders/coupons/${coupon.id}/`, toApi(values)) });
              if (saved) {
                say(`Saved ${coupon.code}.`);
                load();
              }
            },
          },
          {
            label: (coupon) => (coupon.is_active ? 'Switch off' : 'Switch on'),
            icon: 'power',
            onClick: async (coupon) => {
              await api.patch(`/orders/coupons/${coupon.id}/`, { is_active: !coupon.is_active });
              say(`${coupon.code} is ${coupon.is_active ? 'off' : 'active'} now.`);
              load();
            },
          },
          {
            label: 'Delete',
            icon: 'trash',
            variant: 'danger',
            onClick: async (coupon) => {
              const sure = await confirmDialog({
                message: `Delete coupon ${coupon.code}? Orders that used it keep their discount.`,
                confirmText: 'Delete',
                danger: true,
              });
              if (!sure) return;
              await api.delete(`/orders/coupons/${coupon.id}/`);
              say(`Deleted ${coupon.code}.`);
              load();
            },
          },
        ],
      });
      return [createEl('div', { class: 'mb-4 flex justify-end' }, addButton), table];
    });

  container.append(notice, body);
  load();
}
