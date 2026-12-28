import { renderStudioPage } from './page-frame.js';
import { assignmentName } from './rubric-model.js';
import { aiUseOptions } from './config.js';
import { isUncertainAnswer } from '../design/input-quality.js';
import { teacherSetup } from '../setup/content.js';
import { renderDirectionsEditor } from '../../shared/directions-editor.js';
import { renderField } from '../../shared/form-fields.js';
import { escapeHTML as e } from '../../shared/html.js';
import { renderSectionFrame, renderSectionNext, renderSectionPicker } from './section-frame.js';
import { renderCreativeCore } from './creative-view.js';

const teacherField = (state, id) => {
  const field = teacherSetup.steps.flatMap((step) => step.fields).find((field) => field.id === id);
  const compact = {
    subject: { label: 'Course or subject', help: '', unsure: false },
    learningGoal: { label: 'What should students learn?', help: '', rows: 2 },
    mustStay: { label: 'What must stay the same?', help: '', rows: 2 },
    workTime: { label: 'Work time per student', help: '' },
    daysAvailable: { label: 'Days to finish', help: '' },
    learnerLevel: { label: 'Who are your learners?', help: '' },
  };
  const suggestion =
    id === 'learningGoal' &&
    state.workspace.selectedDirection?.learning &&
    (!state.teacher.learningGoal.trim() || isUncertainAnswer(state.teacher.learningGoal))
      ? {
          help:
            'Possible starting point: ' +
            state.workspace.selectedDirection.learning +
            ' Change this to fit your course.',
        }
      : {};
  return renderField({ ...field, unsure: false, ...compact[id], ...suggestion }, state.teacher);
};
const metaField = (id, key, label, value, rows = 2) =>
  `<div class="setup-field"><label for="${id}">${label}</label><textarea id="${id}" data-workspace-meta="${key}" rows="${rows}">${e(value || '')}</textarea></div>`;
