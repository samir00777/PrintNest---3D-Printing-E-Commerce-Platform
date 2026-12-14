// Entry point of the PrintNest user panel: loads styles, builds the layout,
// connects the API helper and starts the hash router with the login guard.
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/tailwind.css';
import '@shared/styles/base.scss';
import './styles/app.scss';

import { Button } from '@shared/components/Button.js';
import { configureApi } from '@shared/utils/api.js';
import { qs } from '@shared/utils/dom.js';
import { clearTokens, getAccessToken, isLoggedIn } from '@shared/utils/jwt.js';
import { createRouter } from '@shared/utils/router.js';
import { render as renderLogin } from './authentication/index.js';
import { render as renderRegister } from './authentication/register.js';
import { authGuard, loginPathFor } from './common/auth-guard.js';
import { createLayout } from './common/layout.js';
import { renderNotFound } from './common/not-found.js';
import { render as renderAccount } from './customer-account/index.js';
import { render as renderOrders } from './order-management/index.js';
import { render as renderReviews } from './reviews/index.js';

const logoutButton = Button({ label: 'Logout', icon: 'box-arrow-right', variant: 'ghost', size: 'sm' });
const layout = createLayout(qs('#app'), { actions: [logoutButton] });

const router = createRouter({
  container: layout.main,
  appName: 'PrintNest',
  routes: {
    // "#/" has no page of its own: send people to their orders.
    '/': { title: 'My orders', guard: () => '/orders', render: () => {} },
    // Public pages
    '/login': { title: 'Log in', render: renderLogin },
    '/register': { title: 'Create an account', render: renderRegister },
    // Protected pages: authGuard sends logged-out users to #/login?next=...
    '/orders': { title: 'My orders', render: renderOrders, meta: { protected: true } },
    '/reviews': { title: 'My reviews', render: renderReviews, meta: { protected: true } },
    '/account': { title: 'My account', render: renderAccount, meta: { protected: true } },
  },
  beforeEach: authGuard,
  notFound: renderNotFound,
  afterEach: ({ path }) => {
    layout.header.setActive(`#${path}`);
    // Show Logout only to logged-in users (also hides it once a token expires).
    logoutButton.hidden = !isLoggedIn();
  },
});

logoutButton.addEventListener('click', () => {
  clearTokens();
  router.navigate('/login');
});

// Every API call sends the token; a 401 means it is no longer valid.
configureApi({
  getToken: getAccessToken,
  onUnauthorized: () => {
    clearTokens();
    router.navigate(loginPathFor(window.location.hash || '#/orders'));
  },
});

router.start();
