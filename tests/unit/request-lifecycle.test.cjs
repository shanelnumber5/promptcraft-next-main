const assert = require('node:assert/strict');

(async () => {
  const { createWorkspaceRequestLifecycle } = await import(
    '../../src/features/workspace/request-lifecycle.js'
  );
  const { createRubricController } = await import(
    '../../src/features/workspace/rubric-controller.js'
  );
  const { freshWorkspace } = await import('../../src/features/workspace/storage.js');
  let state = freshWorkspace();
  const timers = new Map();
  const callbacks = [];
  let timerId = 0,
    generations = 0;
  const cancellations = [];
  const request = new AbortController();
  const ai = { pending: true, requestController: request };
  const lifecycle = createWorkspaceRequestLifecycle({
    getState: () => state,
    ai,
    reviews: { cancel: () => cancellations.push('review') },
    revisions: { cancel: () => cancellations.push('revision') },
    rubrics: { cancel: () => cancellations.push('rubric'), ensure: () => generations++ },
    setTimer(callback, delay) {
      assert.equal(delay, 700);
      callbacks.push(callback);
      timers.set(++timerId, callback);
      return timerId;
    },
    clearTimer: (id) => timers.delete(id),
  });
  lifecycle.scheduleRubric();
  lifecycle.scheduleRubric();
  assert.equal(timers.size, 1, 'Editor bursts share one pending refresh');
  callbacks[0]();
  assert.equal(generations, 0, 'A superseded timer cannot launch a request');
  lifecycle.cancel();
  assert.equal(request.signal.aborted, true);
  assert.equal(ai.pending, false);
  assert.equal(ai.requestController, null);
  assert.deepEqual(cancellations, ['revision', 'review', 'rubric']);
  assert.equal(timers.size, 0);
  callbacks[1]();
  assert.equal(generations, 0, 'Cancellation suppresses queued work, even if its callback runs');
  lifecycle.scheduleRubric();
  state = freshWorkspace();
  callbacks[2]();
  assert.equal(generations, 0, 'A replacement project never inherits a pending consultation');
  lifecycle.scheduleRubric();
  callbacks[3]();
  assert.equal(generations, 1, 'A new project can schedule its own refresh');

  const jobs = [];
  let renders = 0;
  const rubricController = createRubricController({
    getState: () => state,
    save() {
      throw Error('Stale work must not save');
    },
    render() {
      renders++;
    },
    generate() {
      return new Promise((resolve, reject) => jobs.push({ resolve, reject }));
    },
  });
  state.design.revision = 'Draft A';
  const replaced = rubricController.ensure();
  state = freshWorkspace();
  const priorRenders = renders;
  jobs[0].reject(Error('Old project failed'));
  await replaced;
  assert.equal(rubricController.error, '');
  assert.equal(renders, priorRenders, 'A stale failure cannot rerender a replacement project');
  assert.equal(rubricController.pending, false);
  state.design.revision = 'Draft B';
  const edited = rubricController.ensure();
  state.teacher.learningGoal = 'An updated goal';
  jobs[1].reject(Error('Outdated request failed'));
  await edited;
  assert.equal(rubricController.error, '', 'Changed context does not receive an outdated error');
  const current = rubricController.ensure();
  jobs[2].reject(Error('Current service failure'));
  await current;
  assert.equal(rubricController.error, 'Current service failure');
  rubricController.cancel();
  assert.equal(rubricController.error, '', 'Reset clears the previous project’s rubric error');
  const manualRow = {
    name: 'Evidence',
    description: 'Use the case.',
    points: 100,
    ratings: ['Clear evidence.', 'Partial evidence.', 'Missing evidence.'],
  };
  state.creative.rubric.rows = [manualRow];
  const manuallyEdited = rubricController.ensure();
  manualRow.ratings[0] = 'My revised description of strong evidence.';
  jobs[3].resolve([{ ...manualRow, ratings: ['AI replacement', 'Partial', 'Missing'] }]);
  await manuallyEdited;
  assert.equal(
    state.creative.rubric.rows[0],
    manualRow,
    'An in-flight rubric cannot replace manual descriptor edits',
  );
  assert.equal(manualRow.ratings[0], 'My revised description of strong evidence.');
  console.log(
    'PASS: shared cancellation, debounced work ownership, replacement projects and stale rubric failures.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
