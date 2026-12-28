import { escapeHTML as e } from '../../shared/html.js';

// Destination labels come from the same registry as each stage's section menu.
export function renderSectionNext(items, destination, attribute, { disabled = false } = {}) {
  const section = items.find(([id]) => id === destination);
  if (!section) return '';
  return `<button type="button" class="primary" ${attribute}="${e(destination)}"${disabled ? ' disabled' : ''}>Next: ${e(section[1])}</button>`;
}

export function renderSectionPicker(items, current, attribute, label) {
  const index = Math.max(
    0,
    items.findIndex(([id]) => id === current),
  );
  const options = items
    .map(
      ([id, title]) =>
        `<option value="${e(id)}"${id === current ? ' selected' : ''}>${e(title)}</option>`,
    )
    .join('');
  return `<div class="workspace-section-mobile"><label for="workspace-section-picker">${e(label)} · ${index + 1} of ${items.length}</label><select id="workspace-section-picker" data-workspace-section-picker="${attribute}">${options}</select></div>`;
}

// Build places its picker in the task heading. Hidden buttons preserve the
// shared controller's navigation and focus path.
export function renderSectionFrame(items, current, attribute, content, label) {
  if (attribute === 'data-review-page') {
    const buttons = items
      .map(
        ([id, title], index) =>
          `<button type="button" ${attribute}="${e(id)}" aria-label="${index + 1}. ${e(title)}"${id === current ? ' aria-current="page"' : ''}><span>${index + 1}.</span> <span class="review-step-label">${e(title)}</span></button>`,
      )
      .join('');
    return `<div class="workspace-section-frame workspace-section-frame--review"><nav class="review-step-links" aria-label="Review steps">${buttons}</nav><div class="workspace-section-main">${content}</div></div>`;
  }
  if (attribute === 'data-design-page') {
    const buttons = items
      .map(
        ([id, title], index) =>
          `<button type="button" ${attribute}="${e(id)}"${id === current ? ' aria-current="page"' : ''}><span class="studio-section-number">${index + 1}</span>${e(title)}</button>`,
      )
      .join('');
    return `<div class="workspace-section-frame workspace-section-frame--sidebar"><nav class="workspace-section-sidebar" hidden aria-label="${e(label)}">${buttons}</nav><div class="workspace-section-main">${content}</div></div>`;
  }
  const options = items
    .map(
      ([id, title]) =>
        `<option value="${e(id)}"${id === current ? ' selected' : ''}>${e(title)}</option>`,
    )
    .join('');
  const targets = `<nav hidden aria-label="${e(label)} navigation targets">${items.map(([id]) => `<button type="button" ${attribute}="${e(id)}">${e(id)}</button>`).join('')}</nav>`;
  return `<div class="workspace-section-frame workspace-section-frame--simple"><div class="workspace-section-rail workspace-section-rail--simple"><label for="workspace-section-picker">${e(label)}</label><select id="workspace-section-picker" data-workspace-section-picker="${attribute}">${options}</select>${targets}</div><div class="workspace-section-main">${content}</div></div>`;
}
