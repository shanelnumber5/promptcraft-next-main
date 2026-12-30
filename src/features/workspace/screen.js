import { designRoute } from './routes.js';
import { renderPartner } from './partner-view.js';
import { renderReview } from './review-view.js';
import { renderUtility } from './views.js';
import { renderBuildPage } from './build-view.js';
import { workspaceStages } from './config.js';
import { escapeHTML as e } from '../../shared/html.js';
import { renderStudioPage } from './page-frame.js';
import { renderReadingSections } from '../../shared/reading-sections.js';

export function renderWorkspace(
  state,
  ai,
  error = '',
  designPage = 'start',
  partnerPage = 'work',
  reviewPage = 'rationale',
  ui = { screen: 'work' },
) {
  const route = designRoute(state.experience);
  if (error)
    return `<section class="entry-shell workspace-recovery"><h1 id="setup-title" tabindex="-1">${e(route.heading)} needs attention</h1><p role="status">${e(error)}</p><button type="button" data-action="reset-workspace">${e(route.restartLabel)}</button></section>`;
  const panel = state.designPanel;
  const tabs = workspaceStages;
  let body = renderUtility(state, ai, ui);
  if (ui.screen === 'preview')
    body = renderStudioPage({
      title: workspacePreview(state, designPage).label,
      content: renderWorkspacePreview(state, designPage, ui),
      next: '<button type="button" class="primary" data-workspace-view="work">Return to editing</button>',
      actionClass: 'workspace-view-back',
    });
  if (!body && panel === 'reason') body = renderReview(state, ai, reviewPage, ui);
  else if (!body) {
    const build = (intro) => renderBuildPage(state, ai, designPage, intro);
    if (panel === 'babbage') body = renderPartner(state, ai, partnerPage, ui, build);
    else if (!state.design.revision.trim() && !state.workspace.selectedDirection)
      body = renderPartner(state, ai, 'work', ui, build);
    else body = build();
  }
  if (state.saveNotice)
    body = body.replaceAll('Saved in this browser.</span>', 'Not saved in this browser.</span>');
  return `<section class="workspace-shell workspace-shell--focused" aria-labelledby="setup-title"><div class="workspace-tabs" role="tablist" aria-label="${e(route.navigation)}">${tabs.map(([id, label], index) => `<button type="button" role="tab" id="workspace-tab-${id}" aria-controls="workspace-panel" aria-selected="${panel === id}" tabindex="${panel === id ? 0 : -1}" data-workspace-panel="${id}"><span class="studio-stage-number">${index + 1}</span>${label}</button>`).join('')}</div><header class="workspace-heading"><h1 id="setup-title" tabindex="-1">${e(route.heading)}</h1></header><div class="workspace-messages"><p class="design-notice" role="status" aria-live="polite"></p><p class="save-notice" role="status" aria-live="polite">${e(state.saveNotice)}</p></div><div id="workspace-panel" role="tabpanel" aria-labelledby="workspace-tab-${panel}">${body}</div><p class="workspace-privacy">Saved in this browser.</p></section>`;
}
export function workspacePreview(state, designPage) {
  const starting =
    state.designPanel !== 'reason' &&
    ((state.designPanel === 'revision' && designPage === 'start') ||
      (!state.design.revision.trim() && designPage !== 'draft'));
  return starting
    ? {
        text: state.teacher.directions,
        label: state.workspace.sourceKind === 'idea' ? 'Starting idea' : 'Starting directions',
      }
    : { text: state.design.revision, label: 'Working draft' };
}
export function renderWorkspacePreview(state, designPage, ui = {}) {
  const model = workspacePreview(state, designPage);
  const context = [
    [
      'Course & learners',
      [state.teacher.subject, state.teacher.learnerLevel].filter(Boolean).join(' · '),
    ],
    ['Learning goal', state.teacher.learningGoal],
    [
      'Time available',
      [state.teacher.workTime, state.teacher.daysAvailable].filter(Boolean).join(' · '),
    ],
    ['Required elements', state.teacher.mustStay],
    ['Student AI use', state.teacher.aiUse],
    ['Student contribution', state.workspace.studentContribution],
    ['Peer interaction', state.workspace.peerInteraction],
    ['Creative direction', state.workspace.creativeCore],
    ['Instructor interaction', state.workspace.instructorPlan],
  ];
  const entries = context.filter(([, text]) => text?.trim());
  const contextPage = Math.max(
    0,
    Math.min(Number(ui.previewContextPage) || 0, Math.ceil(entries.length / 3) - 1),
  );
  const showingContext = ui.previewPart === 'context';
  return `<nav class="preview-parts" aria-label="Preview content"><button type="button" data-preview-part="draft"${!showingContext ? ' aria-current="page"' : ''}>Activity directions</button><button type="button" data-preview-part="context"${showingContext ? ' aria-current="page"' : ''}>Design context</button></nav><div class="workspace-draft-overview">${
    showingContext
      ? `<section class="workspace-draft-context" aria-label="Design context"><p>Background for Babbage. These details are not part of the student directions.</p><dl>${entries
          .slice(contextPage * 3, contextPage * 3 + 3)
          .map(([label, text]) => `<div><dt>${e(label)}</dt><dd>${e(text)}</dd></div>`)
          .join(
            '',
          )}</dl>${entries.length > 3 ? `<nav class="workspace-reading-nav" aria-label="Context pages"><button type="button" data-preview-context="${contextPage - 1}"${contextPage === 0 ? ' disabled' : ''}>Previous</button><span>${contextPage + 1} of ${Math.ceil(entries.length / 3)}</span><button type="button" data-preview-context="${contextPage + 1}"${(contextPage + 1) * 3 >= entries.length ? ' disabled' : ''}>Next details</button></nav>` : ''}</section>`
      : `<section class="workspace-draft-document" aria-label="${e(model.label)}"><div class="workspace-reading-preview" data-live-preview>${model.text.trim() ? renderReadingSections(model.text, ui.previewDraftPage, 'previewDraftPage', { label: 'Activity sections', limit: 60 }) : '<p>No working draft yet. Return to Build to write your activity.</p>'}</div></section>`
  }</div>`;
}
