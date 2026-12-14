const assert = require('node:assert/strict');

(async () => {
  const { downloadFile } = await import('../../src/shared/download.js');
  const { downloadProjectFile, parseProjectFile } = await import(
    '../../src/features/workspace/project-file.js'
  );
  const { freshWorkspace } = await import('../../src/features/workspace/storage.js');
  const { downloadGuideHTML } = await import('../../src/features/design/guide.js');
  const { downloadRubric, emptyRubric } = await import('../../src/features/workspace/rubric.js');
  const originals = {
    document: global.document,
    setTimeout: global.setTimeout,
    create: URL.createObjectURL,
    revoke: URL.revokeObjectURL,
  };
  const files = [],
    cleanups = [],
    revoked = [];
  let current,
    attached = false,
    failClick = false;
  URL.createObjectURL = (blob) => {
    current = { blob, url: `blob:download-${files.length}` };
    files.push(current);
    return current.url;
  };
  URL.revokeObjectURL = (url) => revoked.push(url);
  global.setTimeout = (callback, delay) => {
    assert.equal(delay, 1000);
    cleanups.push(callback);
  };
  global.document = {
    createElement(tag) {
      assert.equal(tag, 'a');
      return {
        click() {
          assert(attached, 'Downloads are attached for browser compatibility');
          assert(!revoked.includes(this.href), 'URL remains live when the download starts');
          current.filename = this.download;
          if (failClick) throw Error('Download blocked');
        },
        remove() {
          attached = false;
        },
      };
    },
    body: {
      append() {
        attached = true;
      },
    },
  };
  try {
    const state = freshWorkspace();
    state.design.revision = 'Compare two options.';
    downloadProjectFile(state);
    assert.equal(files[0].filename, 'promptcraft-project.json');
    assert.equal(files[0].blob.type, 'application/json');
    assert.equal(
      parseProjectFile(await files[0].blob.text()).design.revision,
      state.design.revision,
    );
    downloadGuideHTML('<!doctype html><title>Guide</title>');
    assert.equal(files[1].filename, 'promptcraft-assignment-guide.html');
    assert.equal(files[1].blob.type, 'text/html;charset=utf-8');
    const rubric = emptyRubric();
    downloadRubric(rubric, 'csv');
    assert.equal(files[2].filename, 'assignment-rubric-canvas.csv');
    assert.equal(files[2].blob.type, 'text/csv;charset=utf-8');
    assert((await files[2].blob.text()).startsWith('"Rubric Name"'));
    downloadRubric(rubric, 'html');
    assert.equal(files[3].filename, 'assignment-rubric.html');
    assert((await files[3].blob.text()).startsWith('<!doctype html>'));
    failClick = true;
    assert.throws(() => downloadFile('content', 'blocked.txt', 'text/plain'), /Download blocked/);
    assert.equal(attached, false, 'Failed downloads remove their temporary link');
    assert.equal(revoked.length, 0, 'Cleanup waits for the browser to read the file');
    assert.equal(
      cleanups.length,
      files.length,
      'Every download schedules cleanup, including failures',
    );
    cleanups.forEach((cleanup) => cleanup());
    assert.deepEqual(
      revoked,
      files.map(({ url }) => url),
    );
  } finally {
    if (originals.document === undefined) delete global.document;
    else global.document = originals.document;
    global.setTimeout = originals.setTimeout;
    URL.createObjectURL = originals.create;
    URL.revokeObjectURL = originals.revoke;
  }
  console.log(
    'PASS: shared project, guide and rubric downloads, file contents, attachment and cleanup after success or failure.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