// Add a Build section here: its title, renderer, and position drive all section menus.
export const buildSections = [
  {
    id: 'start',
    title: 'Starting point',
    render: (state) =>
      `<div class="workspace-build-grid workspace-start-columns"><div class="workspace-start-context"><div class="setup-field assignment-title-field"><label for="assignment-title">Assignment title</label><input id="assignment-title" data-workspace-meta="assignmentTitle" maxlength="200" value="${e(assignmentName(state) === 'Your activity' ? '' : assignmentName(state))}" placeholder="Name your assignment"></div><fieldset class="source-kind-options"><legend>What are you bringing?</legend><div class="source-kind-options__choices">${[
        ['existing', 'Existing directions'],
        ['idea', 'A rough idea'],
      ]
        .map(
          ([value, label]) =>
            `<label><input type="radio" name="sourceKind" data-workspace-meta="sourceKind" value="${value}"${state.workspace.sourceKind === value ? ' checked' : ''}> ${label}</label>`,
        )
        .join(
          '',
        )}</div></fieldset></div><div class="workspace-start-directions" data-setup-form><div class="setup-field"><label for="directions">${state.workspace.sourceKind === 'idea' ? 'Your starting idea' : 'Current directions'}</label><textarea id="directions" name="directions" rows="6">${e(state.teacher.directions)}</textarea></div></div></div>`,
  },
  {
    id: 'subject',
    title: 'Course & learners',
    render: (state) =>
      `<div class="workspace-build-grid workspace-course-columns"><div class="workspace-course-short" data-setup-form>${teacherField(state, 'subject')}${teacherField(state, 'learnerLevel')}${teacherField(state, 'workTime')}${teacherField(state, 'daysAvailable')}</div><div class="workspace-course-long"><div data-setup-form>${teacherField(state, 'learningGoal')}</div><div>${metaField('student-needs', 'studentNeeds', 'Learner access needs (optional; no identifying details)', state.workspace.studentNeeds)}</div></div></div>`,
  },
  {
    id: 'ai-use',
    title: 'Activity requirements',
    render: (state) =>
      `<div class="workspace-build-grid workspace-requirements" data-setup-form><div class="workspace-requirements-policy"><p>Choose what students may use AI for. Add any disclosure, verification, or limits in the notes.</p>${renderField({ id: 'aiUse', type: 'radio', label: 'Student AI use', help: '', options: aiUseOptions }, { aiUse: state.workspace.aiUseChoice || state.teacher.aiUse })}<label class="studio-rubric-choice"><input type="checkbox" data-rubric-preference${state.creative.rubric.requested === true ? ' checked' : ''}> Automatically draft an assessment rubric (optional)</label></div><div class="workspace-requirements-notes" data-setup-form>${renderField({ id: 'aiUseDetails', type: 'textarea', rows: 3, label: 'AI-use instructions and limits (optional)', help: '' }, { aiUseDetails: state.teacher.aiUse })}${teacherField(state, 'mustStay')}</div></div>`,
  },
  {
    id: 'sharing',
    title: 'Student work & sharing',
    render: (state) =>
      `<div class="workspace-build-grid workspace-writing-pair">${metaField('student-contribution', 'studentContribution', 'What will students share, create, decide, or investigate?', state.workspace.studentContribution, 3)}${metaField('peer-interaction', 'peerInteraction', 'How will students interact with one another’s work?', state.workspace.peerInteraction, 3)}</div>`,
  },
  {
    id: 'intentions',
    title: 'Creative direction',
    render: (state) =>
      `<div class="workspace-build-grid workspace-writing-pair">${renderCreativeCore(state)}<div data-design-form>${renderField({ id: 'concern', label: 'What would you like to improve? (optional)', help: '', type: 'textarea', rows: 3 }, state.design)}</div></div>`,
  },
  {
    id: 'presence',
    title: 'Instructor interaction',
    render: (state) =>
      `<p class="workspace-field-help">Where could your feedback, questions, or check-ins help students learn? Consider an approach that is realistic for your workload.</p><div class="workspace-build-grid workspace-writing-pair"><div>${metaField('instructor-plan', 'instructorPlan', 'How will you interact with students?', state.workspace.instructorPlan)}</div><div>${metaField('open-questions', 'openQuestions', 'Questions to revisit (optional)', state.workspace.openQuestions)}</div></div>`,
  },
  {
    id: 'draft',
    title: 'Your activity',
    compile: true,
    render: (state) =>
      state.design.revision.trim()
        ? `<div class="workspace-writing" data-design-form>${renderDirectionsEditor(state.design.revision, { label: 'Activity directions' })}</div>`
        : '<div class="workspace-compile-summary"><h3>Put your activity together</h3><p>Babbage will combine your starting idea, course and learner details, requirements, creative direction, and instructor interaction plan into complete directions.</p><p>Select Build my activity. You can edit the finished draft here before reviewing it.</p></div>',
  },
];
export const buildPages = buildSections.map(({ id, title }) => [id, title]);

function buildControls(state, ai, section) {
  const index = buildSections.indexOf(section);
  const hasDraft = section.compile && state.design.revision.trim();
  const next = hasDraft
    ? '<button type="button" class="primary" data-workspace-panel="reason">Review my activity</button>'
    : section.compile
      ? `<button type="button" class="primary" data-action="compile-activity"${ai.pending ? ' disabled' : ''}>Build my activity</button>`
      : renderSectionNext(buildPages, buildPages[index + 1][0], 'data-design-page');
  const actions = hasDraft
    ? `<button type="button" id="workspace-show-preview" data-workspace-view="preview">Preview activity</button><button type="button" data-action="compile-activity"${ai.pending ? ' disabled' : ''}>Rebuild with Babbage</button>`
    : '';
  return {
    step: `Build · Step ${index + 1} of ${buildPages.length}`,
    back: index
      ? `<button type="button" data-design-page="${buildPages[index - 1][0]}">Back</button>`
      : '<button type="button" data-workspace-panel="babbage">Back</button>',
    next,
    actions,
  };
}

