// Entry point of the PrintNest web admin: loads styles, builds the sidebar
// layout and starts the hash router.
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/tailwind.css';
import '@shared/styles/base.scss';
import './styles/app.scss';

import { qs } from '@shared/utils/dom.js';
import { createRouter } from '@shared/utils/router.js';
import { render as renderAiAssistant } from './ai-assistant/index.js';
import { render as renderLogin } from './authentication/index.js';
import { createLayout } from './common/layout.js';
import { renderNotFound } from './common/not-found.js';
import { render as renderContent } from './content-and-faq/index.js';
import { render as renderCustomRequests } from './custom-requests/index.js';
import { render as renderDashboard } from './dashboard-and-reports/index.js';
import { render as renderOrders } from './order-management/index.js';
import { render as renderProducts } from './product-catalogue/index.js';
import { render as renderReviews } from './reviews/index.js';
import { render as renderSettings } from './store-settings/index.js';

// TODO(week-1): real logout and the admin login guard (task W1-A4).
const layout = createLayout(qs('#app'), { onLogout: () => {} });
layout.topbar.setUser('Admin');

const router = createRouter({
  container: layout.main,
  appName: 'PrintNest Admin',
  routes: {
    // "#/" has no page of its own: start on the dashboard.
    '/': { title: 'Dashboard', guard: () => '/dashboard', render: () => {} },
    '/login': { title: 'Staff login', render: renderLogin },
    '/dashboard': { title: 'Dashboard', render: renderDashboard, meta: { protected: true } },
    '/products': { title: 'Products', render: renderProducts, meta: { protected: true } },
    '/orders': { title: 'Orders', render: renderOrders, meta: { protected: true } },
    '/custom-requests': { title: 'Custom requests', render: renderCustomRequests, meta: { protected: true } },
    '/reviews': { title: 'Reviews', render: renderReviews, meta: { protected: true } },
    '/content': { title: 'Content & FAQ', render: renderContent, meta: { protected: true } },
    '/settings': { title: 'Store settings', render: renderSettings, meta: { protected: true } },
    '/ai-assistant': { title: 'AI assistant', render: renderAiAssistant, meta: { protected: true } },
  },
  notFound: renderNotFound,
  afterEach: ({ path, route }) => {
    layout.setAuthMode(path === '/login');
    layout.topbar.setTitle(route ? route.title : 'Page not found');
    layout.sidebar.setActive(`#${path}`);
  },
});

router.start();
