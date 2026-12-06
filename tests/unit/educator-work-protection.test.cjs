const assert = require('node:assert/strict');

(async () => {
  const { freshWorkspace, saveWorkspace, readWorkspace, WORKSPACE_KEY, resumePath } = await import(
    '../../src/features/workspace/storage.js'
  );
  const { mountWorkspace } = await import('../../src/features/workspace/controller.js');
  const { saveScenarioStudio, readScenarioStudio, resetScenarioStudio, SCENARIO_STUDIO_KEY } =
    await import('../../src/features/workspace/scenario-storage.js');
  const { loadState, saveState, STORAGE_KEY } = await import('../../src/app/storage.js');
  const { discussionOpening } = await import('../../src/features/opening/content.js');
  const { createProjectFile, parseProjectFile } = await import(
    '../../src/features/workspace/project-file.js'
  );
  const { mountCourseGuide } = await import('../../src/features/entry/guide-screen.js');
  const { developmentSamplesEnabled } = await import(
    '../../src/features/workspace/development-samples.js'
  );
  const store = () => {
    const records = new Map();
    return {
      records,
      getItem: (key) => records.get(key) ?? null,
      setItem: (key, value) => records.set(key, value),
      removeItem: (key) => records.delete(key),
    };
  };
  const project = () => {
    const state = freshWorkspace();
    state.designPanel = 'revision';
    Object.assign(state.teacher, {
      subject: 'Educator course',
      directions: 'Educator starting directions',
      learningGoal: 'Preserve this educator goal.',
      aiUse: 'No student AI',
    });
    Object.assign(state.design, {
      sourceDirections: state.teacher.directions,
      revision: 'Educator authored draft',
      reason: 'Educator authored rationale',
    });
    state.workspace.creativeCore = 'Educator creative intention';
    return state;
  };

  // Drive the real mounted input/change/click handlers with a minimal DOM host.
  // The render hook simulates the synchronous blur/change which caused reentry.
  function mounted({
    hostname = 'localhost',
    development = false,
    scenario = false,
    damaged = false,
    legacyMismatch = false,
    initialPanel = 'revision',
  } = {}) {
    const storage = store();
    if (scenario) {
      const state = project();
      state.experience = 'scenario';
      saveScenarioStudio(state, storage);
      if (damaged) storage.setItem(SCENARIO_STUDIO_KEY, '{broken');
      if (legacyMismatch) {
        const legacy = JSON.parse(storage.getItem(SCENARIO_STUDIO_KEY));
        delete legacy.scenarioSaveVersion;
        storage.setItem(SCENARIO_STUDIO_KEY, JSON.stringify(legacy));
        const main = JSON.parse(storage.getItem(STORAGE_KEY));
        main.teacher.subject = 'Uncommitted later subject';
        storage.setItem(STORAGE_KEY, JSON.stringify(main));
      }
    } else {
      const state = project();
      state.designPanel = initialPanel;
      saveWorkspace(state, storage);
    }
    const handlers = new Map();
    const dispatch = (kind, target) =>
      Promise.all(
        (handlers.get(kind) || []).map((handler) => handler({ target, preventDefault() {} })),
      );
    let confirmations = 0,
      consent = true,
      focusCount = 0,
      renderHook = null,
      fileClicks = 0;
    let downloads = 0;
    const picker = {
      value: 'test',
      focus() {
        focusCount++;
        global.document.activeElement = picker;
      },
    };
    const fileInput = {
      dataset: {},
      value: '',
      files: [],
      matches: (selector) => selector === '[data-project-file-input]',
      click() {
        fileClicks++;
      },
    };
    const notice = { textContent: '' };
    const projectTools = {
      dataset: {},
      setAttribute() {},
      addEventListener(kind, callback) {
        this[kind] = callback;
      },
    };
    let html = '';
    const app = {
      ownerDocument: {},
      get innerHTML() {
        return html;
      },
      set innerHTML(value) {
        html = value;
        renderHook?.();
      },
      addEventListener(kind, callback) {
        handlers.set(kind, [...(handlers.get(kind) || []), callback]);
      },
      querySelectorAll: () => [],
      querySelector: (selector) =>
        selector === '[data-development-sample]'
          ? picker
          : selector === '[data-project-file-input]'
            ? fileInput
            : ['.design-notice', '.save-notice'].includes(selector)
              ? notice
              : null,
    };
    global.window = {
      localStorage: storage,
      location: { hostname, href: `http://${hostname}/?view=workspace` },
      addEventListener() {},
      removeEventListener() {},
      scrollTo() {},
      confirm() {
        confirmations++;
        return consent;
      },
    };
    global.document = {
      body: { append() {} },
      activeElement: null,
      getElementById: () => null,
      querySelector: (selector) => (selector === '[data-site-project-tools]' ? projectTools : null),
      addEventListener() {},
      createElement(tag) {
        assert.equal(tag, 'a');
        return {
          click() {
            downloads++;
          },
          remove() {},
        };
      },
    };
    const params = new URLSearchParams('mockBabbage=1' + (development ? '&devSamples=1' : ''));
    mountWorkspace(app, params, { scenario });
    const field = (name, value) => ({
      name,
      value,
      dataset: {},
      isConnected: true,
      type: 'text',
      matches: () => false,
      closest: (selector) => (selector === '[data-setup-form]' ? {} : null),
    });
    const loadTarget = {
      closest: (selector) =>
        selector === '[data-action]' ? { dataset: { action: 'load-development-sample' } } : null,
    };
    return {
      storage,
      app,
      picker,
      projectTools,
      field,
      dispatch,
      load: () => dispatch('click', loadTarget),
      openBackup: () =>
        dispatch('click', {
          closest: (selector) =>
            selector === '[data-action]' ? { dataset: { action: 'open-project-file' } } : null,
        }),
      downloadRecovery: () =>
        dispatch('click', {
          closest: (selector) =>
            selector === '[data-action]' ? { dataset: { action: 'save-project-file' } } : null,
        }),
      importBackup(text) {
        fileInput.files = [{ size: Buffer.byteLength(text), text: async () => text }];
        return dispatch('change', fileInput);
      },
      state: () => readWorkspace(storage).state,
      get confirmations() {
        return confirmations;
      },
      get focusCount() {
        return focusCount;
      },
      get fileClicks() {
        return fileClicks;
      },
      get downloads() {
        return downloads;
      },
      set consent(value) {
        consent = value;
      },
      set renderHook(value) {
        renderHook = value;
      },
    };
  }
  const original = { window: global.window, document: global.document, fetch: global.fetch };
  global.fetch = async () => ({ ok: true, json: async () => ({ configured: false }) });
  try {
    for (const hostname of ['localhost', '127.0.0.1', '[::1]'])
      assert(developmentSamplesEnabled(new URLSearchParams('devSamples=1'), hostname));
    for (const hostname of [
      'promptcraft-discussion.netlify.app',
      'deploy-preview-1--promptcraft-discussion.netlify.app',
      'localhost.example.test',
    ])
      assert(!developmentSamplesEnabled(new URLSearchParams('devSamples=1'), hostname));

    for (const settings of [
      {},
      { development: true },
      { hostname: 'example.test', development: true },
    ]) {
      const host = mounted(settings);
      for (const name of ['subject', 'directions']) {
        for (const keyword of ['test', 'good', 'bad', 'joke', 'dev']) {
          const control = host.field(name, keyword);
          await host.dispatch('input', control);
          await host.dispatch('change', control);
          const state = host.state();
          assert.equal(
            state.teacher[name],
            keyword,
            'Keyword input remains ordinary educator text',
          );
          assert.equal(state.teacher.learningGoal, 'Preserve this educator goal.');
          assert.equal(state.workspace.creativeCore, 'Educator creative intention');
          assert(!state.teacher.directions.includes('staffing case'));
        }
      }
    }
    for (const settings of [{}, { hostname: 'example.test', development: true }]) {
      const host = mounted(settings),
        before = host.storage.getItem(WORKSPACE_KEY);
      host.projectTools.click();
      assert(!host.app.innerHTML.includes('data-development-sample'));
      await host.load();
      assert.equal(
        host.storage.getItem(WORKSPACE_KEY),
        before,
        'Forged sample actions cannot bypass the development gate',
      );
      assert.equal(host.confirmations, 0);
    }
    const host = mounted({ development: true });
    host.projectTools.click();
    assert(host.app.innerHTML.includes('data-action="load-development-sample"'));
    const before = host.storage.getItem(WORKSPACE_KEY);
    host.consent = false;
    await host.load();
    assert.equal(
      host.storage.getItem(WORKSPACE_KEY),
      before,
      'Declining replacement preserves the saved project',
    );
    host.consent = true;
    host.picker.value = 'unknown';
    await host.load();
    assert.equal(host.storage.getItem(WORKSPACE_KEY), before, 'Unknown samples never replace work');
    host.picker.value = 'test';
    let reentered = false;
    host.renderHook = () => {
      if (reentered) return;
      reentered = true;
      void host.dispatch('change', host.field('subject', 'bad'));
      void host.load();
    };
    await host.load();
    assert.equal(host.state().teacher.subject, 'Office Management & Supervision');
    assert.equal(host.state().design.previousRevision, 'Educator authored draft');
    assert.equal(host.focusCount, 1, 'Sample replacement restores focus to the development picker');
    assert.equal(host.confirmations, 2, 'Reentrant events cannot start another replacement');
    const detached = host.field('subject', 'Detached field');
    detached.isConnected = false;
    await host.dispatch('change', detached);
    assert.equal(host.state().teacher.subject, 'Office Management & Supervision');
    host.renderHook = () => {
      throw Error('Simulated render failure');
    };
    await assert.rejects(host.load(), /Simulated render failure/);
    host.renderHook = null;
    host.picker.value = 'bad';
    await host.load();
    assert(
      host.state().design.revision.includes('1,200 words'),
      'The finally guard permits a later explicit sample after failure',
    );
    await new Promise(setImmediate);
    const exploreHost = mounted({ development: true, initialPanel: 'babbage' });
    exploreHost.projectTools.click();
    await exploreHost.load();
    await new Promise(setImmediate);
    assert.equal(
      global.document.activeElement,
      exploreHost.picker,
      'A completed connection check preserves the sample picker focus after rerender',
    );
    assert(exploreHost.focusCount >= 2);

    const recovery = mounted({ scenario: true, damaged: true });
    assert(recovery.app.innerHTML.includes('Open project backup'));
    const damagedBytes = [...recovery.storage.records.entries()];
    await recovery.dispatch('input', recovery.field('subject', 'Must not overwrite corruption'));
    assert.deepEqual([...recovery.storage.records.entries()], damagedBytes);
    await recovery.openBackup();
    assert.equal(recovery.fileClicks, 1, 'The error screen can open the existing backup importer');
    const replacement = project();
    replacement.experience = 'scenario';
    replacement.teacher.subject = 'Restored from backup';
    recovery.consent = false;
    await recovery.importBackup(createProjectFile(replacement));
    assert.deepEqual(
      [...recovery.storage.records.entries()],
      damagedBytes,
      'Declining backup replacement preserves damaged records',
    );
    recovery.consent = true;
    await recovery.importBackup(createProjectFile(replacement));
    assert.equal(
      readScenarioStudio(recovery.storage).state.teacher.subject,
      'Restored from backup',
    );
    assert(!readScenarioStudio(recovery.storage).error);

    const oldMismatch = mounted({ scenario: true, legacyMismatch: true });
    assert(oldMismatch.app.innerHTML.includes('Download saved project for recovery'));
    const mismatchedBytes = [...oldMismatch.storage.records.entries()];
    assert(readScenarioStudio(oldMismatch.storage).error.includes('records disagree'));
    await oldMismatch.dispatch('input', oldMismatch.field('subject', 'Do not autosave'));
    await oldMismatch.downloadRecovery();
    assert.equal(
      oldMismatch.downloads,
      1,
      'A complete legacy snapshot is downloadable without resetting or overwriting either record',
    );
    assert.deepEqual([...oldMismatch.storage.records.entries()], mismatchedBytes);
    const recoveredLegacy = parseProjectFile(
      createProjectFile(readScenarioStudio(oldMismatch.storage).state),
    );
    assert.equal(recoveredLegacy.teacher.subject, 'Educator course');
    assert.equal(recoveredLegacy.workspace.creativeCore, 'Educator creative intention');
  } finally {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete global[key];
      else global[key] = value;
    }
  }

  const state = project();
  state.experience = 'scenario';
  state.workspace.instructorPlan = 'Original instructor plan';
  const storage = store();
  storage.setItem(WORKSPACE_KEY, 'independent workspace');
  assert(saveScenarioStudio(state, storage));
  const previous = [...storage.records.entries()];
  state.teacher.subject = 'New educator subject';
  state.workspace.creativeCore = 'New creative core';
  state.workspace.instructorPlan = 'New instructor plan';
  const firstWriteFails = {
    ...storage,
    setItem() {
      throw Error('quota');
    },
  };
  assert(!saveScenarioStudio(state, firstWriteFails));
  assert.deepEqual(
    [...storage.records.entries()],
    previous,
    'Failure before the atomic commit leaves both previous records untouched',
  );
  const mirrorFails = {
    ...storage,
    setItem(key, value) {
      if (key === STORAGE_KEY) throw Error('compatibility write failed');
      storage.setItem(key, value);
    },
  };
  assert(!saveScenarioStudio(state, mirrorFails));
  assert(state.saveNotice.includes('backup'));
  const recovered = readScenarioStudio(storage);
  assert(!recovered.error && !recovered.needsIntro);
  assert.equal(recovered.state.teacher.subject, state.teacher.subject);
  assert.equal(recovered.state.workspace.creativeCore, state.workspace.creativeCore);
  assert.equal(recovered.state.workspace.instructorPlan, state.workspace.instructorPlan);
  assert(recovered.state.saveNotice.includes('recovered'));
  assert.equal(
    loadState(discussionOpening, storage).teacher.subject,
    state.teacher.subject,
    'Opening/replay reads the committed snapshot, not a stale mirror',
  );
  assert.equal(resumePath(storage), 'play');
  const savedDocument = global.document;
  global.document = { getElementById: () => null };
  try {
    const app = {
      innerHTML: '',
      querySelector: () => ({ addEventListener() {} }),
      querySelectorAll: () => [],
      addEventListener() {},
    };
    mountCourseGuide(app, storage);
    assert(
      app.innerHTML.includes('New educator subject'),
      'Guide library uses the same recovered generation',
    );
  } finally {
    global.document = savedDocument;
  }
  const backup = parseProjectFile(createProjectFile(recovered.state));
  assert.equal(backup.experience, 'scenario');
  assert.equal(backup.workspace.creativeCore, 'New creative core');
  assert(saveScenarioStudio(recovered.state, storage));
  assert.equal(
    readScenarioStudio(storage).state.saveNotice,
    '',
    'A successful retry repairs the compatibility copy and clears recovery status',
  );
  assert.equal(storage.getItem(WORKSPACE_KEY), 'independent workspace');
  assert(!Object.hasOwn(JSON.parse(storage.getItem(STORAGE_KEY)), 'workspace'));

  // Existing unmarked saves and portable backups retain their original format.
  const legacy = store();
  saveState(state, legacy);
  const oldRecord = JSON.parse(createProjectFile(state)).project;
  legacy.setItem(SCENARIO_STUDIO_KEY, JSON.stringify(oldRecord));
  const legacyBytes = [...legacy.records.entries()];
  assert.equal(
    readScenarioStudio(legacy).state.workspace.creativeCore,
    state.workspace.creativeCore,
  );
  assert.deepEqual(
    [...legacy.records.entries()],
    legacyBytes,
    'Reading a legacy save never migrates or overwrites it',
  );
  assert(saveScenarioStudio(readScenarioStudio(legacy).state, legacy));
  assert.equal(JSON.parse(legacy.getItem(SCENARIO_STUDIO_KEY)).scenarioSaveVersion, 1);
  assert.equal(
    parseProjectFile(createProjectFile(state)).workspace.creativeCore,
    state.workspace.creativeCore,
  );
  // Older builds could already have left a mixed pair. Preserve both originals
  // and expose only the independently valid complete Studio record for recovery.
  delete oldRecord.scenarioSaveVersion;
  legacy.setItem(SCENARIO_STUDIO_KEY, JSON.stringify(oldRecord));
  const laterMain = JSON.parse(legacy.getItem(STORAGE_KEY));
  laterMain.teacher.subject = 'Later subject from a torn legacy save';
  legacy.setItem(STORAGE_KEY, JSON.stringify(laterMain));
  const mixedBytes = [...legacy.records.entries()];
  const mixed = readScenarioStudio(legacy);
  assert(mixed.error.includes('records disagree') && mixed.recoveryAvailable);
  assert.equal(mixed.state.teacher.subject, state.teacher.subject);
  assert.equal(mixed.state.workspace.creativeCore, state.workspace.creativeCore);
  assert.deepEqual([...legacy.records.entries()], mixedBytes);
  assert(
    !resetScenarioStudio({
      ...legacy,
      removeItem(key) {
        if (key === SCENARIO_STUDIO_KEY) throw Error('blocked reset');
        legacy.removeItem(key);
      },
    }),
  );
  assert.deepEqual(
    [...legacy.records.entries()].sort(),
    mixedBytes.sort(),
    'A failed legacy reset restores the original opening record when storage permits',
  );

  const committedRecord = JSON.parse(storage.getItem(SCENARIO_STUDIO_KEY));
  for (const damaged of [
    '{broken',
    JSON.stringify({ ...committedRecord, scenarioSaveVersion: 999 }),
    JSON.stringify({
      ...committedRecord,
      state: { ...committedRecord.state, contentVersion: 999 },
    }),
    JSON.stringify({ ...committedRecord, state: {} }),
    JSON.stringify({
      ...committedRecord,
      creative: { ...committedRecord.creative, directions: ['damaged'] },
    }),
  ]) {
    const records = store();
    records.setItem(STORAGE_KEY, storage.getItem(STORAGE_KEY));
    records.setItem(SCENARIO_STUDIO_KEY, damaged);
    const before = [...records.records.entries()];
    assert(readScenarioStudio(records).error.includes('not been overwritten'));
    assert.deepEqual([...records.records.entries()], before);
  }
  storage.removeItem(STORAGE_KEY);
  assert.equal(
    readScenarioStudio(storage).state.workspace.creativeCore,
    'New creative core',
    'A missing compatibility copy cannot strand the complete saved project',
  );
  const blockedReset = {
    ...storage,
    removeItem(key) {
      if (key === SCENARIO_STUDIO_KEY) throw Error('blocked');
      storage.removeItem(key);
    },
  };
  assert(!resetScenarioStudio(blockedReset));
  assert.equal(readScenarioStudio(storage).state.workspace.creativeCore, 'New creative core');
  assert(resetScenarioStudio(storage));
  assert(!storage.records.has(STORAGE_KEY) && !storage.records.has(SCENARIO_STUDIO_KEY));
  assert.equal(storage.getItem(WORKSPACE_KEY), 'independent workspace');
  const firstSave = store();
  assert(
    !saveScenarioStudio(state, {
      ...firstSave,
      setItem(key, value) {
        if (key === STORAGE_KEY) throw Error('mirror failed');
        firstSave.setItem(key, value);
      },
    }),
  );
  assert.equal(
    readScenarioStudio(firstSave).state.teacher.subject,
    state.teacher.subject,
    'Even a first-ever interrupted save has a complete recoverable snapshot',
  );
  firstSave.setItem(STORAGE_KEY, '{broken compatibility copy');
  assert.equal(
    readScenarioStudio(firstSave).state.workspace.creativeCore,
    state.workspace.creativeCore,
    'A damaged mirror never replaces a valid snapshot',
  );
  console.log(
    'PASS: explicit local development samples, ordinary keyword input, confirmation, reentry/focus recovery, atomic Scenario snapshots, failed-write recovery, compatible readers, backups and reset isolation. Offline only.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
