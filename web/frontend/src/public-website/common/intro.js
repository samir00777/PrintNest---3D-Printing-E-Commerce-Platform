// First-visit intro: the first time someone opens the shop, the PrintNest
// logo is "printed" layer by layer (or web/frontend/public/videos/intro.mp4
// plays, if that file exists). It shows once per browser and can be skipped.
import { Button } from '@shared/components/Button.js';
import { createEl } from '@shared/utils/dom.js';

const SEEN_KEY = 'printnest.intro-seen';
const INTRO_MS = 2600; // logo animation
const VIDEO_MAX_MS = 10000; // a video is cut off after this

/** True when this browser already saw the intro (or storage is blocked). */
function alreadySeen() {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

/**
 * Show the intro once, on top of the page. People who ask their system for
 * less motion never get it.
 *
 * @returns {void}
 */
export function showIntroOnce() {
  if (alreadySeen()) return;
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    return;
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let timer = 0;
  const skip = Button({ label: 'Skip intro', variant: 'secondary', size: 'sm', className: 'pn-intro__skip' });
  const logo = createEl('div', { class: 'pn-intro__content' }, [
    createEl('div', { class: 'pn-intro__logo mx-auto w-fit' }, [createEl('i', { class: 'bi bi-box-seam', 'aria-hidden': 'true' })]),
    createEl('div', { class: 'pn-intro__name' }, [
      createEl('p', { class: 'font-heading text-4xl font-bold text-ink-900', text: 'PrintNest' }),
      createEl('p', { class: 'mt-1 text-ink-600', text: 'Printed for you, layer by layer.' }),
    ]),
    createEl('div', { class: 'pn-intro__bar', 'aria-hidden': 'true' }),
  ]);
  // The video is optional: when the file is missing, the logo animation stays.
  const video = createEl('video', { class: 'pn-intro__video', muted: true, playsinline: true, autoplay: true, preload: 'auto', 'aria-hidden': 'true', hidden: true });
  video.muted = true;
  const source = createEl('source', { src: '/videos/intro.mp4', type: 'video/mp4' });
  video.append(source);

  const overlay = createEl('div', { class: 'pn-intro', role: 'dialog', 'aria-label': 'Welcome to PrintNest' }, [video, logo, skip]);

  const close = () => {
    window.clearTimeout(timer);
    document.removeEventListener('keydown', onKey);
    overlay.classList.add('pn-intro--leaving');
    overlay.addEventListener('animationend', () => overlay.remove(), { once: true });
  };
  const onKey = (event) => {
    if (event.key === 'Escape') close();
  };

  source.addEventListener('error', () => video.remove());
  video.addEventListener('playing', () => {
    // A real video is playing: show it instead of the logo, until it ends.
    video.hidden = false;
    logo.hidden = true;
    window.clearTimeout(timer);
    timer = window.setTimeout(close, VIDEO_MAX_MS);
  });
  video.addEventListener('ended', close);
  skip.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  timer = window.setTimeout(close, INTRO_MS);

  document.body.append(overlay);
  skip.focus();
}
