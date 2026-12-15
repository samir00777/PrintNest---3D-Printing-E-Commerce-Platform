// The shopping cart, kept in this browser (localStorage). It only stores
// product ids and quantities: names, prices and totals always come from
// Django (POST /api/orders/preview/), so they can't be changed here.

const CART_KEY = 'printnest.cart';
const MAX_QUANTITY = 100; // the same limit Django checks
const listeners = new Set();

/** Read the cart, dropping anything that doesn't look right. */
function read() {
  try {
    const items = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(items)
      ? items.filter((item) => Number.isInteger(item?.product) && Number.isInteger(item?.quantity) && item.quantity > 0)
      : [];
  } catch {
    return [];
  }
}

function write(items) {
  if (items.length) localStorage.setItem(CART_KEY, JSON.stringify(items));
  else localStorage.removeItem(CART_KEY);
  listeners.forEach((listener) => listener(items));
}

/**
 * @returns {Array<{product: number, quantity: number}>} The cart lines.
 */
export function getCart() {
  return read();
}

/**
 * @returns {number} How many items are in the cart (all quantities added up).
 */
export function cartCount() {
  return read().reduce((sum, item) => sum + item.quantity, 0);
}

/**
 * Set how many of a product are in the cart (0 removes it).
 *
 * @param {number} productId
 * @param {number} quantity
 * @returns {void}
 */
export function setQuantity(productId, quantity) {
  const amount = Math.min(MAX_QUANTITY, Math.max(0, Math.floor(quantity)));
  const items = read();
  const index = items.findIndex((item) => item.product === productId);
  // Change the line where it is, so the cart rows keep their order.
  if (index === -1 && amount > 0) items.push({ product: productId, quantity: amount });
  else if (index !== -1 && amount > 0) items[index] = { product: productId, quantity: amount };
  else if (index !== -1) items.splice(index, 1);
  write(items);
}

/**
 * Add one (or more) of a product.
 *
 * @param {number} productId
 * @param {number} [quantity=1]
 * @returns {void}
 */
export function addToCart(productId, quantity = 1) {
  const current = read().find((item) => item.product === productId)?.quantity || 0;
  setQuantity(productId, current + quantity);
}

/**
 * Empty the cart (after a successful order).
 *
 * @returns {void}
 */
export function clearCart() {
  write([]);
}

/**
 * Call `listener` whenever the cart changes (e.g. to update the header count).
 *
 * @param {(items: Array) => void} listener
 * @returns {() => void} Call it to stop listening.
 */
export function onCartChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
