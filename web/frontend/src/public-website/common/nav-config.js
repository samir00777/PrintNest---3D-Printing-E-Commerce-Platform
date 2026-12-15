// Navigation links for the shop header and footer.

/** Links shown in the header (desktop bar and mobile menu). */
export const NAV_LINKS = [
  { label: 'Home', href: '#/', icon: 'house' },
  { label: 'Shop', href: '#/shop', icon: 'shop' },
  { label: 'Request a product', href: '#/request', icon: 'lightbulb' },
  { label: 'Track order', href: '#/track-order', icon: 'truck' },
  { label: 'FAQ', href: '#/faq', icon: 'question-circle' },
  // Phones have no room for the heart icon in the header, so it is in the menu.
  { label: 'Wishlist', href: '#/wishlist', icon: 'heart', className: 'sm:hidden' },
];

/** Links shown in the footer. */
export const FOOTER_LINKS = [
  { label: 'Shop', href: '#/shop' },
  { label: 'Request a product', href: '#/request' },
  { label: 'Wishlist', href: '#/wishlist' },
  { label: 'Track order', href: '#/track-order' },
  { label: 'FAQ', href: '#/faq' },
  { label: 'Staff admin', href: '#/admin' },
];

/** The customer's saved products. */
export const WISHLIST_URL = '#/wishlist';

/** Customer login page. */
export const LOGIN_URL = '#/login';

/** First page of the customer's account area. */
export const ACCOUNT_URL = '#/orders';
