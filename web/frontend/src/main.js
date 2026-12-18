// Entry point of the PrintNest frontend. One app, one dev server (port 5173):
// - shop pages          #/, #/shop, #/product, #/request ... (public-website/)
// - customer pages      #/login, #/orders ...        (user-panel/)
// - staff admin pages   #/admin/login, #/admin/...   (web-admin/)
// Shop and customer pages share the site layout; admin pages use the sidebar layout.
// All data and rules come from the Django API; this app only shows them.
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/tailwind.css';
import '@shared/styles/base.scss';
import '@shared/styles/motion.scss';
import './styles/app.scss';

import { configureApi } from '@shared/utils/api.js';
import { currentUser, logout, refreshTokens } from '@shared/utils/auth.js';
import { qs } from '@shared/utils/dom.js';
import { clearTokens, getAccessToken, isLoggedIn } from '@shared/utils/jwt.js';
import { createRouter } from '@shared/utils/router.js';

// Shop (public website)
import { cartCount, onCartChange } from './public-website/cart-and-checkout/cart.js';
import { render as renderCart } from './public-website/cart-and-checkout/index.js';
import { showIntroOnce } from './public-website/common/intro.js';
import { createLayout as createSiteLayout } from './public-website/common/layout.js';
import { renderNotFound as renderSiteNotFound } from './public-website/common/not-found.js';
import { render as renderFaq } from './public-website/content-and-faq/index.js';
import { render as renderHome } from './public-website/content-and-faq/home.js';
import { render as renderPolicyPage } from './public-website/content-and-faq/page.js';
import { render as renderRequest } from './public-website/custom-requests/index.js';
import { render as renderTrackOrder } from './public-website/order-management/index.js';
import { render as renderShop } from './public-website/product-catalogue/index.js';
import { render as renderProduct } from './public-website/product-catalogue/product-page.js';

// Customer account (user panel)
import { render as renderLogin } from './user-panel/authentication/index.js';
import { renderForgot, renderReset } from './user-panel/authentication/password.js';
import { render as renderRegister } from './user-panel/authentication/register.js';
import { withAccountNav } from './user-panel/common/account-nav.js';
import { authGuard, loginPathFor } from './user-panel/common/auth-guard.js';
import { render as renderAccount } from './user-panel/customer-account/index.js';
import { render as renderMyOrders } from './user-panel/order-management/index.js';
import { render as renderInvoice } from './user-panel/order-management/invoice.js';
import { render as renderMyReviews } from './user-panel/reviews/index.js';
import { render as renderWishlist } from './user-panel/wishlist/index.js';

// Staff admin (web admin)
import { render as renderAiAssistant } from './web-admin/ai-assistant/index.js';
import { render as renderAdminLogin } from './web-admin/authentication/index.js';
import { adminGuard, loginPathFor as adminLoginPathFor } from './web-admin/common/admin-guard.js';
import { createLayout as createAdminLayout } from './web-admin/common/layout.js';
import { renderNotFound as renderAdminNotFound } from './web-admin/common/not-found.js';
import { render as renderContent } from './web-admin/content-and-faq/index.js';
import { render as renderPages } from './web-admin/content-and-faq/pages.js';
import { render as renderCoupons } from './web-admin/coupons/index.js';
import { render as renderCustomRequests } from './web-admin/custom-requests/index.js';
import { render as renderDashboard } from './web-admin/dashboard-and-reports/index.js';
import { render as renderAdminOrders } from './web-admin/order-management/index.js';
import { render as renderCategories } from './web-admin/product-catalogue/categories.js';
import { render as renderProducts } from './web-admin/product-catalogue/index.js';
import { render as renderAdminReviews } from './web-admin/reviews/index.js';
import { render as renderSettings } from './web-admin/store-settings/index.js';

const isAdminPath = (path) => path === '/admin' || path.startsWith('/admin/');

// Customer pages need a login; admin pages need a staff login.
const customer = { protected: true };
const staff = { protected: true };

