// Formatting for showing values from the API (Django sends prices as
// strings like "899.00" and dates as ISO text).

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * Show a price from the API in Indian rupees, e.g. "899.00" -> "₹899.00".
 *
 * @param {string|number|null} value
 * @returns {string} The price, or "—" when there is none.
 */
export function formatPrice(value) {
  if (value === null || value === undefined || value === '') return '—';
  return rupees.format(Number(value));
}

/**
 * Show an ISO date from the API, e.g. "2026-12-15T10:00:00+05:30" -> "15 Dec 2026".
 *
 * @param {string} value
 * @returns {string}
 */
export function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date);
}
