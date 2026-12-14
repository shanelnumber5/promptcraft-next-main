const assert = require('node:assert/strict');

module.exports = async ({ send, evaluate, waitFor, shot }) => {
  await send('Page.navigate', { url: 'http://127.0.0.1:8783/?view=home' });
  await waitFor('document.readyState === "complete" && !!document.querySelector("h1")');
  await evaluate(String.raw`(async () => {
    const {freshWorkspace, saveWorkspace} = await import('/src/features/workspace/storage.js');
    const state = freshWorkspace();
    state.designPanel = 'revision';
    state.teacher.directions = 'Use the supplied evidence to compare two options.';
    state.design.sourceDirections = state.teacher.directions;
    state.design.revision = '### A long activity\n\n' + 'Compare the evidence and explain your decision. '.repeat(50) + '\n\nhttps://example.com/' + 'evidence'.repeat(60);
    saveWorkspace(state);
  })()`);
  await send('Page.navigate', { url: 'http://127.0.0.1:8783/?view=workspace&build=draft' });
  await waitFor('!!document.querySelector("[data-assignment-editor]")');
  const saved = await evaluate('localStorage.getItem("promptcraft_assignment_workspace_v1")');
  for (const [name, width, height, scale] of [
    ['desktop', 1280, 800, 1],
    ['phone', 390, 844, 1],
    ['rotated', 844, 390, 1],
    ['small-phone', 320, 568, 1],
    ['zoom-200', 640, 400, 2],
    ['desktop-return', 1280, 800, 1],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: scale,
      mobile: width < 600,
    });
    await evaluate(
      'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))',
    );
    const layout = await evaluate(`(() => {
      const bar = document.querySelector('.workspace-action-bar').getBoundingClientRect();
      const fields = document.querySelector('.design-page-fields').getBoundingClientRect();
      return {width:document.documentElement.scrollWidth, fields:fields.toJSON(), bar:bar.toJSON(),
        controls:[...document.querySelectorAll('.studio-navigation button')].map(button => ({text:button.textContent.trim(),...button.getBoundingClientRect().toJSON()}))};
    })()`);
    assert(layout.width <= width && layout.bar.bottom <= height + 1, name + ': no page overflow');
    assert(
      layout.fields.bottom <= layout.bar.top + 1 && layout.fields.height >= 80,
      name + ': usable content above actions ' + JSON.stringify(layout),
    );
    for (const button of layout.controls)
      assert(
        button.height >= 44 && button.left >= 0 && button.right <= width && button.bottom <= height,
        name + ': reachable ' + button.text,
      );
    assert.equal(
      await evaluate('localStorage.getItem("promptcraft_assignment_workspace_v1")'),
      saved,
      name + ': resizing preserves saved work',
    );
    await shot('resize-' + name);
  }
  // Restore a cached page while a consultation is waiting. Use labeled simulation
  // so the pending request is deterministic and does not depend on a provider.
  await send('Page.navigate', {
    url: 'http://127.0.0.1:8783/?view=workspace&build=draft&mockBabbage=1',
  });
  await waitFor('!!document.querySelector("[data-assignment-editor]")');
  const draftBeforeRestore = await evaluate(
    'document.querySelector("[data-assignment-editor]").textContent',
  );
  assert(
    await evaluate(`(() => {
    const editor = document.querySelector('[data-assignment-editor]');
    editor.focus();
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    return document.querySelector('[data-assignment-editor]') === editor && document.activeElement === editor;
  })()`),
    'An idle cached editor retains its DOM and focus',
  );
  await evaluate(`(() => {
    document.getElementById('site-menu-toggle').click();
    document.querySelector('#site-menu-panel [data-action="compile-activity"]').click();
    if (!document.querySelector('.ai-waiting-dialog[open]')) throw Error('Consultation must start before the cache-restoration check');
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  })()`);
  await waitFor('!document.querySelector(".ai-waiting-dialog[open]")');
  await evaluate('document.querySelector("[data-workspace-panel=revision]").click()');
  await waitFor('!!document.querySelector("[data-assignment-editor]")');
  assert.equal(
    await evaluate('document.querySelector("[data-assignment-editor]").textContent'),
    draftBeforeRestore,
    'Page-cache restoration cancels pending work and preserves the draft',
  );
  await shot('restored-after-page-cache');
  await evaluate(`(async () => {
    const {readWorkspace} = await import('/src/features/workspace/storage.js');
    const {openGuidePreview} = await import('/src/features/design/guide-preview.js');
    openGuidePreview(readWorkspace().state, document.getElementById('app'));
  })()`);
  await waitFor('!!document.querySelector("iframe[data-ready]")');
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
    [844, 390],
    [320, 568],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
    await evaluate('new Promise(resolve => requestAnimationFrame(resolve))');
    assert(
      await evaluate(`(() => {
      const dialog = document.querySelector('.guide-preview'), frame=dialog.querySelector('iframe').getBoundingClientRect();
      return frame.height >= 80 && [...dialog.querySelectorAll('.guide-preview-toolbar button,.guide-preview-actions button')].every(button => {
        const r=button.getBoundingClientRect();return r.height>=44 && r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight;
      });
    })()`),
      width + ': guide survives resizing',
    );
  }
  console.log(
    'PASS: live resizing, rotation, 200% equivalent viewport, long content, saved-work preservation, page-cache lifecycle and guide controls.',
  );
};
