// Shows plain text from Django as a readable page: "## " lines are headings,
// "- " lines are list items, blank lines split paragraphs. Text nodes only, never HTML.
import { createEl } from '../utils/dom.js';

/**
 * Turn plain text into headings, paragraphs and lists.
 *
 * @param {string} text - e.g. a policy page body.
 * @returns {HTMLDivElement}
 */
export function PlainText(text = '') {
  const parts = [];
  let paragraph = [];
  let list = null;

  const endParagraph = () => {
    if (paragraph.length) parts.push(createEl('p', { class: 'mt-3 leading-relaxed text-ink-900 first:mt-0', text: paragraph.join(' ') }));
    paragraph = [];
  };
  const endList = () => {
    if (list) parts.push(list);
    list = null;
  };

  text.split(/\r?\n/).forEach((raw) => {
    const line = raw.trim();
    if (line.startsWith('## ')) {
      endParagraph();
      endList();
      parts.push(createEl('h2', { class: 'mt-8 text-xl first:mt-0', text: line.slice(3) }));
    } else if (line.startsWith('- ')) {
      endParagraph();
      list = list || createEl('ul', { class: 'mt-3 list-disc space-y-1 pl-6 leading-relaxed text-ink-900 first:mt-0' });
      list.append(createEl('li', { text: line.slice(2) }));
    } else if (line === '') {
      endParagraph();
      endList();
    } else {
      endList();
      paragraph.push(line);
    }
  });
  endParagraph();
  endList();
  return createEl('div', {}, parts);
}
