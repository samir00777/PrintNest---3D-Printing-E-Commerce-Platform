// Entry point of the PrintNest public website: loads styles, builds the
// layout and starts the hash router.
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/tailwind.css';
import '@shared/styles/base.scss';
import './styles/app.scss';

import { qs } from '@shared/utils/dom.js';
import { createRouter } from '@shared/utils/router.js';
import { render as renderCart } from './cart-and-checkout/index.js';
import { createLayout } from './common/layout.js';
import { renderNotFound } from './common/not-found.js';
import { render as renderFaq } from './content-and-faq/index.js';
import { render as renderHome } from './content-and-faq/home.js';
import { render as renderCustomPrint } from './custom-requests/index.js';
import { render as renderTrackOrder } from './order-management/index.js';
import { render as renderShop } from './product-catalogue/index.js';

const layout = createLayout(qs('#app'));

const router = createRouter({
  container: layout.main,
  appName: 'PrintNest — 3D Printing Store',
  routes: {
    '/': { title: 'Home', render: renderHome },
    '/shop': { title: 'Shop', render: renderShop },
    '/custom-print': { title: 'Custom print', render: renderCustomPrint },
    '/cart': { title: 'Cart', render: renderCart },
    '/track-order': { title: 'Track order', render: renderTrackOrder },
    '/faq': { title: 'FAQ', render: renderFaq },
  },
  notFound: renderNotFound,
  afterEach: ({ path }) => layout.header.setActive(`#${path}`),
});

router.start();
