const assert = require('node:assert/strict');

(async () => {
  const { freshWorkspace } = await import('../../src/features/workspace/storage.js');
  const { editWorkspaceField } = await import('../../src/features/workspace/editing.js');
  const { editRubric } = await import('../../src/features/workspace/rubric-edit.js');
  const { createProjectFile, parseProjectFile } = await import(
    '../../src/features/workspace/project-file.js'
  );
  const { assignmentContext } = await import('../../src/features/design/babbage-client.js');
  const state = freshWorkspace();
  Object.assign(state.teacher, {
    directions: 'Use the case.',
    learningGoal: 'Justify a decision.',
    learningGoalUnsure: true,
  });
  Object.assign(state.design, {
    sourceDirections: state.teacher.directions,
    revision: 'Compare two options.',
    reason: 'Test a choice.',
  });
  state.finalCheck.approved = true;
  state.babbage.questions = [{ id: 'constraint', text: 'Which constraint?' }];
  state.babbage.answers = { constraint: 'One page.' };
  const answers = structuredClone(state.babbage.answers);
  assert.deepEqual(
    editWorkspaceField(state, {
      scope: 'workspace',
      field: 'creativeCore',
      value: 'Make a consequential choice.',
    }),
    { movedDraft: false, preserveAnswers: true, rerender: false },
  );
  assert.equal(state.finalCheck.approved, false);
  assert.deepEqual(state.babbage.answers, answers);
  assert.equal(state.babbage.context, assignmentContext(state));
  editWorkspaceField(state, {
    scope: 'teacher',
    field: 'learningGoal',
    value: 'Defend a decision with evidence.',
  });
  assert.equal(state.teacher.learningGoalUnsure, false);
  editWorkspaceField(state, { scope: 'teacher', field: 'learningGoalUnsure', value: true });
  assert.equal(
    state.teacher.learningGoalUnsure,
    true,
    'Checkbox edits do not assume a string value',
  );
  state.teacher.aiUse = 'No student AI use\nCite any supplied examples.';
  state.workspace.aiUseChoice = 'No student AI use';
  editWorkspaceField(state, { scope: 'teacher', field: 'aiUse', value: 'Not sure yet' });
  assert.equal(state.teacher.aiUse, 'Not sure yet\nCite any supplied examples.');
  const result = editWorkspaceField(state, {
    scope: 'teacher',
    field: 'directions',
    value: 'Use a different case.',
  });
  assert(result.movedDraft && result.rerender);
  assert.equal(state.design.previousRevision, 'Compare two options.');
  assert.equal(state.design.revision, '');
  const before = JSON.stringify(state);
  assert.equal(
    editWorkspaceField(state, { scope: 'workspace', field: 'unrecognized', value: 'Ignored' }),
    null,
  );
  assert.equal(JSON.stringify(state), before, 'Unknown edits do not mutate the saved project');

  const rubric = state.creative.rubric;
  rubric.criteria = 'Evidence\nReasoning';
  rubric.confirmed = true;
  assert(editRubric(state, { kind: 'criterion', index: 0, value: 'Evidence from the case' }));
  assert.equal(rubric.confirmed, false);
  assert(!editRubric(state, { kind: 'criterion', index: -1, value: 'Invalid' }));
  assert(!editRubric(state, { kind: 'criterion', index: 9, value: 'Invalid' }));
  rubric.rows = [
    {
      name: 'Evidence',
      description: 'Use the case.',
      points: 10,
      ratings: ['Strong', 'Developing', 'Missing'],
    },
    {
      name: 'Reasoning',
      description: 'Explain.',
      points: 6,
      ratings: ['Clear', 'Partial', 'Missing'],
    },
  ];
  assert(editRubric(state, { kind: 'row', index: 0, field: 'points', value: 7 }));
  assert.equal(rubric.total, '13');
  for (const value of [0, -1, NaN, 2.5])
    assert(!editRubric(state, { kind: 'row', index: 0, field: 'points', value }));
  assert.equal(rubric.rows[0].points, 7);
  assert(
    !editRubric(state, { kind: 'row', index: 0, field: 'ratings', rating: 4, value: 'Invalid' }),
  );
  assert(
    editRubric(state, {
      kind: 'row',
      index: 0,
      field: 'ratings',
      rating: 1,
      value: 'Partially explains the evidence.',
    }),
  );
  assert(editRubric(state, { kind: 'remove', index: 1 }));
  assert.equal(rubric.criteria, 'Evidence from the case');
  rubric.criteria = Array.from({ length: 8 }, (_, i) => 'Criterion ' + i).join('\n');
  assert(!editRubric(state, { kind: 'add' }));
  assert.deepEqual(parseProjectFile(createProjectFile(state)).creative.rubric, rubric);
  console.log(
    'PASS: reusable workspace/rubric edits, approval, preserved answers, AI policy details, draft invalidation, bounds and portable saves.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
