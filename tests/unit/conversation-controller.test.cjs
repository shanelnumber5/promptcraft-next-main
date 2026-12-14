const assert = require('node:assert/strict');

(async () => {
  const { freshWorkspace } = await import('../../src/features/workspace/storage.js');
  const { createConversationRevisionController } = await import(
    '../../src/features/workspace/conversation-controller.js'
  );
  function fixture() {
    const state = freshWorkspace();
    state.teacher.directions = 'Use the case.';
    Object.assign(state.design, { revision: 'Compare two options.', reason: 'Use evidence.' });
    Object.assign(state.creative.conversation, { other: 'Keep the deadline and add one detail.' });
    return state;
  }
  const deferred = () => {
    let resolve, reject;
    const promise = new Promise((yes, no) => {
      resolve = yes;
      reject = no;
    });
    return { promise, resolve, reject };
  };
  let state = fixture();
  const ai = { pending: false };
  const requests = [],
    notices = [];
  let saves = 0,
    renders = 0,
    applied = 0;
  const controller = createConversationRevisionController({
    getState: () => state,
    ai,
    save() {
      saves++;
    },
    syncFinalCheck() {},
    render() {
      renders++;
    },
    onApplied() {
      applied++;
    },
    onNotice(message) {
      notices.push(message);
    },
    requestRevision(snapshot, notes, options) {
      const request = { ...deferred(), snapshot, notes, options };
      requests.push(request);
      return request.promise;
    },
  });
  const first = controller.revise();
  await controller.revise();
  assert.equal(requests.length, 1, 'Only one revision can own the session');
  assert.equal(ai.pending, true);
  requests[0].options.onProgress('received');
  assert.equal(ai.stage, 'received');
  const oldProject = state;
  controller.cancel();
  state = fixture();
  const second = controller.revise();
  requests[0].reject(Error('Old service failure'));
  await first;
  assert.equal(ai.pending, true, 'A cancelled failure cannot clear the new request');
  assert.equal(ai.error, '');
  requests[1].resolve({ revision: 'Compare two case details.', reason: 'Use specific evidence.' });
  await second;
  assert.equal(state.design.revision, 'Compare two case details.');
  assert.equal(oldProject.design.revision, 'Compare two options.');
  assert.equal(state.creative.review.manualOnly, true);
  assert.equal(ai.pending, false);
  assert.equal(applied, 1);
  assert(saves >= 3 && renders >= 3);

  state = fixture();
  const changed = controller.revise();
  state.design.revision = 'A new educator edit.';
  requests[2].resolve({ revision: 'Stale rewrite', reason: 'Stale' });
  await changed;
  assert.equal(state.design.revision, 'A new educator edit.');
  assert(notices.at(-1).includes('draft changed'));
  assert.equal(applied, 1);

  state = fixture();
  const replaced = controller.revise();
  state = fixture();
  const renderCount = renders;
  requests[3].options.onProgress('complete');
  requests[3].resolve({ revision: 'Wrong project', reason: 'Stale' });
  await replaced;
  assert.equal(
    renders,
    renderCount,
    'A replaced project receives no stale progress or completion rendering',
  );
  assert.equal(state.design.revision, 'Compare two options.');

  state.workspace.openQuestions = 'x'.repeat(6000);
  await controller.revise();
  assert.equal(requests.length, 4, 'Oversized notes never leave the browser');
  assert(notices.at(-1).includes('Shorten the project notes'));
  console.log(
    'PASS: conversation revision ownership, cancellation/retry, stale progress/errors, project replacement, edited drafts and note limits.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
