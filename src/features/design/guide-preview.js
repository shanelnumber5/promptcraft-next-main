import { createGuide, guideOptions, downloadGuideHTML } from './guide.js';
import { showModal } from '../../shared/modal.js';

export function openGuidePreview(state, app, { onClose = null } = {}) {
  const opener = document.activeElement;
  state = structuredClone(state);
  const dialog = document.createElement('dialog');
  dialog.className = 'guide-preview';
  dialog.setAttribute('aria-label', 'Course Guide preview');
  dialog.innerHTML =
    '<header class="guide-preview-toolbar"><strong>Course Guide preview</strong><button type="button" data-guide-download>Download guide</button><button type="button" data-guide-close aria-label="Close assignment guide preview">Close</button></header><nav class="guide-preview-index" aria-label="Guide sections"></nav><div class="guide-preview-section-picker"><label for="guide-section">Section</label><select id="guide-section" aria-controls="guide-preview-content"></select></div><iframe id="guide-preview-content" title="Your assignment guide" sandbox="allow-downloads allow-popups allow-popups-to-escape-sandbox"></iframe><footer class="guide-preview-actions"><button type="button" data-guide-back>Back</button><span data-guide-page aria-live="polite"></span><button type="button" class="primary" data-guide-next>Next section</button></footer>';
  // Use one immutable snapshot for every preview section and the complete download.
  const html = createGuide({ ...state.design }, guideOptions(state));
  dialog
    .querySelector('[data-guide-download]')
    .addEventListener('click', () => downloadGuideHTML(html));
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const sections = [...parsed.querySelectorAll('.guide-section')];
  const picker = dialog.querySelector('select');
  const frame = dialog.querySelector('iframe');
  const indexNav = dialog.querySelector('.guide-preview-index');
  let page = 0;
  sections.forEach((section, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.textContent =
      section.querySelector('h2')?.textContent?.replace(/ · (Draft|Approved version)$/, '') ||
      'Section ' + (index + 1);
    picker.append(option);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = section.dataset.guideLabel || option.textContent;
    button.dataset.guideSection = String(index);
    button.setAttribute('aria-controls', 'guide-preview-content');
    indexNav.append(button);
  });
  frame.addEventListener('load', () => {
    frame.dataset.ready = 'true';
  });
  function render() {
    delete frame.dataset.ready;
    picker.value = String(page);
    indexNav.querySelectorAll('button').forEach((button, section) => {
      if (section === page) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    frame.srcdoc =
      '<!doctype html><html lang="en"><head><base href="about:srcdoc"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      parsed.head.querySelector('style').outerHTML +
      '</head><body class="workspace-guide" data-app-view="guide-export" data-guide-preview><main>' +
      sections[page].outerHTML +
      '</main></body></html>';
    dialog.querySelector('[data-guide-back]').disabled = page === 0;
    dialog.querySelector('[data-guide-next]').textContent =
      page === sections.length - 1
        ? 'Close guide'
        : 'Next: ' + sections[page + 1].dataset.guideLabel;
    dialog.querySelector('[data-guide-page]').textContent =
      'Section ' + (page + 1) + ' of ' + sections.length;
  }
  picker.addEventListener('change', () => {
    page = Number(picker.value);
    render();
  });
  indexNav.addEventListener('click', (event) => {
    const button = event.target.closest('[data-guide-section]');
    if (!button) return;
    page = Number(button.dataset.guideSection);
    render();
  });
  dialog.querySelector('[data-guide-back]').addEventListener('click', () => {
    if (page > 0) {
      page--;
      render();
    }
  });
  dialog.querySelector('[data-guide-next]').addEventListener('click', () => {
    if (page < sections.length - 1) {
      page++;
      render();
    } else dialog.close();
  });
  dialog.querySelector('[data-guide-close]').addEventListener('click', () => dialog.close());
  if (onClose) dialog.addEventListener('close', onClose, { once: true });
  render();
  showModal(dialog, { opener, fallback: () => app.querySelector('[data-action="preview-guide"]') });
  dialog.querySelector('[data-guide-close]').focus();
}
