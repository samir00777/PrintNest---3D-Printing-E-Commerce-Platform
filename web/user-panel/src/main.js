// Entry point of the PrintNest user panel: loads styles, builds the layout
// and starts the hash router.
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/tailwind.css';
import '@shared/styles/base.scss';
import './styles/app.scss';

import { qs } from '@shared/utils/dom.js';
import { createRouter } from '@shared/utils/router.js';
import { render as renderLogin } from './authentication/index.js';
import { render as renderRegister } from './authentication/register.js';
import { createLayout } from './common/layout.js';
import { renderNotFound } from './common/not-found.js';
import { render as renderAccount } from './customer-account/index.js';
import { render as renderOrders } from './order-management/index.js';
import { render as renderReviews } from './reviews/index.js';

const layout = createLayout(qs('#app'));

const router = createRouter({
  container: layout.main,
  appName: 'PrintNest',
  routes: {
    // "#/" has no page of its own: send people to their orders.
    '/': { title: 'My orders', guard: () => '/orders', render: () => {} },
    // Public pages
    '/login': { title: 'Log in', render: renderLogin },
    '/register': { title: 'Create an account', render: renderRegister },
    // Protected pages (the login guard is added in task W1-U3)
    '/orders': { title: 'My orders', render: renderOrders, meta: { protected: true } },
    '/reviews': { title: 'My reviews', render: renderReviews, meta: { protected: true } },
    '/account': { title: 'My account', render: renderAccount, meta: { protected: true } },
  },
  notFound: renderNotFound,
  afterEach: ({ path }) => layout.header.setActive(`#${path}`),
});

router.start();
