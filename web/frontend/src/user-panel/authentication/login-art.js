// Picture panel beside the login and sign-up forms (wide screens only): a
// muted looping video from web/frontend/public/videos/login.mp4 if that file
// exists, otherwise moving "print layer" lines on the brand colours.
import { createEl } from '@shared/utils/dom.js';

/**
 * Build the panel. Without the video file, or for people who ask for less
 * motion, it stays a still picture with the text.
 *
 * @returns {HTMLElement}
 */
export function LoginArt() {
  const panel = createEl('aside', { class: 'pn-login-art hidden min-h-[32rem] rounded-card p-10 text-white shadow-soft lg:flex lg:flex-col lg:justify-end', 'aria-label': 'About PrintNest' });
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const video = createEl('video', { class: 'pn-login-art__video', muted: true, loop: true, autoplay: true, playsinline: true, preload: 'metadata', 'aria-hidden': 'true' });
    video.muted = true;
    const source = createEl('source', { src: '/videos/login.mp4', type: 'video/mp4' });
    source.addEventListener('error', () => video.remove());
    video.append(source);
    panel.append(video);
  }
  panel.append(
    // A dark fade at the bottom keeps the white text readable on any video.
    createEl('div', { class: 'absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink-900/70 to-transparent', 'aria-hidden': 'true' }),
    createEl('div', { class: 'relative' }, [
      createEl('i', { class: 'bi bi-box-seam text-4xl', 'aria-hidden': 'true' }),
      createEl('p', { class: 'mt-4 font-heading text-3xl font-bold', text: 'Printed for you, layer by layer.' }),
      createEl('p', { class: 'mt-2 max-w-sm text-white/85', text: 'Follow every order from the printer to your door, save favourites and ask for custom prints.' }),
    ]),
  );
  return panel;
}
