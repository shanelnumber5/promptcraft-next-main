const assert = require('node:assert/strict');

(async () => {
  const { mountProjectFiles } = await import('../../src/features/workspace/project-controller.js');
  const { freshWorkspace } = await import('../../src/features/workspace/storage.js');
  const { createProjectFile, MAX_PROJECT_BYTES } = await import(
    '../../src/features/workspace/project-file.js'
  );
  const state = freshWorkspace();
  state.teacher.subject = 'Management';
  const saved = [],
    imported = [],
    prompts = [],
    listeners = {};
  const notice = { textContent: '' };
  let pending = false,
    blocked = false,
    approved = true,
    saveSucceeds = true,
    opened = 0;
  const picker = {
    click() {
      opened++;
    },
  };
  const app = {
    addEventListener(type, handler) {
      listeners[type] = handler;
    },
    querySelector(selector) {
      return selector === '.design-notice' ? notice : picker;
    },
  };
  const files = mountProjectFiles(app, {
    scenario: false,
    getState: () => state,
    isPending: () => pending,
    isBlocked: () => blocked,
    save(project) {
      saved.push(project);
      project.saveNotice = saveSucceeds ? '' : 'Cannot save this project.';
      return saveSucceeds;
    },
    onImported: (project) => imported.push(project),
    confirm(message) {
      prompts.push(message);
      return approved;
    },
  });
  const select = async (file) => {
    const input = { files: file ? [file] : [], value: 'selected.json', matches: () => true };
    await listeners.change({ target: input });
    assert.equal(input.value, '', 'File input resets so the same file can be selected again');
  };
  const file = (project = state) => ({ size: 100, text: async () => createProjectFile(project) });
  pending = true;
  await select(file());
  pending = false;
  blocked = true;
  await select(file());
  files.open();
  assert.equal(opened, 0);
  blocked = false;
  files.open();
  assert.equal(opened, 1);
  assert.equal(prompts.length, 0, 'Blocked imports neither confirm nor replace work');
  await select({
    size: MAX_PROJECT_BYTES + 1,
    text() {
      throw Error('Must reject before reading');
    },
  });
  assert.equal(notice.textContent, 'Project file is too large.');
  await select({ size: 2, text: async () => '{}' });
  assert.match(notice.textContent, /not a supported/);
  await select({
    size: 100,
    text: async () => {
      throw Error('File could not be read.');
    },
  });
  assert.equal(notice.textContent, 'File could not be read.');
  await select(file({ ...state, experience: 'scenario' }));
  assert.match(notice.textContent, /original path: Scenario 1/);
  assert.equal(prompts.length, 0, 'A wrong-route project cannot replace this workspace');
  approved = false;
  await select(file());
  assert.equal(saved.length, 0, 'Cancelling confirmation leaves saved work alone');
  approved = true;
  saveSucceeds = false;
  await select(file());
  assert.equal(imported.length, 0, 'A failed save leaves the active project alone');
  assert.equal(notice.textContent, 'Cannot save this project.');
  saveSucceeds = true;
  await select(file());
  assert.equal(imported.length, 1);
  assert.equal(
    imported[0],
    saved.at(-1),
    'Only the successfully persisted project enters the studio',
  );
  assert.equal(imported[0].teacher.subject, 'Management');
  console.log(
    'PASS: project import guards, size/format/route/read errors, confirmation, save failure and successful replacement. Offline only.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
