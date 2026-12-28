const assert = require('node:assert/strict');

module.exports = async ({ send, evaluate, waitFor, shot, key }) => {
  const go = async (path) => {
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/' + path });
    await waitFor('document.readyState === "complete" && !!document.querySelector("main h1")');
    await evaluate('document.fonts.ready');
  };
  const click = async (selector) =>
    evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  for (const [device, width, height] of [
    ['smartboard', 1920, 1080],
    ['phone', 390, 844],
    ['small-phone', 320, 568],
    ['landscape', 844, 390],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
    await go('studio.html?view=workspace&mockBabbage=1');
    await evaluate(`(async()=>{
      const {createAiWaiting}=await import('/src/features/design/ai-waiting.js');
      window.presentationWaiting=createAiWaiting({onCancel(){window.presentationWaiting({pending:false});}});
      window.presentationWaiting({pending:true,stage:'working',intent:'explore'});
    })()`);
    assert(
      await evaluate(
        `(()=>{const r=document.querySelector('.ai-waiting-dialog[open]').getBoundingClientRect();return r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1;})()`,
      ),
      'Loading dialog is fully visible at ' + device,
    );
    await shot(device + '-dialog-waiting');
    await key('Escape', 'Escape', 27);
    await waitFor('!document.querySelector(".ai-waiting-dialog")');
    await evaluate(`(async()=>{
      const {freshWorkspace,saveWorkspace}=await import('/src/features/workspace/storage.js');
      const state=freshWorkspace();state.designPanel='revision';state.babbage.mode='dev';
      state.teacher.directions='Keep my source.';state.teacher.subject='Management';state.teacher.learningGoal='Compare evidence.';
      state.design.revision=Array.from({length:8},(_,i)=>'### Task '+(i+1)+'\\n\\nCompare evidence and explain a staffing decision.').join('\\n\\n');
      saveWorkspace(state);
    })()`);
    await go('studio.html?view=workspace&mockBabbage=1');
    assert.equal(
      await evaluate('document.querySelectorAll("[data-build-section]:not([hidden])").length'),
      1,
    );
    await evaluate('window.editorNode=document.getElementById("revision")');
    for (const id of ['start', 'subject', 'ai-use', 'sharing', 'intentions', 'presence', 'draft']) {
      await evaluate(
        `(()=>{const p=document.getElementById('workspace-section-picker');p.value=${JSON.stringify(id)};p.dispatchEvent(new Event('change',{bubbles:true}));})()`,
      );
      assert.equal(
        await evaluate(
          'document.querySelector("[data-build-section]:not([hidden])").dataset.buildSection',
        ),
        id,
      );
      assert.equal(
        await evaluate('document.querySelectorAll("[data-build-section]:not([hidden])").length'),
        1,
      );
      if (width === 1920)
        assert(
          await evaluate(
            '(()=>{const f=document.querySelector(".build-page-fields");return f.scrollHeight<=f.clientHeight+2;})()',
          ),
          id + ' fits the smartboard',
        );
    }
    assert(
      await evaluate('window.editorNode===document.getElementById("revision")'),
      'Section paging preserves the mounted editor',
    );
    await click('#site-menu-toggle');
    await waitFor(
      'document.querySelector("#site-menu-toggle").getAttribute("aria-expanded")==="true"',
    );
    await click('#site-menu-panel [data-workspace-view="preview"]');
    await waitFor('!!document.querySelector("[data-preview-part]")');
    assert(
      await evaluate(
        'document.querySelector(".workspace-reading-preview").textContent.includes("Task")',
      ),
    );
    await click('[data-document-key="previewDraftPage"][data-document-page="1"]');
    assert(
      await evaluate(
        'document.querySelector("[data-reading-section-content]").textContent.includes("staffing decision")',
      ),
    );
    await click('[data-preview-part="context"]');
    assert(
      await evaluate(
        'document.querySelector(".workspace-draft-context").textContent.includes("Management")',
      ),
    );
    assert.equal(await evaluate('document.querySelector(".workspace-draft-document")'), null);
    await shot(device + '-preview-context');
    await click('[data-workspace-view="work"]');
    await waitFor('!!document.querySelector(".workspace-build-page")');
    assert(
      await evaluate('document.getElementById("revision").textContent.includes("Task 8")'),
      'Reading leaves the full authored draft intact',
    );
    await go('studio.html?view=lab');
    assert.equal(
      await evaluate('document.querySelectorAll(".lab-card").length'),
      width < 700 ? 1 : 2,
    );
    await click('[data-lab-page]:last-child');
    assert(await evaluate('location.search.includes("page=1")'));
    await shot(device + '-lab-page-2');
    await click('.lab-card a');
    await waitFor('!!document.querySelector(".lab-detail")');
    await click('.lab-detail-parts a[href*="part=steps"]');
    await waitFor('!!document.querySelector(".lab-phases")');
    await shot(device + '-idea-steps');
    await click('.lab-footer a[href*="view=lab"]');
    await waitFor('!!document.getElementById("idea-search")');
    assert(
      await evaluate('location.search.includes("page=1")'),
      'Returning retains the catalog page',
    );
    await click('#site-menu-toggle');
    await key('Escape', 'Escape', 27);
    assert(await evaluate('document.activeElement.id==="site-menu-toggle"'));
    console.log(
      device +
        ' PASS: single Build section, editor continuity, paged preview/context, catalog/detail return and menu focus.',
    );
  }
};
