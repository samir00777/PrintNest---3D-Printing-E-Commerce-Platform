// Entry point of the PrintNest public website: loads styles and draws the app.
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/tailwind.css';
import '@shared/styles/base.scss';
import './styles/app.scss';

import { createEl, qs } from '@shared/utils/dom.js';

// TODO(week-1): replace with the layout and router (task W1-P2).
qs('#app').append(
  createEl('main', { class: 'container py-16' }, [
    createEl('h1', { class: 'text-3xl', text: 'PrintNest' }),
    createEl('p', { class: 'mt-2 text-ink-600', text: 'The public website is being built.' }),
  ]),
);
