import { createGuide, guideOptions, downloadGuideHTML, prepareGuideFonts } from './guide.js';
import { showModal } from '../../shared/modal.js';
import { guidePreviewPages } from './guide-preview-pages.js';

export async function openGuidePreview(state, app, { onClose = null } = {}) {
  const opener = document.activeElement;
  state = structuredClone(state);
  await prepareGuideFonts();
  const dialog = document.createElement('dialog');
  dialog.className = 'guide-preview';
  dialog.setAttribute('aria-label', 'Course Guide preview');
  dialog.innerHTML =
    '<header class="guide-preview-toolbar"><strong>Course Guide preview</strong><button type="button" data-guide-download>Download guide</button><button type="button" data-guide-close aria-label="Close assignment guide preview">Close</button></header><div class="guide-preview-section-picker"><label for="guide-section">Guide section</label><select id="guide-section" aria-controls="guide-preview-content"></select></div><nav class="guide-preview-index" aria-label="Guide contents"></nav><iframe id="guide-preview-content" title="Your assignment guide" sandbox="allow-downloads allow-popups allow-popups-to-escape-sandbox"></iframe><footer class="guide-preview-actions"><button type="button" data-guide-back>Previous</button><span data-guide-page aria-live="polite"></span><button type="button" data-guide-next>Next section</button></footer>';
  // Use one immutable snapshot for every preview section and the complete download.
  const html = createGuide({ ...state.design }, guideOptions(state));
  dialog
    .querySelector('[data-guide-download]')
    .addEventListener('click', () => downloadGuideHTML(html));
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const sections = [...parsed.querySelectorAll('.guide-section')];
  const picker = dialog.querySelector('select');
  const frame = dialog.querySelector('iframe');
  let pages = guidePreviewPages(sections);
  let page = 0;
  sections.forEach((section, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.textContent =
      section.querySelector('h2')?.textContent?.replace(/ · (Draft|Approved version)$/, '') ||
      'Section ' + (index + 1);
    picker.append(option);
    const link = document.createElement('button');
    link.type = 'button';
    link.textContent = option.textContent;
    link.dataset.guideSection = String(index);
    link.addEventListener('click', () => {
      page = pages.findIndex((item) => item.sectionIndex === index);
      render();
    });
    dialog.querySelector('.guide-preview-index').append(link);
  });
  frame.addEventListener('load', () => {
    frame.dataset.ready = 'true';
  });
  function render() {
    delete frame.dataset.ready;
    const current = pages[page];
    picker.value = String(current.sectionIndex);
    dialog.querySelectorAll('[data-guide-section]').forEach((button) => {
      if (Number(button.dataset.guideSection) === current.sectionIndex)
        button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    frame.srcdoc =
      '<!doctype html><html lang="en"><head><base href="about:srcdoc"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      parsed.head.querySelector('style').outerHTML +
      '</head><body class="workspace-guide" data-app-view="guide-export" data-guide-preview><main>' +
      current.html +
      '</main></body></html>';
    dialog.querySelector('[data-guide-back]').disabled = page === 0;
    dialog.querySelector('[data-guide-next]').textContent =
      page === pages.length - 1 ? 'Close' : 'Next';
    dialog.querySelector('[data-guide-page]').textContent =
      'Section ' +
      (current.sectionIndex + 1) +
      ' of ' +
      sections.length +
      (current.parts > 1 ? ' · Page ' + (current.part + 1) + ' of ' + current.parts : '');
  }
  picker.addEventListener('change', () => {
    page = pages.findIndex((item) => item.sectionIndex === Number(picker.value));
    render();
  });
  dialog.querySelector('[data-guide-back]').addEventListener('click', () => {
    if (page > 0) {
      page--;
      render();
    }
  });
  dialog.querySelector('[data-guide-next]').addEventListener('click', () => {
    if (page < pages.length - 1) {
      page++;
      render();
    } else dialog.close();
  });
  dialog.querySelector('[data-guide-close]').addEventListener('click', () => dialog.close());
  if (onClose) dialog.addEventListener('close', onClose, { once: true });
  showModal(dialog, { opener, fallback: () => app.querySelector('[data-action="preview-guide"]') });
  function fitPages() {
    const sectionIndex = pages[page]?.sectionIndex || 0;
    const characters = Math.max(
      100,
      Math.min(
        innerWidth < 700 ? 240 : 650,
        Math.floor((frame.clientHeight - 180) / 27) * Math.floor((frame.clientWidth - 40) / 10),
      ),
    );
    pages = guidePreviewPages(sections, characters);
    page = Math.max(
      0,
      pages.findIndex((item) => item.sectionIndex === sectionIndex),
    );
    render();
  }
  fitPages();
  window.addEventListener('resize', fitPages);
  dialog.addEventListener('close', () => window.removeEventListener('resize', fitPages), {
    once: true,
  });
  dialog.querySelector('[data-guide-close]').focus();
}
