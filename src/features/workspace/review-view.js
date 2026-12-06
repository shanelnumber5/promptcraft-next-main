import { renderStudioPage } from './page-frame.js';
import { renderRubric, renderAssessmentSetup } from './rubric.js';
import { renderLoading } from '../design/loading.js';
import { renderFeedbackClarifications } from './feedback-questions.js';
import {
  renderBabbagePresence,
  renderBabbageMessage,
  parseBabbageFeedback,
} from '../../shared/babbage-feedback.js';
import { renderReadingSections } from '../../shared/reading-sections.js';
import { renderAssignmentDirections } from '../../shared/directions.js';
import { renderWorkspaceDisclosure } from './disclosure.js';
import { renderBabbageCameo } from '../../shared/babbage-cameo.js';
import { reviewFingerprint, reviewEligible } from './review-ai.js';
import { renderSectionFrame } from './section-frame.js';
import { separateRationaleReferences } from '../../shared/design-evidence.js';
import { renderGuideHelp } from '../../shared/guide-help.js';
import { finalCheckItems, finalCheckReady } from '../design/content.js';
import { escapeHTML as e } from '../../shared/html.js';

export function renderReview(state, ai, page, preview, ui = {}) {
  if (page === 'guide') page = 'checks'; // Preserve existing navigation targets and saved approval flow.
  const ready = finalCheckReady(state);
  const destinations = {
    instructions: ['draft', 'design-page-title'],
    learning: ['learning', 'learningGoal'],
    requirements: ['requirements', 'mustStay'],
  };
  const reviewLink = (item) => {
    const [page, field] = destinations[item.id];
    return `<a class="text-action" href="?view=${state.experience === 'scenario' ? 'scenario' : 'workspace'}&amp;build=${page}" data-design-page="${page}" data-focus-field="${field}">Review this</a>`;
  };
  const review = state.creative.review;
  const pending = ai.pending || review.status === 'pending';
  const current = review.fingerprint === reviewFingerprint(state);
  const hasDraft = reviewEligible(state);
  const feedback = review.feedback
    ? `${renderBabbageCameo(state, review.feedback)}<div class="workspace-review-feedback">${current ? '' : '<p class="workspace-review-version">Notes on the earlier draft</p>'}${renderReadingSections(parseBabbageFeedback(review.feedback).message, ui.reviewNotesPage, 'reviewNotesPage', { label: 'Babbage notes', renderer: renderBabbageMessage })}</div>`
    : '';
  let supportsTeachingNotes = false;
  try {
    supportsTeachingNotes = Boolean(JSON.parse(review.feedback)?.teaching_notes);
  } catch {
    /* Legacy prose review. */
  }
  const aiReview = `<section class="workspace-ai-review" aria-labelledby="review-title" aria-busy="${pending}">${renderWorkspaceDisclosure(state)}${pending ? renderLoading({ pending: true, stage: 'working', intent: 'review' }, state.babbage.mode === 'dev') : ''}${feedback}${review.error ? `<p role="alert">${e(review.error)}</p>` : ''}${!hasDraft ? '<p>Add directions in Build to request a review.</p>' : ''}${!pending && !review.feedback && hasDraft && !review.error ? (review.manualOnly ? '<p>Another reading is optional. Your requested edit is ready to review in Build and the guide.</p>' : '<p>Your first review will begin automatically.</p>') : ''}<div class="workspace-project-actions">${!pending && hasDraft && (review.error || (review.feedback && !current) || (review.manualOnly && !review.feedback)) ? `<button type="button" class="primary" data-action="check-workspace-revision">${review.error ? 'Retry Babbage review' : 'Check My Revision'}</button>` : ''}${!pending && hasDraft && review.feedback && current && !supportsTeachingNotes ? '<button type="button" data-action="check-workspace-revision">Refresh Babbage feedback</button>' : ''}${!pending && hasDraft && review.feedback ? `<button type="button" data-action="continue-to-maya">Hear Maya and Pixel’s perspectives</button>` : ''}${!pending && hasDraft && review.error ? '<button type="button" data-action="continue-to-maya">Hear Maya without Babbage’s review</button>' : ''}</div></section>`;
  let title,
    content,
    actions = '',
    back,
    next;
  const sections = [
    ['rationale', 'Feedback'],
    ['reasoning', 'Reasoning'],
    ['rubric', 'Rubric'],
    ['checks', 'Final checks'],
  ];
  if (page === 'rubric') {
    title = 'Assessment rubric';
    content =
      ui.rubricPart === 'criteria'
        ? renderAssessmentSetup(state) +
          '<button type="button" data-action="view-rubric">Back to rubric</button>'
        : renderRubric(state, pending || ai.rubricPending, { page: ui.rubricCriterion || 0 }) +
          (ai.rubricError ? `<p role="alert">${e(ai.rubricError)}</p>` : '');
    actions = `<button type="button" class="primary" data-action="rubric-continue"${!state.creative.rubric?.rows.length || pending ? ' disabled' : ''}>Continue to review</button>`;
  } else if (page === 'checks') {
    title = 'Final checks';
    content = `<div class="workspace-final-review"><section class="workspace-check-reference" aria-label="Activity reference"><h3 id="check-activity" tabindex="-1">Your activity</h3>${renderReadingSections(state.design.revision, ui.checkActivityPage, 'checkActivityPage', { label: 'Activity reference sections' })}<h3 id="check-goal" tabindex="-1">Learning goal</h3><p>${e(state.teacher.learningGoal || 'Add a learning goal in Build.')}</p><h3 id="check-instructor-plan" tabindex="-1">Instructor interaction</h3><p>${e(state.workspace.instructorPlan || 'No instructor interaction recorded.')}</p><button type="button" data-design-page="presence">Edit instructor interaction</button><h3 id="check-requirements" tabindex="-1">What must stay the same?</h3><p>${e(state.teacher.mustStay || 'No protected requirements recorded. Confirm whether this is intentional.')}</p><h3 id="check-reason" tabindex="-1">Why this design?</h3>${renderAssignmentDirections(separateRationaleReferences(state.design.reason).prose || 'Add your reasoning before saving.')}</section><section class="workspace-check-tools" aria-label="Checks and guide"><div class="workspace-checks">${finalCheckItems.map((item) => `<div class="workspace-check-item"><label class="workspace-check"><input type="checkbox" data-final-check="${item.id}"${state.finalCheck[item.id] ? ' checked' : ''}${!state.design.revision.trim() || (item.id === 'learning' && !state.teacher.learningGoal.trim()) ? ' disabled' : ''}><span><strong>${e(item.title)}</strong><span>${e(item.id === 'instructions' ? 'Students can tell what to do, what to produce, and how to complete the activity.' : item.id === 'learning' ? 'The tasks give students practice with the learning goal.' : item.label)}</span></span></label>${reviewLink(item)}</div>`).join('')}</div><p class="final-check-status" role="status" aria-live="polite">${state.finalCheck.approved ? 'This version is saved and ready to download.' : ready ? 'Ready to save this design.' : 'Include a draft, learning goal, rationale, and all three checks.'}</p><div class="workspace-project-actions"><button type="button" data-review-page="reasoning">Edit your reasoning</button></div></section></div>`;
    actions =
      state.finalCheck.approved && ready
        ? '<button type="button" class="primary" data-action="finish-workspace">Finish with Pixel</button><button type="button" data-action="download-guide">Download guide</button><button type="button" data-action="preview-guide">Preview guide</button>'
        : `<button type="button" class="primary" data-action="approve-version"${!ready ? ' disabled' : ''}>Save final design</button><button type="button" data-action="preview-guide">Preview guide</button><button type="button" data-action="download-guide"${!state.design.revision.trim() ? ' disabled' : ''}>Download draft guide</button>`;
  } else if (page === 'clarify') {
    title = 'Saved conversation answers';
    content = renderFeedbackClarifications(state, pending);
    actions = `<button type="button" class="primary" data-action="revise-from-feedback"${pending || !hasDraft ? ' disabled' : ''}>Revise with my answers</button><button type="button" data-action="edit-draft">Edit activity</button>`;
  } else if (page === 'help') {
    title = 'Using your downloaded guide';
    content = `<div class="guide-download-actions"><button type="button" class="primary" data-action="download-guide"${!hasDraft ? ' disabled' : ''}>${state.finalCheck.approved ? 'Download guide' : 'Download draft guide'}</button><button type="button" data-action="preview-guide">Preview guide</button></div>${state.creative.rubric?.rows.length ? '<div class="guide-download-actions"><button type="button" data-action="download-rubric-csv">Download Canvas rubric CSV</button><button type="button" data-action="download-rubric-html">Download visual rubric</button></div>' : ''}${renderGuideHelp()}`;
    actions =
      '<button type="button" class="primary" data-review-page="guide">Back to your guide</button>';
  } else {
    title = 'Babbage’s perspective';
    const reviewActions =
      aiReview.match(/<div class="workspace-project-actions">[\s\S]*?<\/div>/)?.[0] || '';
    content = `<div class="review-comparison"><section><h3>Babbage’s notes</h3>${aiReview.replace(renderWorkspaceDisclosure(state), '').replace(reviewActions, '')}</section><section aria-labelledby="earlier-draft-title"><h3 id="earlier-draft-title">Earlier draft</h3>${renderReadingSections(state.design.previousRevision || state.design.revision || state.teacher.directions, ui.reviewDraftPage, 'reviewDraftPage', { label: 'Earlier draft sections' })}</section></div><div class="review-inline-actions">${reviewActions}</div>${renderWorkspaceDisclosure(state)}`;
    if (!hasDraft)
      content =
        '<div class="review-empty-layout"><section><h3>Give your idea a working draft</h3><p>Open Build to write your activity, then return here for feedback and final checks.</p><button type="button" class="primary" data-design-page="draft">Open Build</button></section><figure aria-hidden="true"><img src="assets/people/babbage-engine-repaired.webp" alt=""></figure></div>';
    actions = `<button type="button" data-action="edit-draft">Edit activity</button><button type="button" class="primary" data-review-page="reasoning"${pending ? ' disabled' : ''}>Explain your choice</button>`;
  }
  if (page === 'reasoning') {
    title = 'Why did you choose this design?';
    content = `<div class="workspace-reason" data-design-form><label for="reason">Your design rationale</label><p id="reason-help" class="field-help">Explain what you changed, why it helps, and what student work would show you it worked.</p><textarea id="reason" name="reason" aria-describedby="reason-help" rows="4">${e(separateRationaleReferences(state.design.reason).prose)}</textarea></div>`;
    actions = `<button type="button" data-action="edit-draft">Edit activity</button><button type="button" class="primary" data-review-page="checks"${pending ? ' disabled' : ''}>Check your design</button>`;
  }
  if (page === 'rationale') {
    back = '<button type="button" data-design-page="draft">Back</button>';
    next = !hasDraft
      ? '<button type="button" class="primary" data-design-page="draft">Open Build</button>'
      : `<button type="button" class="primary" data-review-page="reasoning"${pending ? ' disabled' : ''}>Continue</button>`;
    actions = '';
  } else if (page === 'reasoning') {
    back = '<button type="button" data-review-page="rationale">Back</button>';
    next = `<button type="button" class="primary" data-review-page="${state.creative.rubric.requested || state.creative.rubric.rows.length ? 'rubric' : 'checks'}"${pending ? ' disabled' : ''}>Continue</button>`;
    actions = '';
  } else if (page === 'rubric') {
    back = '<button type="button" data-review-page="reasoning">Back</button>';
    next = '<button type="button" class="primary" data-review-page="checks">Continue</button>';
    actions = '';
  } else if (page === 'checks') {
    back = `<button type="button" data-review-page="${state.creative.rubric.requested || state.creative.rubric.rows.length ? 'rubric' : 'reasoning'}">Back</button>`;
    next =
      state.finalCheck.approved && ready
        ? '<button type="button" class="primary" data-action="finish-workspace">Hear Pixel</button>'
        : `<button type="button" class="primary" data-action="approve-version"${!ready ? ' disabled' : ''}>Save final design</button>`;
    actions = `<button type="button" data-action="preview-guide">Preview guide</button><button type="button" data-action="download-guide"${!state.design.revision.trim() ? ' disabled' : ''}>${state.finalCheck.approved ? 'Download guide' : 'Download draft guide'}</button>`;
  } else {
    back = '<button type="button" data-review-page="checks">Back</button>';
  }
  const index = sections.findIndex(([id]) => id === page);
  const contentView = `<div class="workspace-design workspace-design--focused review-layout">${renderStudioPage(
    {
      title,
      titleId: 'review-title',
      content,
      actions,
      back,
      next,
      step: !hasDraft
        ? 'Add a draft in Build'
        : index >= 0
          ? `Review · Step ${index + 1} of ${sections.length}`
          : 'Review',
      className: `workspace-context review-card review-card--${e(page)}`,
      headingClass: page === 'rationale' ? 'partner-heading' : '',
      bodyClass: `review-content${page === 'reasoning' ? ' review-content--reasoning' : page === 'checks' ? ' review-content--final' : ''}`,
      actionClass: 'design-page-nav review-actions',
      actionLabel: 'Review actions',
    },
  )}</div>`;
  return !hasDraft && page === 'rationale'
    ? contentView
    : renderSectionFrame(sections, page, 'data-review-page', contentView, 'Review sections');
}
