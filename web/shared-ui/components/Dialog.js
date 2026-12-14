// Accessible modal dialog built on the native <dialog> element.
// Esc or a backdrop click closes it, focus returns to the opener, and the page behind can't scroll.
import { createEl } from '../utils/dom.js';
import { Button } from './Button.js';

// How many dialogs are open (a confirm pop-up can open on top of another dialog).
let openDialogs = 0;

function lockPageScroll() {
  openDialogs += 1;
  document.documentElement.style.overflow = 'hidden';
}

function unlockPageScroll() {
  openDialogs = Math.max(0, openDialogs - 1);
  if (openDialogs === 0) document.documentElement.style.overflow = '';
}

let idCounter = 0;

/**
 * @typedef {Object} DialogAction
 * @property {string} label - Button text.
 * @property {'primary'|'secondary'|'ghost'|'danger'} [variant='secondary']
 * @property {string} [value=''] - Becomes the dialog's returnValue when this button closes it.
 * @property {boolean} [autofocus=false] - Focus this button when the dialog opens.
 * @property {(dialog: HTMLDialogElement) => (boolean|void)} [onClick] -
 *   Return `false` to keep the dialog open.
 */

/**
 * Create a modal dialog. Call `.openModal()` to show it.
 *
 * @param {Object} options
 * @param {string} options.title - Heading, also the dialog's accessible name.
 * @param {string|Node} [options.body] - Content; strings are shown as text.
 * @param {Array<DialogAction>} [options.actions] - Footer buttons (default: one "Close" button).
 * @param {(returnValue: string) => void} [options.onClose] - Called after the dialog closes.
 *   returnValue is the clicked action's `value`, or "" for Esc / backdrop / close icon.
 * @returns {HTMLDialogElement} The dialog, with an extra `openModal()` method
 *   (close it with the native `close(value)`).
 */
export function Dialog({ title, body, actions, onClose } = {}) {
  idCounter += 1;
  const titleId = `dialog-title-${idCounter}`;
  const bodyId = `dialog-body-${idCounter}`;

  const actionList = actions || [{ label: 'Close', variant: 'primary' }];

  const dialog = createEl('dialog', {
    class: 'pn-dialog',
    'aria-labelledby': titleId,
    // Only announce the body automatically when it is plain text.
    'aria-describedby': typeof body === 'string' ? bodyId : null,
  });

  const closeIcon = Button({ icon: 'x-lg', variant: 'ghost', size: 'sm', ariaLabel: 'Close dialog' });
  closeIcon.addEventListener('click', () => dialog.close(''));

  const actionButtons = actionList.map((action) => {
    const button = Button({ label: action.label, variant: action.variant || 'secondary' });
    if (action.autofocus) button.setAttribute('autofocus', '');
    button.addEventListener('click', () => {
      const keepOpen = action.onClick ? action.onClick(dialog) === false : false;
      if (!keepOpen) dialog.close(action.value ?? '');
    });
    return button;
  });

  // The inner box fills the whole dialog, so a click whose target is the
  // <dialog> itself can only be a click on the backdrop around it.
  dialog.append(
    createEl('div', { class: 'pn-dialog__box' }, [
      createEl('div', { class: 'flex items-start justify-between gap-4' }, [
        createEl('h2', { id: titleId, class: 'pt-2 text-xl', text: title }),
        closeIcon,
      ]),
      createEl('div', { id: bodyId, class: 'mt-2 text-ink-600' }, body ?? ''),
      createEl('div', { class: 'mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end' }, actionButtons),
    ]),
  );

  // Close on backdrop click, but only if the press also started on the
  // backdrop (dragging a text selection out of the box must not close it).
  let pressStartedOnBackdrop = false;
  dialog.addEventListener('pointerdown', (event) => {
    pressStartedOnBackdrop = event.target === dialog;
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && pressStartedOnBackdrop) dialog.close('');
    pressStartedOnBackdrop = false;
  });

  let opener = null;

  /**
   * Show the dialog as a modal. Esc is handled by the browser.
   *
   * @returns {HTMLDialogElement} The dialog.
   */
  dialog.openModal = () => {
    if (dialog.open) return dialog; // native boolean: already showing
    opener = document.activeElement; // the button that opened us
    dialog.returnValue = '';
    if (!dialog.isConnected) document.body.append(dialog);
    lockPageScroll();
    dialog.showModal();
    return dialog;
  };

  // Native "close" fires for every way of closing: button, Esc and backdrop.
  dialog.addEventListener('close', () => {
    unlockPageScroll();
    dialog.remove();
    if (opener && typeof opener.focus === 'function' && opener.isConnected) opener.focus();
    opener = null;
    if (onClose) onClose(dialog.returnValue);
  });

  return dialog;
}
