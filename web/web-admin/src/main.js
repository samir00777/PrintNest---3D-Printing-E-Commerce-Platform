// Entry point of the PrintNest web admin: loads styles and builds the layout.
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/tailwind.css';
import '@shared/styles/base.scss';
import './styles/app.scss';

import { EmptyState } from '@shared/components/EmptyState.js';
import { qs } from '@shared/utils/dom.js';
import { createLayout } from './common/layout.js';

// TODO(week-1): real logout comes with the admin guard (task W1-A4).
const layout = createLayout(qs('#app'), { onLogout: () => {} });

// TODO(week-1): replace with the router and module pages (task W1-A3).
layout.topbar.setTitle('Dashboard');
layout.topbar.setUser('Admin');
layout.sidebar.setActive('#/dashboard');
layout.main.append(EmptyState({ icon: 'speedometer2', title: 'This section is being built', message: 'Check back soon.' }));
