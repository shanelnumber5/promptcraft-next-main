const assert = require('node:assert/strict');

(async () => {
  const { freshWorkspace } = await import('../../src/features/workspace/storage.js');
  const { readingSections, renderReadingSections } = await import(
    '../../src/shared/reading-sections.js'
  );
  const { renderChoices } = await import('../../src/features/opening/screen.js');
  const { discussionOpening } = await import('../../src/features/opening/content.js');
  const { sceneReady } = await import('../../src/app/storage.js');
  const { renderPartner } = await import('../../src/features/workspace/partner-view.js');
  const { renderReview } = await import('../../src/features/workspace/review-view.js');
  const { createRubricController } = await import(
    '../../src/features/workspace/rubric-controller.js'
  );
  const { applySuggestedDraft } = await import('../../src/features/workspace/draft.js');
  const { createGuide, guideOptions } = await import('../../src/features/design/guide.js');
  const { guideStyles } = await import('../../src/features/design/guide-styles.js');
  const { renderRubric } = await import('../../src/features/workspace/rubric.js');
  const source =
    '### Purpose\n\nMake a choice using evidence.\n\n### Thursday\n\n1. Share a recommendation.\n2. Explain a tradeoff.\n\n### Sunday\n\nRespond to a consequential peer question.';
  const pages = readingSections(source);
  assert.deepEqual(
    pages.map((page) => page.title),
    ['Purpose', 'Thursday', 'Sunday'],
  );
  assert(pages[1].text.includes('2. Explain a tradeoff.'));
  const long = Array.from({ length: 250 }, (_, index) => 'word' + index).join(' ');
  const bounded = readingSections(long);
  assert.deepEqual(
    bounded.map((page) => page.title),
    ['Overview', 'Overview, part 2', 'Overview, part 3'],
  );
  const headedPages = readingSections(
    '### Evidence\n' + long + '\n\n### Decision\nKeep this choice.',
  );
  assert.deepEqual(
    headedPages.map((page) => page.title),
    ['Evidence', 'Evidence, part 2', 'Evidence, part 3', 'Decision'],
  );
  assert(bounded.every((page) => page.text.split(/\s+/).length <= 85));
  assert.equal(bounded.map((page) => page.text).join(' '), long, 'Paging preserves every word');
  assert(
    renderReadingSections(source, 999, 'suggestionPage').includes(
      'Respond to a consequential peer question.',
    ),
  );
  const question = discussionOpening.scenes.find((scene) => scene.choice).choice;
  const wrong = question.options.find((option) => !option.correct);
  const answer = renderChoices(question, wrong.id);
  assert(
    answer.includes('✓') &&
      answer.includes('Strong choice') &&
      answer.includes('↻') &&
      answer.includes('Try again, see the feedback below'),
  );
  assert(answer.includes(wrong.resultReason) && answer.includes('is-muted'));
  assert(!renderChoices(question, '').includes('choice-result'));
  assert(!renderChoices(question, '').includes('data-action="read-choice-feedback"'));
  assert(
    answer.includes('data-action="read-choice-feedback"') &&
      answer.includes('id="choice-feedback"'),
    'Answered questions offer a direct route to their feedback',
  );
  for (const scene of discussionOpening.scenes.filter((item) => item.choice)) {
    assert(!sceneReady(scene, { answers: {} }), 'Every question requires a response');
    for (const option of scene.choice.options) {
      assert(
        sceneReady(scene, { answers: { [scene.id]: option.id } }),
        'Every response permits continuing after feedback',
      );
    }
    assert(renderChoices(scene.choice, '').includes('You can change your answer.'));
  }
  const empty = freshWorkspace();
  const offline = renderPartner(empty, { configured: false }, 'work');
  assert(offline.includes('studio-welcome-engine') && offline.includes('Continue in Build'));
  const emptyReview = renderReview(empty, {}, 'rationale');
  assert(emptyReview.includes('review-empty-layout') && emptyReview.includes('Open Build'));
  assert(!emptyReview.includes('>Start over</button>'), 'Review restart lives in the menu');

  let state = freshWorkspace(),
    saves = 0;
  state.teacher.directions = 'Compare two schedules.';
  state.design.revision = 'Draft A';
  const jobs = [];
  const controller = createRubricController({
    getState: () => state,
    save: () => saves++,
    render() {},
    generate: (snapshot, { signal }) =>
      new Promise((resolve, reject) => jobs.push({ snapshot, signal, resolve, reject })),
  });
  const first = controller.ensure();
  assert(controller.pending && controller.status.includes('Updating rubric'));
  await controller.ensure();
  assert.equal(jobs.length, 1, 'Repeated entry shares the pending update');
  state.design.revision = 'Draft B';
  const second = controller.ensure();
  assert(jobs[0].signal.aborted, 'New directions cancel the old rubric request');
  const row = (name) => [
    {
      name,
      description: 'Assess evidence.',
      points: 100,
      ratings: ['Grounded decision.', 'Some support.', 'No support yet.'],
    },
  ];
  jobs[1].resolve(row('Current evidence'));
  await second;
  jobs[0].resolve(row('Old evidence'));
  await first;
  assert.equal(state.creative.rubric.basis, 'Draft B');
  assert.equal(state.creative.rubric.rows[0].name, 'Current evidence');
  assert.equal(saves, 1, 'An obsolete response is never saved');
  await controller.ensure();
  assert.equal(jobs.length, 2, 'A current rubric is reused');
  state.design.revision = 'Draft C';
  const failure = controller.ensure();
  jobs[2].reject(Error('Connection unavailable'));
  await failure;
  assert(!controller.pending && controller.error === 'Connection unavailable');
  assert.equal(
    state.creative.rubric.rows[0].name,
    'Current evidence',
    'Failures preserve the earlier rubric',
  );
  const reset = controller.ensure();
  state = freshWorkspace();
  jobs[3].resolve(row('Discard'));
  await reset;
  assert.equal(state.creative.rubric.rows.length, 0, 'Reset projects cannot receive stale results');

  state.design.revision = source;
  state.design.sourceDirections = state.teacher.directions;
  state.creative.review.perspectivesComplete = true;
  state.creative.review.offeredMaya = 'old';
  applySuggestedDraft(state, {
    revision: source + '\n\nExplain uncertainty.',
    reason: 'Test reasoning.',
  });
  assert(
    !state.creative.review.perspectivesComplete && !state.creative.review.offeredMaya,
    'A changed draft can receive Maya/Pixel feedback again',
  );
  state.workspace.assignmentTitle = 'Staffing Decision';
  const suggestedRows = row('Decision evidence');
  Object.defineProperty(suggestedRows, 'assignmentTitle', { value: 'AI suggested title' });
  await createRubricController({
    getState: () => state,
    save() {},
    render() {},
    generate: async () => suggestedRows,
  }).ensure();
  assert.equal(
    state.workspace.assignmentTitle,
    'Staffing Decision',
    'Rubric updates preserve the educator’s title',
  );
  const guide = createGuide(state.design, guideOptions(state));
  assert(guide.includes('<h1>Staffing Decision</h1>') && guide.includes('<ul>'));
  assert(guide.includes('data:font/woff2;base64,'), 'Standalone fonts require no network request');
  assert(guide.includes('<span class="guide-status">Draft</span>'));
  assert(
    guide.includes('Decision evidence') && guide.includes('<table'),
    'Guide includes the generated rubric',
  );
  assert(!guide.includes(':root:root') && !guide.includes('Course Guide · Guided scenario'));
  assert(!/a\s*\{[^}]*background:\s*#1e2d59/.test(guideStyles));
  assert(
    guideStyles.includes('Fraunces,Georgia') &&
      guideStyles.includes('Manrope,Arial') &&
      guideStyles.includes('break-inside:avoid'),
  );
  assert(!renderRubric(state).includes('Regenerate rubric'));
  console.log(
    'PASS: bounded draft paging, explicit answer results, rubric ownership/cancellation/retry, feedback checkpoints, and clean guide styles.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
