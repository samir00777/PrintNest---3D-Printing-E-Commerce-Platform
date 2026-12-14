// Navigation links for the user panel header.

/** Links shown in the header once the customer is logged in. */
export const NAV_LINKS = [
  { label: 'My orders', href: '#/orders', icon: 'bag-check' },
  { label: 'Reviews', href: '#/reviews', icon: 'star' },
  { label: 'Account', href: '#/account', icon: 'person-gear' },
];

// The public shop runs as a separate app; the URL comes from .env.
/** Home page of the public website. */
export const SHOP_URL = `${(import.meta.env.VITE_PUBLIC_SITE_URL || 'http://localhost:5173').replace(/\/+$/, '')}/#/`;
