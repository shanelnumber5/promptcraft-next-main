import { escapeHTML as e } from '../../shared/html.js';

// All studio tasks share a heading, a scrollable body and one bottom action bar.
// Route-specific content and controls stay with their feature renderers.
export function renderStudioPage({
  title,
  titleId = 'workspace-view-title',
  content,
  actions = '',
  back = '',
  next = '',
  step = '',
  className = '',
  headingClass = '',
  titleClass = '',
  headingExtra = '',
  bodyClass = 'workspace-view-body',
  bodyAttributes = '',
  actionClass = '',
  actionLabel = 'Activity actions',
  saveStatus = true,
  paintedPage = false,
}) {
  const heading = `<header class="design-page-heading ${e(headingClass)}"><div class="studio-task-heading"><h2 class="${e(titleClass)}" id="${e(titleId)}" tabindex="-1">${e(title)}</h2></div>${headingExtra}</header>`;
  const body = paintedPage
    ? `<div class="design-page-fields ${e(bodyClass)} explore-canvas"><div class="explore-note"><div class="explore-copy">${heading}${content}</div>${next ? `<div class="studio-next">${next}</div>` : ''}</div></div>`
    : `${heading}<div class="design-page-fields ${e(bodyClass)}" ${bodyAttributes}>${content}</div>`;
  return `<section class="workspace-view workspace-page ${e(className)}${paintedPage ? ' painted-page' : ''}" aria-labelledby="${e(titleId)}">${body}<footer class="workspace-action-bar ${e(actionClass)}" aria-label="${e(actionLabel)}">${actions ? `<div data-activity-tools hidden>${actions}</div>` : ''}<div class="studio-navigation"><div class="studio-back">${back || '<button type="button" disabled>Back</button>'}</div>${step ? `<span class="studio-progress">${e(step)}</span>` : ''}${saveStatus ? '<span class="workspace-save-status">Saved in this browser.</span>' : ''}${paintedPage ? '' : `<div class="studio-next">${next}</div>`}</div></footer></section>`;
}
