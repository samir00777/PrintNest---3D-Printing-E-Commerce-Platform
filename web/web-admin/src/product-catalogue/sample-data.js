// SAMPLE DATA ONLY: fake products so the admin Products table can be shown
// before the catalog API exists. Not real stock, prices or SKUs.
// TODO(week-2): delete this file and load products from GET /api/catalog/.

/** Three made-up products for the demo table. */
export const SAMPLE_PRODUCTS = [
  { id: 1, sku: 'PN-DEMO-001', name: 'Benchy boat (sample)', material: 'PLA', price: 299, stock: 24 },
  { id: 2, sku: 'PN-DEMO-002', name: 'Spiral vase (sample)', material: 'PETG', price: 899, stock: 8 },
  { id: 3, sku: 'PN-DEMO-003', name: 'Cable clip set (sample)', material: 'TPU', price: 149, stock: 0 },
];
