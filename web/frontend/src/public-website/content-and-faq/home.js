// Home page of the public website: hero, API status badge and a
// "Start a custom print" button that opens a "Coming soon" dialog.
import { ApiStatusBadge } from '@shared/components/ApiStatusBadge.js';
import { Button } from '@shared/components/Button.js';
import { Dialog } from '@shared/components/Dialog.js';
import { createEl } from '@shared/utils/dom.js';

/** Simple SVG cube drawing used instead of a photo (no images from the internet). */
function heroIllustration() {
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'h-40 w-40 sm:h-52 sm:w-52');
  // Three faces of an isometric cube, plus "layer lines" like a 3D print.
  const shapes = [
    ['path', { d: 'M100 20 170 60 100 100 30 60z', class: 'fill-brand-50 stroke-brand-500' }],
    ['path', { d: 'M30 60 100 100v80L30 140z', class: 'fill-white stroke-brand-500' }],
    ['path', { d: 'M170 60 100 100v80l70-40z', class: 'fill-brand-500/15 stroke-brand-500' }],
    ...[115, 130, 145, 160].map((y) => ['path', { d: `M30 ${y - 40}l70 40 70-40`, class: 'fill-none stroke-brand-500/40' }]),
  ];
  for (const [tag, attrs] of shapes) {
    const el = document.createElementNS(svgNs, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.setAttribute('stroke-width', '2');
    el.setAttribute('stroke-linejoin', 'round');
    svg.append(el);
  }
  return svg;
}

/** Small "spec" chip in the mono font, e.g. "0.2 mm layers". */
const specChip = (text) =>
  createEl('span', { class: 'rounded-btn border border-line bg-white px-2 py-1 font-mono text-xs text-ink-600', text });

/**
 * Draw the home page.
 *
 * @param {HTMLElement} container - The <main> element to draw into.
 * @param {import('@shared/utils/router.js').RouteContext} ctx - Router context.
 * @returns {void}
 */
export function render(container, ctx) {
  // Keeps checking the API; stop that when the user leaves this page.
  const apiStatus = ApiStatusBadge();
  ctx.onLeave(apiStatus.stop);

  const customPrintButton = Button({
    label: 'Start a custom print',
    icon: 'box-seam',
    size: 'lg',
    onClick: () =>
      Dialog({
        title: 'Coming soon',
        body: 'Custom print requests are on the way. Soon you will be able to upload a 3D model, pick a material and get a quote.',
        actions: [{ label: 'OK', variant: 'primary', autofocus: true }],
      }).openModal(),
  });

  const shopLink = createEl(
    'a',
    {
      href: '#/shop',
      class:
        'inline-flex min-h-12 items-center justify-center gap-2 rounded-btn border border-line bg-white px-6 font-medium text-ink-900 hover:bg-surface',
    },
    [createEl('i', { class: 'bi bi-shop', 'aria-hidden': 'true' }), 'Browse the shop'],
  );

  const hero = createEl(
    'section',
    {
      'aria-labelledby': 'hero-title',
      class: 'grid items-center gap-8 rounded-card bg-white p-6 shadow-soft sm:p-10 md:grid-cols-[1fr_auto]',
    },
    [
      createEl('div', {}, [
        apiStatus,
        createEl('h1', {
          id: 'hero-title',
          class: 'mt-6 text-4xl leading-tight sm:text-5xl',
          text: '3D prints, made for you',
        }),
        createEl('p', {
          class: 'mt-4 max-w-xl text-lg text-ink-600',
          text: 'Shop ready-made prints or send us your own design. We print it, check it and ship it to your door.',
        }),
        createEl('div', { class: 'mt-6 flex flex-wrap gap-2' }, [specChip('0.2 mm layers'), specChip('PLA · PETG · TPU'), specChip('±0.1 mm')]),
        createEl('div', { class: 'mt-8 flex flex-col gap-3 sm:flex-row' }, [customPrintButton, shopLink]),
      ]),
      createEl('div', { class: 'flex justify-center rounded-card bg-brand-50 p-6' }, heroIllustration()),
    ],
  );

  // TODO(week-2): add featured products and "How it works" sections.
  container.append(hero);
}
