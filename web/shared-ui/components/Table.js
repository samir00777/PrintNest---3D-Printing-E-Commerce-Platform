// Table component: columns + rows with optional row action buttons.
// On small screens the table scrolls sideways inside its own box, never the page.
import { createEl } from '../utils/dom.js';
import { Button } from './Button.js';
import { EmptyState } from './EmptyState.js';

/**
 * @typedef {Object} TableColumn
 * @property {string} key - Property of the row to show.
 * @property {string} label - Column heading.
 * @property {(row: Object) => (string|number|Node)} [render] - Custom cell content.
 *   Strings are shown as text, never as HTML.
 * @property {'left'|'right'} [align='left'] - Use "right" for numbers and prices.
 * @property {boolean} [mono=false] - Monospace font, for SKUs and order IDs.
 */

/**
 * @typedef {Object} TableAction
 * @property {string|function(Object): string} label - Button text, e.g. "Delete" (or a function of the row, e.g. "Hide"/"Show").
 * @property {string} [icon] - Bootstrap icon name without "bi-".
 * @property {'primary'|'secondary'|'ghost'|'danger'} [variant='ghost']
 * @property {(row: Object, button: HTMLButtonElement) => void} onClick
 */

/**
 * Create a responsive table.
 *
 * @param {Object} options
 * @param {Array<TableColumn>} options.columns
 * @param {Array<Object>} [options.rows=[]]
 * @param {Array<TableAction>} [options.actions=[]] - Buttons shown in each row.
 * @param {string} options.caption - Describes the table for screen readers
 *   (also used as the scroll box label).
 * @param {(row: Object) => string} [options.rowLabel] - Names a row inside action
 *   buttons' accessible names ("Delete Benchy"); defaults to the first column.
 * @param {Object} [options.empty] - EmptyState options shown when there are no rows.
 * @returns {HTMLDivElement} The wrapper, with an extra `setRows(rows)` method.
 */
export function Table({ columns, rows = [], actions = [], caption, rowLabel, empty = {} }) {
  const wrapper = createEl('div');
  const labelFor = rowLabel || ((row) => String(row[columns[0].key] ?? ''));

  const headCell = (column) =>
    createEl('th', {
      scope: 'col',
      class: `whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-600 ${
        column.align === 'right' ? 'text-right' : 'text-left'
      }`,
      text: column.label,
    });

  const bodyCell = (column, row) => {
    const value = column.render ? column.render(row) : row[column.key];
    return createEl(
      'td',
      {
        class: [
          'whitespace-nowrap px-4 py-3 text-sm text-ink-900',
          column.align === 'right' ? 'text-right tabular-nums' : 'text-left',
          column.mono ? 'font-mono' : '',
        ].join(' '),
      },
      value ?? '',
    );
  };

  const actionsCell = (row) =>
    createEl(
      'td',
      { class: 'whitespace-nowrap px-4 py-1 text-right' },
      createEl(
        'div',
        { class: 'flex justify-end gap-1' },
        actions.map((action) => {
          // The label can depend on the row, e.g. "Hide" or "Show".
          const label = typeof action.label === 'function' ? action.label(row) : action.label;
          const button = Button({
            label,
            icon: action.icon,
            variant: action.variant || 'ghost',
            size: 'sm',
            // Visible text is just "Delete"; screen readers hear "Delete Benchy".
            ariaLabel: `${label} ${labelFor(row)}`,
          });
          button.addEventListener('click', () => action.onClick(row, button));
          return button;
        }),
      ),
    );

  /**
   * Replace the table rows and re-draw (shows the empty state when there are none).
   *
   * @param {Array<Object>} newRows
   * @returns {void}
   */
  wrapper.setRows = (newRows) => {
    wrapper.replaceChildren();

    if (!newRows || newRows.length === 0) {
      wrapper.append(EmptyState({ icon: 'table', title: 'Nothing to show yet', ...empty }));
      return;
    }

    const headRow = createEl('tr', {}, [
      columns.map(headCell),
      actions.length > 0 && createEl('th', { scope: 'col', class: 'px-4 py-3 text-right' }, [
        createEl('span', { class: 'sr-only', text: 'Actions' }),
      ]),
    ]);

    const bodyRows = newRows.map((row) =>
      createEl('tr', { class: 'border-t border-line hover:bg-surface' }, [
        columns.map((column) => bodyCell(column, row)),
        actions.length > 0 && actionsCell(row),
      ]),
    );

    const table = createEl('table', { class: 'w-full border-collapse' }, [
      caption && createEl('caption', { class: 'sr-only', text: caption }),
      createEl('thead', { class: 'bg-surface' }, headRow),
      createEl('tbody', {}, bodyRows),
    ]);

    // tabindex + role + label let keyboard users focus the box and scroll it
    // with the arrow keys when the table is wider than the screen.
    // `relative` keeps absolutely positioned children (the sr-only "Actions"
    // label) inside the scroll box; without it they widen the whole page.
    wrapper.append(
      createEl(
        'div',
        {
          class: 'relative overflow-x-auto rounded-card border border-line bg-white shadow-soft',
          role: 'region',
          'aria-label': caption || 'Table',
          tabindex: '0',
        },
        table,
      ),
    );
  };

  wrapper.setRows(rows);
  return wrapper;
}
