// "Are you sure?" pop-up that returns a Promise<boolean>, e.g. before deleting something.
import { Dialog } from './Dialog.js';

/**
 * Ask the user to confirm an action.
 *
 * Resolves `true` only when the confirm button is clicked. Cancel, Esc,
 * a backdrop click or the close icon all resolve `false`.
 *
 * @example
 * if (await confirmDialog({ message: 'Delete "Benchy"?', confirmText: 'Delete', danger: true })) { ... }
 *
 * @param {Object} [options]
 * @param {string} [options.title='Are you sure?']
 * @param {string} [options.message] - What will happen, in plain words.
 * @param {string} [options.confirmText='Confirm']
 * @param {string} [options.cancelText='Cancel']
 * @param {boolean} [options.danger=false] - Red confirm button for destructive actions.
 * @returns {Promise<boolean>} true if confirmed, otherwise false.
 */
export function confirmDialog({
  title = 'Are you sure?',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  danger = false,
} = {}) {
  return new Promise((resolve) => {
    const dialog = Dialog({
      title,
      body: message,
      actions: [
        // Cancel gets the first focus, so pressing Enter by accident is safe.
        { label: cancelText, variant: 'secondary', value: 'cancel', autofocus: true },
        { label: confirmText, variant: danger ? 'danger' : 'primary', value: 'confirm' },
      ],
      onClose: (returnValue) => resolve(returnValue === 'confirm'),
    });
    dialog.openModal();
  });
}
