// Button component: 4 variants, 3 sizes, optional Bootstrap icon and a
// loading state with a spinner. Every size is at least 44px tall (tap target).
import { createEl } from '../utils/dom.js';

// Class names are written out in full so Tailwind can find them in this file.
const BASE =
  'inline-flex items-center justify-center gap-2 rounded-btn font-medium ' +
  'transition-[background-color,filter] select-none ' +
  'disabled:cursor-not-allowed disabled:opacity-60';

const VARIANTS = {
  primary: 'bg-brand-700 text-white enabled:hover:brightness-95',
  secondary: 'bg-white text-ink-900 border border-line enabled:hover:bg-surface',
  ghost: 'bg-transparent text-ink-900 enabled:hover:bg-ink-900/5',
  danger: 'bg-danger text-white enabled:hover:brightness-95',
};

const SIZES = {
  sm: 'min-h-11 px-3 text-sm',
  md: 'min-h-11 px-4 text-sm sm:text-base',
  lg: 'min-h-12 px-6 text-base',
};

/**
 * Create a button.
 *
 * @param {Object} options
 * @param {string} [options.label] - Visible text. Can be empty for an icon-only button.
 * @param {'primary'|'secondary'|'ghost'|'danger'} [options.variant='primary']
 * @param {'sm'|'md'|'lg'} [options.size='md']
 * @param {string} [options.icon] - Bootstrap icon name without "bi-", e.g. "cart".
 * @param {string} [options.ariaLabel] - Accessible name; required for icon-only buttons.
 * @param {'button'|'submit'|'reset'} [options.type='button']
 * @param {Function} [options.onClick] - Click handler.
 * @param {string} [options.className] - Extra classes, e.g. "w-full".
 * @param {boolean} [options.disabled=false]
 * @returns {HTMLButtonElement} The button, with an extra `setLoading(isLoading)` method.
 */
export function Button({
  label = '',
  variant = 'primary',
  size = 'md',
  icon,
  ariaLabel,
  type = 'button',
  onClick,
  className = '',
  disabled = false,
} = {}) {
  const iconEl = icon ? createEl('i', { class: `bi bi-${icon}`, 'aria-hidden': 'true' }) : null;
  const spinner = createEl('span', {
    class:
      'hidden size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent',
    'aria-hidden': 'true',
  });
  const labelEl = label ? createEl('span', { text: label }) : null;

  const button = createEl(
    'button',
    {
      type,
      class: [BASE, VARIANTS[variant] || VARIANTS.primary, SIZES[size] || SIZES.md, className].join(' '),
      'aria-label': ariaLabel,
      disabled,
      on: onClick ? { click: onClick } : {},
    },
    [spinner, iconEl, labelEl],
  );

  // Remember if the button was disabled before loading, so we restore it correctly.
  let disabledBeforeLoading = button.disabled;

  /**
   * Show or hide the loading spinner. While loading, the button is disabled
   * and has aria-busy="true" so screen readers know something is happening.
   *
   * @param {boolean} isLoading
   * @returns {void}
   */
  button.setLoading = (isLoading) => {
    if (isLoading) {
      if (button.getAttribute('aria-busy') !== 'true') disabledBeforeLoading = button.disabled;
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
    } else {
      button.disabled = disabledBeforeLoading;
      button.removeAttribute('aria-busy');
    }
    spinner.classList.toggle('hidden', !isLoading);
    iconEl?.classList.toggle('hidden', isLoading);
  };

  return button;
}
