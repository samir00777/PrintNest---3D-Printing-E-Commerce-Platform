// A Form inside a Dialog, for "Add" / "Edit" pop-ups in the admin pages.
import { createEl } from '../utils/dom.js';
import { Dialog } from './Dialog.js';
import { Form } from './Form.js';

/**
 * Open a pop-up with a form. It closes itself when onSubmit succeeds; when
 * onSubmit throws (e.g. a Django 400) the errors show inside the pop-up.
 *
 * @param {Object} options
 * @param {string} options.title - Pop-up heading.
 * @param {Array<import('./Form.js').FormField>} options.fields
 * @param {(values: Object) => Promise<*>} options.onSubmit - Save to the API.
 * @param {string} [options.submitText='Save']
 * @param {string|Node} [options.intro] - Optional text above the form.
 * @returns {Promise<boolean>} true if saved, false if the pop-up was closed.
 */
export function openFormDialog({ title, fields, onSubmit, submitText = 'Save', intro }) {
  return new Promise((resolve) => {
    let saved = false;
    let dialog = null;
    const form = Form({
      fields,
      submitText,
      onSubmit: async (values) => {
        await onSubmit(values);
        saved = true;
        dialog.close('saved');
      },
    });
    dialog = Dialog({
      title,
      body: createEl('div', {}, [intro && createEl('p', { class: 'mb-4' }, intro), form]),
      // The form has its own Save button; Esc or the X closes without saving.
      actions: [],
      onClose: () => resolve(saved),
    });
    dialog.openModal();
  });
}
