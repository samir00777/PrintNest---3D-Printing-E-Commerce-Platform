// Drop-down lists (materials, statuses) from Django's GET /api/choices/.
// Fetched once per page load and shared by every page that needs them.
import { api } from './api.js';

let cached = null;

/**
 * Get the lists, e.g. `(await getChoices()).materials` ->
 * [{ value: "PLA", label: "PLA" }, ...].
 *
 * @returns {Promise<{materials: Array, order_statuses: Array, request_statuses: Array}>}
 */
export function getChoices() {
  if (!cached) {
    cached = api.get('/choices/', { auth: false }).catch((error) => {
      cached = null; // try again next time instead of keeping the error
      throw error;
    });
  }
  return cached;
}
