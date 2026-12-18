// Input component: a labelled text field (or textarea / select) with helper
// text and an accessible error message linked through aria-describedby.
import { createEl } from '../utils/dom.js';

// Gives every field a unique id, so labels and messages link to the right input.
let idCounter = 0;

const FIELD_CLASSES =
  'block w-full min-h-11 rounded-btn border border-line bg-white px-3 py-2 ' +
  'text-base text-ink-900 placeholder:text-ink-600 ' +
  'aria-invalid:border-danger disabled:bg-surface disabled:text-ink-600';

/**
 * Create a labelled form field.
 *
 * @param {Object} options
 * @param {string} options.label - Visible label text (always shown, never only a placeholder).
 * @param {string} options.name - Field name, used as the key in form values.
 * @param {string} [options.type='text'] - Input type ("text", "email", "password",
 *   "number"...), "textarea" for multi-line text or "select" for a drop-down.
 * @param {Array<{value: string, label: string}>} [options.options] - Choices for "select".
 * @param {string} [options.placeholder]
 * @param {boolean} [options.required=false]
 * @param {string} [options.helperText] - Hint shown under the field.
 * @param {string} [options.value] - Starting value.
 * @param {string} [options.autocomplete] - Browser autofill hint, e.g. "email".
 * @param {string} [options.id] - Custom id; one is generated if missing.
 * @param {number} [options.min] - Smallest value for "number" fields.
 * @param {number} [options.max] - Largest value for "number" fields.
 * @param {string} [options.step] - Step for "number" fields, e.g. "0.01" for prices.
 * @param {string} [options.inputmode] - Phone keyboard hint, e.g. "numeric".
 * @param {number} [options.maxlength] - Most characters the field accepts.
 * @param {number} [options.rows=4] - Height of a "textarea", in lines.
 * @returns {HTMLDivElement} Wrapper element with extra methods:
 *   `setError(msg)`, `getValue()`, `setValue(value)` and the `input` property.
 */
export function Input({
  label,
  name,
  type = 'text',
  placeholder,
  required = false,
  helperText,
  value,
  autocomplete,
  id,
  options = [],
  min,
  max,
  step,
  inputmode,
  maxlength,
  rows = 4,
} = {}) {
  idCounter += 1;
  const inputId = id || `field-${name || 'input'}-${idCounter}`;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const labelEl = createEl('label', { for: inputId, class: 'mb-1 block text-sm font-medium text-ink-900' }, [
    label,
    // The star is only visual; screen readers get the `required` attribute instead.
    required && createEl('span', { class: 'ml-0.5 text-danger', 'aria-hidden': 'true', text: '*' }),
  ]);

  const isTextarea = type === 'textarea';
  const isSelect = type === 'select';
  const tag = isTextarea ? 'textarea' : isSelect ? 'select' : 'input';
  const input = createEl(
    tag,
    {
      id: inputId,
      name,
      type: isTextarea || isSelect ? null : type,
      rows: isTextarea ? rows : null,
      placeholder: isSelect ? null : placeholder,
      required,
      autocomplete,
      min,
      max,
      step,
      inputmode,
      maxlength,
      class: FIELD_CLASSES,
    },
    // Option labels are set as text, so API values can't inject HTML.
    isSelect ? options.map((option) => createEl('option', { value: option.value, text: option.label })) : [],
  );
  if (value !== undefined && value !== null) input.value = value;

  const helperEl = helperText
    ? createEl('p', { id: helperId, class: 'mt-1 text-sm text-ink-600', text: helperText })
    : null;
  const errorEl = createEl('p', { id: errorId, class: 'mt-1 hidden text-sm font-medium text-danger' });

  const wrapper = createEl('div', { class: 'mb-4' }, [labelEl, input, helperEl, errorEl]);

  // Screen readers read the described-by ids in order: helper first, then error.
  const updateDescribedBy = (hasError) => {
    const ids = [helperEl && helperId, hasError && errorId].filter(Boolean);
    if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
    else input.removeAttribute('aria-describedby');
  };
  updateDescribedBy(false);

  /**
   * Show an error under the field, or clear it with an empty message.
   *
   * @param {string} [msg] - Error text; empty or missing clears the error.
   * @returns {void}
   */
  wrapper.setError = (msg) => {
    const hasError = Boolean(msg);
    errorEl.textContent = hasError ? msg : '';
    errorEl.classList.toggle('hidden', !hasError);
    if (hasError) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    updateDescribedBy(hasError);
  };

  /**
   * Read the current value, with spaces trimmed from both ends
   * (passwords are returned exactly as typed).
   *
   * @returns {string}
   */
  wrapper.getValue = () => (type === 'password' ? input.value : String(input.value).trim());

  /**
   * Change the field's value.
   *
   * @param {string} newValue
   * @returns {void}
   */
  wrapper.setValue = (newValue) => {
    input.value = newValue ?? '';
  };

  wrapper.input = input;
  wrapper.name = name;
  return wrapper;
}
