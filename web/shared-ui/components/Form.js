// Form builder: makes Input fields from a config, checks them (required,
// email, minimum length) and handles submit with a loading button and server errors.
import { createEl } from '../utils/dom.js';
import { Button } from './Button.js';
import { Input } from './Input.js';

// Simple on purpose: the backend does the real email validation.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * @typedef {Object} FormField
 * @property {string} name - Key in the submitted values.
 * @property {string} label
 * @property {string} [type='text'] - Any Input type, e.g. "email", "password", "number",
 *   "textarea" or "select".
 * @property {boolean} [required=false]
 * @property {number} [minLength] - Minimum number of characters.
 * @property {string} [placeholder]
 * @property {string} [helperText]
 * @property {string} [autocomplete]
 * @property {string} [value] - Starting value.
 * @property {Array<{value: string, label: string}>} [options] - Choices for "select".
 * @property {number} [min] - Smallest number allowed (type "number").
 * @property {number} [max] - Largest number allowed (type "number").
 * @property {string} [step] - e.g. "0.01" for prices (type "number").
 */

/**
 * Check one value against its field rules.
 *
 * @param {FormField} field
 * @param {string} value
 * @returns {string} An error message, or "" when the value is fine.
 */
export function validateField(field, value) {
  if (field.required && value === '') return `${field.label} is required.`;
  if (value === '') return ''; // optional and empty: nothing else to check
  if (field.type === 'email' && !EMAIL_PATTERN.test(value)) return 'Enter a valid email address.';
  if (field.minLength && value.length < field.minLength) {
    return `${field.label} must be at least ${field.minLength} characters.`;
  }
  if (field.type === 'number') {
    // Quick hints only; Django checks the numbers again.
    const number = Number(value);
    if (Number.isNaN(number)) return `${field.label} must be a number.`;
    if (field.min !== undefined && number < field.min) return `${field.label} must be at least ${field.min}.`;
    if (field.max !== undefined && number > field.max) return `${field.label} must be at most ${field.max}.`;
  }
  return '';
}

/**
 * Create a form from a list of fields.
 *
 * @param {Object} options
 * @param {Array<FormField>} options.fields
 * @param {(values: Object) => Promise<void>|void} options.onSubmit - Called with
 *   `{ name: value }` when every field is valid. Throw an error (for example an
 *   ApiError) to show its message; `error.data` like `{ email: ["Taken"] }`
 *   is shown under the matching fields.
 * @param {string} [options.submitText='Submit']
 * @param {Array<Node>} [options.extraActions=[]] - More buttons next to submit.
 * @returns {HTMLFormElement} The form, with extra methods `getValues()` and
 *   `setFormError(msg)`.
 */
export function Form({ fields, onSubmit, submitText = 'Submit', extraActions = [] }) {
  const inputs = fields.map((field) => Input(field));

  // role="alert" makes screen readers read the message as soon as it appears.
  const formError = createEl('div', {
    role: 'alert',
    class: 'mb-4 hidden rounded-btn border border-danger bg-white px-3 py-2 text-sm font-medium text-danger',
  });

  const submitButton = Button({ label: submitText, type: 'submit', variant: 'primary', className: 'w-full sm:w-auto' });

  // novalidate: we show our own, accessible messages instead of browser bubbles.
  const form = createEl('form', { novalidate: true }, [
    formError,
    inputs,
    createEl('div', { class: 'mt-2 flex flex-col gap-2 sm:flex-row sm:items-center' }, [submitButton, ...extraActions]),
  ]);

  const setFormError = (msg) => {
    formError.textContent = msg || '';
    formError.classList.toggle('hidden', !msg);
  };

  const getValues = () => Object.fromEntries(inputs.map((input) => [input.name, input.getValue()]));

  /** Check every field; show errors and focus the first wrong one. */
  const validateAll = () => {
    let firstInvalid = null;
    fields.forEach((field, i) => {
      const error = validateField(field, inputs[i].getValue());
      inputs[i].setError(error);
      if (error && !firstInvalid) firstInvalid = inputs[i].input;
    });
    firstInvalid?.focus();
    return !firstInvalid;
  };

  // After a field has shown an error, re-check it while the user types, so the
  // message goes away as soon as it is fixed. (Not on blur: clearing the
  // message on blur moves the submit button up while it is being clicked,
  // and the click can miss it.)
  fields.forEach((field, i) => {
    inputs[i].input.addEventListener('input', () => {
      if (inputs[i].input.getAttribute('aria-invalid') === 'true') {
        inputs[i].setError(validateField(field, inputs[i].getValue()));
      }
    });
  });

  const showServerFieldErrors = (data) => {
    if (!data || typeof data !== 'object') return;
    inputs.forEach((input) => {
      const messages = data[input.name];
      if (messages) input.setError(Array.isArray(messages) ? messages.join(' ') : String(messages));
    });
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validateAll()) return;

    submitButton.setLoading(true);
    try {
      await onSubmit(getValues());
    } catch (error) {
      setFormError(error?.message || 'Something went wrong. Please try again.');
      showServerFieldErrors(error?.data);
    } finally {
      submitButton.setLoading(false);
    }
  });

  form.getValues = getValues;
  form.setFormError = setFormError;
  return form;
}
