// Navigation links for the public website header and footer.

/** Links shown in the header (desktop bar and mobile menu). */
export const NAV_LINKS = [
  { label: 'Home', href: '#/', icon: 'house' },
  { label: 'Shop', href: '#/shop', icon: 'shop' },
  { label: 'Custom print', href: '#/custom-print', icon: 'box-seam' },
  { label: 'Track order', href: '#/track-order', icon: 'truck' },
  { label: 'FAQ', href: '#/faq', icon: 'question-circle' },
];

/** Links shown in the footer. */
export const FOOTER_LINKS = [
  { label: 'Shop', href: '#/shop' },
  { label: 'Custom print', href: '#/custom-print' },
  { label: 'Track order', href: '#/track-order' },
  { label: 'FAQ', href: '#/faq' },
];

// Separate app on another port; the value comes from .env (see .env.example).
const USER_PANEL_URL = (import.meta.env.VITE_USER_PANEL_URL || 'http://localhost:5174').replace(/\/+$/, '');

/** Login page of the user panel. */
export const LOGIN_URL = `${USER_PANEL_URL}/#/login`;