const routes = {
  // Shop
  '/': { title: 'Home', render: renderHome },
  '/shop': { title: 'Shop', render: renderShop },
  '/product': { title: 'Product', render: renderProduct },
  '/request': { title: 'Request a product', render: renderRequest },
  // Old address of the request page: keep links working.
  '/custom-print': { title: 'Request a product', guard: () => '/request?kind=custom', render: () => {} },
  '/cart': { title: 'Cart', render: renderCart },
  '/track-order': { title: 'Track order', render: renderTrackOrder },
  '/faq': { title: 'FAQ', render: renderFaq },
  '/page': { title: 'Page', render: renderPolicyPage },

  // Customer account
  '/login': { title: 'Log in', render: renderLogin },
  '/register': { title: 'Create an account', render: renderRegister },
  '/forgot-password': { title: 'Forgot password', render: renderForgot },
  '/reset-password': { title: 'Choose a new password', render: renderReset },
  '/orders': { title: 'My orders', render: withAccountNav(renderMyOrders), meta: customer },
  // Customers see their own invoices; staff (also logged in) can open any.
  '/invoice': { title: 'Invoice', render: renderInvoice, meta: customer },
  '/wishlist': { title: 'My wishlist', render: withAccountNav(renderWishlist), meta: customer },
  '/reviews': { title: 'My reviews', render: withAccountNav(renderMyReviews), meta: customer },
  '/account': { title: 'My account', render: withAccountNav(renderAccount), meta: customer },

  // Staff admin ("#/admin" has no page of its own: start on the dashboard)
  '/admin': { title: 'Dashboard', guard: () => '/admin/dashboard', render: () => {} },
  '/admin/login': { title: 'Staff login', render: renderAdminLogin },
  '/admin/dashboard': { title: 'Dashboard', render: renderDashboard, meta: staff },
  '/admin/products': { title: 'Products', render: renderProducts, meta: staff },
  '/admin/categories': { title: 'Categories', render: renderCategories, meta: staff },
  '/admin/orders': { title: 'Orders', render: renderAdminOrders, meta: staff },
  '/admin/custom-requests': { title: 'Custom requests', render: renderCustomRequests, meta: staff },
  '/admin/reviews': { title: 'Reviews', render: renderAdminReviews, meta: staff },
  '/admin/coupons': { title: 'Coupons', render: renderCoupons, meta: staff },
  '/admin/content': { title: 'Content & FAQ', render: renderContent, meta: staff },
  '/admin/pages': { title: 'Pages', render: renderPages, meta: staff },
  '/admin/settings': { title: 'Store settings', render: renderSettings, meta: staff },
  '/admin/ai-assistant': { title: 'AI assistant', render: renderAiAssistant, meta: staff },
};

const app = qs('#app');
let router;

// Logout tells Django to block the refresh token, then shows the login page.
const logOutAndLeave = async () => {
  const wasAdmin = isAdminPath(router.getPath());
  await logout();
  router.navigate(wasAdmin ? '/admin/login' : '/login');
};

// Only one layout is on screen at a time; it is rebuilt when the user moves
// between the shop/account area and the admin area.
let currentArea = null;
let layout = null;

function mainFor({ path }) {
  const area = isAdminPath(path) ? 'admin' : 'site';
  if (area !== currentArea) {
    currentArea = area;
    layout = area === 'admin' ? createAdminLayout(app, { onLogout: logOutAndLeave }) : createSiteLayout(app, { onLogout: logOutAndLeave });
    if (area === 'site') layout.setCartCount(cartCount());
  }
  return layout.main;
}

// Keep the "Cart (n)" count in the header up to date.
onCartChange(() => {
  if (currentArea === 'site') layout.setCartCount(cartCount());
});

router = createRouter({
  container: mainFor,
  appName: 'PrintNest',
  routes,
  // Admin paths use the staff guard; everything else uses the customer guard.
  beforeEach: (to) => (isAdminPath(to.path) ? adminGuard(to) : authGuard(to)),
  notFound: (container, ctx) => (isAdminPath(ctx.path) ? renderAdminNotFound(container) : renderSiteNotFound(container)),
  afterEach: ({ path, route }) => {
    if (currentArea === 'admin') {
      const title = route ? route.title : 'Page not found';
      document.title = `${title} · PrintNest Admin`;
      layout.setAuthMode(path === '/admin/login');
      layout.topbar.setTitle(title);
      layout.sidebar.setActive(`#${path}`);
      layout.topbar.setUser(currentUser()?.name || 'Admin');
    } else {
      layout.header.setActive(`#${path}`);
      layout.setLoggedIn(isLoggedIn());
    }
  },
});

// Every API call sends the token. When it has expired, api.js asks Django
// for a new one (refreshTokens). If that fails too, the login is over.
configureApi({
  getToken: getAccessToken,
  refreshToken: refreshTokens,
  onUnauthorized: () => {
    clearTokens();
    const path = router.getPath();
    if (routes[path]?.meta?.protected) {
      // This page needs a login: go to the login page and come back after.
      const wanted = window.location.hash || '#/';
      router.navigate(isAdminPath(path) ? adminLoginPathFor(wanted) : loginPathFor(wanted));
    } else if (currentArea === 'site') {
      layout.setLoggedIn(false); // public page: stay, just show "Login" again
    }
  },
});

router.start();

// The welcome animation, once per browser, on the shop (never in the admin).
if (!isAdminPath(router.getPath())) showIntroOnce();
