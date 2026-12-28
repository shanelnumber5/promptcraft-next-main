const assert = require('node:assert/strict');
(async () => {
  const { ideas, filterIdeas, findIdea } = await import('../../src/features/idea-lab/ideas.js');
  const {
    freshWorkspace,
    saveWorkspace,
    readWorkspace,
    resetWorkspace,
    rememberPath,
    resumePath,
    WORKSPACE_KEY,
  } = await import('../../src/features/workspace/storage.js');
  const { STORAGE_KEY, initialState, saveState } = await import('../../src/app/storage.js');
  const { discussionOpening } = await import('../../src/features/opening/content.js');
  const records = new Map();
  const storage = {
    getItem: (key) => records.get(key) || null,
    setItem: (key, value) => records.set(key, value),
    removeItem: (key) => records.delete(key),
  };
  assert.equal(ideas.length, 12);
  assert.equal(new Set(ideas.map((idea) => idea.id)).size, 12);
  for (const idea of ideas) {
    assert(
      idea.title &&
        idea.summary &&
        idea.purpose &&
        idea.actions.length &&
        idea.contexts &&
        idea.tags.length,
    );
    assert(idea.tags.includes('Discussion'), `${idea.id} is identified as a forum discussion`);
    assert.match(idea.actions[0], /^Post\b/);
    assert.match(idea.actions[1], /^Reply\b/);
    assert.match(idea.actions[2], /^Follow up\b/);
  }
  assert(filterIdeas('variations that do not exist').length === 0);
  assert(filterIdeas('', 'Responsible AI').length === 2);
  assert(filterIdeas('workplace').some((idea) => idea.id === 'shift-change'));
  assert.equal(findIdea('not-real'), undefined);
  assert.equal(resumePath(storage), '');
  const guided = initialState(discussionOpening);
  guided.answers = { test: 'preserve this raw guided snapshot' };
  saveState(guided, storage);
  const guidedRaw = records.get(STORAGE_KEY);
  const state = freshWorkspace();
  assert.equal(state.designPanel, 'babbage', 'New work starts in Explore');
  state.teacher.directions = 'A rough idea about fair staffing';
  state.design.sourceDirections = state.teacher.directions;
  state.design.revision = 'Compare two staffing options.';
  state.workspace.sourceKind = 'idea';
  state.workspace.ideaId = 'shift-change';
  assert(saveWorkspace(state, storage));
  assert.equal(readWorkspace(storage).state.design.revision, state.design.revision);
  assert.equal(readWorkspace(storage).state.workspace.ideaId, 'shift-change');
  assert.equal(records.get(STORAGE_KEY), guidedRaw, 'Workspace saves never change guided progress');
  rememberPath('workspace', storage);
  assert.equal(resumePath(storage), 'workspace');
  assert(resetWorkspace(storage));
  assert.equal(resumePath(storage), 'play');
  assert.equal(records.get(STORAGE_KEY), guidedRaw);
  records.set(WORKSPACE_KEY, '{broken');
  assert(readWorkspace(storage).error);
  assert.equal(
    records.get(WORKSPACE_KEY),
    '{broken',
    'Unreadable records are not silently replaced',
  );
  const blocked = {
    getItem: () => {
      throw Error('blocked');
    },
    setItem: () => {
      throw Error('quota');
    },
  };
  assert.equal(saveWorkspace(state, blocked), false);
  assert(state.saveNotice.includes('could not save'));
  assert(readWorkspace(blocked).error);
  const { buildBabbageRequest, assignmentContext } = await import(
    '../../src/features/design/babbage-client.js'
  );
  const { buildMayaRequest } = await import('../../src/features/design/maya-client.js');
  const { createGuide } = await import('../../src/features/design/guide.js');
  const { renderWorkspace } = await import('../../src/features/workspace/screen.js');
  const { renderGallery, renderIdeaDetail, renderIdeaCards, categoryColors } = await import(
    '../../src/features/idea-lab/screen.js'
  );
  state.teacher.learningGoal = 'Explain a fair staffing decision.';
  state.design.reason = 'Compare tradeoffs and look for a supported choice.';
  state.babbage.context = assignmentContext(state);
  state.babbage.mode = 'dev';
  state.babbage.ready = true;
  saveWorkspace(state, storage);
  const restored = readWorkspace(storage).state;
  assert.equal(
    restored.babbage.ready,
    true,
    'Workspace context restores through the existing validator',
  );
  const body = buildBabbageRequest(state, 'revise');
  assert.equal(body.analysis_type, 'scenario1');
  assert(
    body.system.includes(
      'The discussion board is an interaction space, not a required assignment genre',
    ),
  );
  assert(body.system.includes('sequence is one optional structure, not a requirement'));
  assert.equal(JSON.parse(body.messages[0].content).workspace.idea.id, 'shift-change');
  assert(buildMayaRequest(state).system.includes('not an earlier assignment students completed'));
  const { mayaContext } = await import('../../src/features/design/maya-client.js');
  const beforeNeeds = mayaContext(state);
  state.workspace.studentNeeds = 'Flexible timing';
  assert.notEqual(
    mayaContext(state),
    beforeNeeds,
    'Changed learner needs invalidate a cached student reading',
  );
  const guide = createGuide(state.design, { teacher: state.teacher, workspace: state.workspace });
  assert(!guide.includes('id="original-assignment"'));
  assert(guide.includes('Activity directions') && !guide.includes('Design decisions'));
  assert(
    !guide.includes('Idea Lab inspiration') && !guide.includes('Shift-Change Challenge'),
    'Inspiration history stays out of the teaching guide',
  );
  assert(!guide.includes('id="lemonade-example"'));
  assert(!guide.includes('Scenario 1 ·'));
  state.workspace.sourceKind = 'existing';
  assert(
    !createGuide(state.design, { teacher: state.teacher, workspace: state.workspace }).includes(
      'Your original assignment',
    ),
  );
  const pendingGuide = createGuide(
    { ...state.design, revision: '', reason: '' },
    { teacher: state.teacher, workspace: state.workspace, approved: false },
  );
  assert(pendingGuide.includes('Use Build'));
  assert(!pendingGuide.includes('Return to Design one focused discussion-board activity'));
  const gallery = renderGallery();
  assert(gallery.includes('Choose a starting idea'));
  assert(gallery.includes('class="lab-filters"'));
  assert(gallery.includes('data-lab-page'));

  assert(
    renderIdeaDetail('failure-file', false, { part: 'steps' }).includes('The learning experience'),
  );
  assert(
    renderIdeaDetail('shift-change', true).includes('Your starting material and draft stay intact'),
  );
  const luminance = (hex) => {
    const rgb = hex
      .match(/[a-f\d]{2}/gi)
      .map((value) => parseInt(value, 16) / 255)
      .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  for (const color of Object.values(categoryColors))
    assert(
      (luminance(color) + 0.05) / (luminance('#1E2D59') + 0.05) >= 7,
      `${color} supports 7:1 text contrast`,
    );
  assert.equal(new Set(Object.values(categoryColors)).size, Object.keys(categoryColors).length);
  for (const item of ideas)
    assert(
      categoryColors[item.tags.find((tag) => tag !== 'Discussion')],
      'Every primary category has a color',
    );
  const { fitIdeaLab } = await import('../../src/features/idea-lab/layout.js');
  let frameHeight;
  fitIdeaLab(
    {
      querySelector: () => ({
        getBoundingClientRect: () => ({ top: 100 }),
        style: {
          setProperty: (key, value) => {
            assert.equal(key, '--lab-available-height');
            frameHeight = value;
          },
        },
      }),
    },
    {
      innerHeight: 800,
      scrollY: 0,
      getComputedStyle: () => ({ marginBottom: '24px', paddingBottom: '0px' }),
    },
  );
  assert.equal(frameHeight, '676px');
  fitIdeaLab(
    { querySelector: () => null },
    {
      innerHeight: 800,
      scrollY: 0,
      getComputedStyle: () => ({ marginBottom: '24px', paddingBottom: '0px' }),
    },
  );
  const firstPage = renderIdeaCards('', '', 0),
    secondPage = renderIdeaCards('', '', 1);
  assert.equal(firstPage.count, 12);
  assert.equal(firstPage.pages, 6);
  assert.equal((firstPage.html.match(/class="lab-card"/g) || []).length, 2);
  const catalog = Array.from({ length: 6 }, (_, page) => renderIdeaCards('', '', page).html).join(
    '',
  );
  for (const item of ideas)
    assert(catalog.includes(item.title), 'Every idea is reachable through pagination');
  assert.notEqual(secondPage.html, firstPage.html);
  assert.equal(renderIdeaCards('', '', -5).page, 0);
  assert.equal(renderIdeaCards('', '', 999).page, 5);
  assert.equal(renderIdeaCards('', '', 0, 1).pages, 12);
  assert.equal((renderIdeaCards('', '', 0, 1).html.match(/class="lab-card"/g) || []).length, 1);
  assert(renderIdeaCards('zzzz').html.includes('data-lab-clear'));
  const filteredDetail = renderIdeaDetail('shift-change', true, {
    query: 'workplace',
    tag: 'Workplace',
    page: 1,
  });
  assert(
    filteredDetail.includes('q=workplace') &&
      filteredDetail.includes('category=Workplace') &&
      filteredDetail.includes('page=1'),
  );
  assert(!renderGallery('<script>').includes('<script>'));
  const { adaptIdea } = await import('../../src/features/idea-lab/adapt.js');
  const switching = structuredClone(state);
  switching.workspace.selectedDirection = { title: 'Previous sketch', core: 'Previous mechanism' };
  switching.workspace.creativeCore = 'Previous mechanism';
  switching.finalCheck.approved = true;
  const beforeDraft = switching.design.revision,
    beforeStarting = switching.teacher.directions;
  assert(adaptIdea(switching, findIdea('failure-file')));
  assert.equal(switching.design.revision, beforeDraft);
  assert.equal(switching.teacher.directions, beforeStarting);
  assert.equal(switching.workspace.selectedDirection.title, findIdea('failure-file').title);
  assert(
    switching.workspace.selectedDirection.experience.includes(findIdea('failure-file').actions[1]),
  );
  assert.equal(switching.workspace.creativeCore, findIdea('failure-file').summary);
  assert.equal(switching.finalCheck.approved, false);
  assert.equal(switching.designPanel, 'revision');
  assert.equal(adaptIdea(switching, findIdea('failure-file')), false);
  const newProject = freshWorkspace();
  adaptIdea(newProject, findIdea('shift-change'));
  assert(newProject.teacher.directions.includes('Students propose a workplace plan'));
  assert(newProject.workspace.creativeCore && newProject.workspace.selectedDirection.learning);
  const edited = structuredClone(newProject);
  edited.workspace.creativeCore = 'My own mechanism';
  edited.workspace.instructorPlan = 'My feedback plan';
  adaptIdea(edited, findIdea('failure-file'));
  assert.equal(edited.workspace.creativeCore, 'My own mechanism');
  assert.equal(edited.workspace.instructorPlan, 'My feedback plan');
  assert(saveWorkspace(newProject, storage));
  assert(readWorkspace(storage).state.workspace.selectedDirection.experience);

  assert(renderWorkspace(state, { configured: true }).includes('Workshop'));
  const empty = freshWorkspace();
  const invitation = renderWorkspace(empty, { configured: true });
  assert(invitation.includes('What could your activity become?'));
  assert(invitation.includes('Bring an activity or a rough idea'));
  assert(invitation.indexOf('>Explore</button>') < invitation.indexOf('>Build</button>'));
  empty.designPanel = 'revision';
  const build = renderWorkspace(empty, { configured: true }, '', 'start', 'work', 'rationale', {
    screen: 'sections',
  });
  for (const section of ['start', 'subject', 'ai-use', 'intentions', 'presence', 'draft'])
    assert(
      build.includes('data-design-page="' + section + '"'),
      'Every combined Build section is directly reachable',
    );
  // Combining screens must retain all persisted form fields and editable IDs.
  const subjectPage = renderWorkspace(empty, { configured: true }, '', 'subject');
  for (const field of ['subject', 'learningGoal', 'learnerLevel', 'student-needs'])
    assert(subjectPage.includes(field), 'Combined course context retains ' + field);
  const requirementsPage = renderWorkspace(empty, { configured: true }, '', 'ai-use');
  for (const field of ['aiUse', 'mustStay', 'aiUseDetails'])
    assert(requirementsPage.includes(field), 'Combined activity decisions retain ' + field);
  const presencePage = renderWorkspace(empty, { configured: true }, '', 'presence');
  for (const field of ['instructor-plan', 'open-questions'])
    assert(presencePage.includes(field), 'Combined interaction page retains ' + field);
  assert(!build.includes('Next:'));
  for (const panel of ['babbage', 'revision', 'reason']) {
    state.designPanel = panel;
    saveWorkspace(state, storage);
    assert.equal(
      readWorkspace(storage).state.designPanel,
      panel,
      'Existing panel IDs round-trip without migration',
    );
  }
  records.set(STORAGE_KEY, '{broken-guided');
  assert.equal(
    resumePath(storage),
    'workspace',
    'A malformed guided save cannot hide a valid workspace',
  );
  console.log(
    'PASS: 12 illustrative ideas, search/filtering, separate workspace saves, resume selection, reset isolation, malformed records and save failures.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
