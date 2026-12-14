// Small DOM helpers used by every PrintNest component.
// createEl() builds elements safely (text is never parsed as HTML).

/**
 * Create a DOM element with attributes, event listeners and children.
 *
 * Special attribute keys:
 * - `class`: CSS classes (string)
 * - `text`: sets textContent (safe for user data)
 * - `dataset`: object copied to data-* attributes
 * - `on`: object of event listeners, e.g. `{ click: handleClick }`
 * Any other key becomes an HTML attribute. `true` adds an empty attribute
 * (e.g. `disabled`), and `false`, `null` or `undefined` skip it.
 *
 * @param {string} tag - Tag name, e.g. "div" or "button".
 * @param {Object} [attrs={}] - Attributes, see above.
 * @param {Array|Node|string|null} [children=[]] - Child nodes or strings.
 *   Strings become text nodes, so they are never parsed as HTML.
 * @returns {HTMLElement} The new element.
 */
export function createEl(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);

  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;

    if (key === 'class') {
      el.className = value;
    } else if (key === 'text') {
      el.textContent = value;
    } else if (key === 'dataset') {
      Object.assign(el.dataset, value);
    } else if (key === 'on') {
      for (const [eventName, handler] of Object.entries(value)) {
        el.addEventListener(eventName, handler);
      }
    } else if (value === true) {
      el.setAttribute(key, '');
    } else {
      el.setAttribute(key, String(value));
    }
  }

  appendChildren(el, children);
  return el;
}

/**
 * Append children to a parent. Arrays are flattened; `null`, `undefined`
 * and `false` are skipped so callers can write `cond && child`.
 *
 * @param {Node} parent - Element to append to.
 * @param {Array|Node|string|number|null} children - What to append.
 * @returns {Node} The parent, for chaining.
 */
export function appendChildren(parent, children) {
  const list = Array.isArray(children) ? children.flat(Infinity) : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return parent;
}

const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escape a value so it can be placed inside an HTML string safely.
 * Use it whenever user or API data goes into `innerHTML`.
 *
 * @param {*} str - Any value; `null` and `undefined` become "".
 * @returns {string} The escaped text.
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/**
 * Find the first element that matches a CSS selector.
 *
 * @param {string} selector - CSS selector, e.g. "#app".
 * @param {ParentNode} [root=document] - Where to search.
 * @returns {Element|null} The element, or null if none matches.
 */
export function qs(selector, root = document) {
  return root.querySelector(selector);
}