export function renderBuildPage(state, ai, pageId = 'start', intro = '') {
  const current = buildSections.find(({ id }) => id === pageId) || buildSections[0];
  const fields = buildSections
    .map(({ id, title, render }, index) => {
      const content = render(state)
        .replace(/<label for=/g, '<label class="workspace-build-label" for=')
        .replace(/<legend>/g, '<legend class="workspace-build-label">');
      return `<section class="build-section" data-build-section="${id}"${id !== current.id || intro ? ' hidden' : ''} aria-labelledby="build-${id}"><h3 id="build-${id}" tabindex="-1">${index + 1}. ${e(title)}</h3>${content}</section>`;
    })
    .join('');
  const body = renderStudioPage({
    title: 'Build your activity',
    titleId: 'design-page-title',
    titleClass: 'workspace-build-title',
    className: 'workspace-build-page',
    headingExtra: renderSectionPicker(buildPages, current.id, 'data-design-page', 'Section'),
    content: intro + `<div class="build-sheet">${fields}</div>`,
    bodyClass: 'build-page-fields',
    bodyAttributes: `data-build-page="${current.id}"`,
    ...buildControls(state, ai, current),
    actionClass: 'workspace-view-actions',
    actionLabel: 'Design actions',
  });
  return renderSectionFrame(buildPages, current.id, 'data-design-page', body, 'Build sections');
}

// Page mounted sections so typed fields and the editor's undo history survive navigation.
export function mountBuildScroll(app, state, ai, onSection) {
  const fields = app.querySelector('.build-page-fields');
  if (!fields) return null;
  const intro = fields.querySelector('.build-intro');
  const sections = [...fields.querySelectorAll('[data-build-section]')];
  const picker = app.querySelector('#workspace-section-picker');
  const footer = app.querySelector('.workspace-view-actions');
  const links = app.querySelectorAll('.workspace-section-sidebar [data-design-page]');
  function selectStage(exploring) {
    const panel = exploring ? 'babbage' : 'revision';
    state.designPanel = panel;
    for (const tab of app.querySelectorAll('.workspace-tabs [data-workspace-panel]')) {
      const active = tab.dataset.workspacePanel === panel;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    app.querySelector('#workspace-panel').setAttribute('aria-labelledby', 'workspace-tab-' + panel);
  }
  function goTo(id, focus = true) {
    const exploring = id === 'explore';
    const section = sections.find((item) => item.dataset.buildSection === id);
    if (exploring ? !intro : !section) return false;
    if (intro) intro.hidden = !exploring;
    for (const item of sections) item.hidden = exploring || item !== section;
    fields.dataset.buildPage = id;
    fields.scrollTop = 0;
    selectStage(exploring);
    footer.querySelector('[data-activity-tools]')?.remove();
    if (exploring) {
      footer.querySelector('.studio-progress').textContent = 'Explore · Stage 1 of 3';
      footer.querySelector('.studio-back').innerHTML =
        '<button type="button" disabled>Back</button>';
      footer.querySelector('.studio-next').replaceChildren();
      const start = intro.querySelector('.explore-start button');
      const ready = state.teacher.directions.trim();
      start.dataset.action = ready ? 'explore-directions' : 'edit-context';
      start.textContent = ready ? 'Start exploring' : 'Add a starting point';
      start.disabled = Boolean(ready && state.babbage.mode !== 'dev' && ai.configured !== true);
    } else {
      const index = sections.indexOf(section);
      picker.value = id;
      picker.labels[0].textContent = `Section · ${index + 1} of ${sections.length}`;
      for (const link of links) {
        if (link.dataset.designPage === id) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
      const controls = buildControls(state, ai, buildSections[index]);
      footer.querySelector('.studio-progress').textContent = controls.step;
      footer.querySelector('.studio-back').innerHTML = controls.back;
      footer.querySelector('.studio-next').innerHTML = controls.next;
      if (controls.actions)
        footer.insertAdjacentHTML(
          'afterbegin',
          `<div data-activity-tools hidden>${controls.actions}</div>`,
        );
      onSection(id);
      if (focus) section.querySelector('h3').focus({ preventScroll: true });
    }
    return true;
  }
  goTo(intro && state.designPanel === 'babbage' ? 'explore' : fields.dataset.buildPage, false);
  return goTo;
}
