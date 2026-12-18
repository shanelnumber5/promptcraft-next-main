const assert = require('node:assert/strict');
module.exports = async ({ send, evaluate, waitFor, shot, key }) => {
  await send('Emulation.setDeviceMetricsOverride', {
    width: 960,
    height: 1440,
    deviceScaleFactor: 0.55,
    mobile: false,
  });
  const go = async (view, selector) => {
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/studio.html?view=' + view });
    await waitFor('!!document.querySelector(' + JSON.stringify(selector) + ')');
    await evaluate('document.fonts.ready');
  };
  await go('play&story=1', '.guided-speech');
  assert(await evaluate('document.querySelectorAll(".story-actions button").length === 2'));
  await shot('surface-menu');
  await evaluate('document.querySelector(".story-actions [data-action=open-references]").click()');
  await waitFor('!!document.querySelector("dialog[open], [role=dialog]")');
  await key('Escape', 'Escape', 27);
  const checkGuidedMenu = async () => {
    assert(
      await evaluate(`(() => {
      const panel = document.querySelector('#site-menu-panel');
      return ![...panel.querySelectorAll('a')].some(link => link.offsetWidth) &&
        panel.querySelector('[data-action="open-references"]').offsetWidth > 0;
    })()`),
    );
  };
  for (const [device, width, height] of [
    ['desktop', 1440, 900],
    ['phone', 320, 568],
    ['surface', 960, 1440],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: width < 600 ? 1 : 0.55,
      mobile: width < 600,
    });
    for (const [index, stage] of [
      [0, 'board'],
      [3, 'board'],
      [5, 'board'],
      [6, 'dialogue'],
      [2, 'question'],
      [4, 'question'],
    ]) {
      await evaluate(`(async()=>{
      const {discussionOpening}=await import('/src/features/opening/content.js');
      const {renderScene}=await import('/src/features/opening/screen.js');
      const scene=discussionOpening.scenes[${index}];
      const answers=${index}===4 ? {[scene.id]:scene.choice.options.find(o=>o.correct).id} : {};
      document.querySelector('#app').innerHTML=renderScene(discussionOpening,scene,{storyStage:'${stage}',answers},${index});
    })()`);
      assert(
        await evaluate(
          `[...document.querySelectorAll('.guided-board-content,.guided-backdrop')].every(el=>el.scrollWidth<=el.clientWidth+1)`,
        ),
        device + ' ' + index + ' fits horizontally',
      );
      await evaluate(
        'Promise.all([...document.querySelectorAll(".guided-stage img")].map(image => image.decode()))',
      );
      await shot(device + '-' + stage + '-' + index);
    }
  }
  await evaluate(`(async()=>{
    const {freshWorkspace}=await import('/src/features/workspace/storage.js');
    const {saveScenarioStudio}=await import('/src/features/workspace/scenario-storage.js');
    const state=freshWorkspace();
    state.experience='scenario';
    saveScenarioStudio(state);
  })()`);
  await go('scenario', '.partner-card--welcome');
  for (const [name, width, height] of [
    ['desktop', 1440, 800],
    ['phone', 320, 568],
    ['landscape', 844, 390],
    ['surface', 960, 1440],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: width < 600 ? 1 : 0.55,
      mobile: width < 600,
    });
    await evaluate('document.fonts.ready');
    assert(
      await evaluate(`(() => {
      const button = document.querySelector('.explore-note [data-action="edit-context"]');
      const bounds = button.getBoundingClientRect();
      if (!bounds.height) throw new Error('Missing starting action');
      return document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)?.closest('button') === button;
    })()`),
      name + ' starting button is reachable',
    );
    await shot(name + '-explore');
    await evaluate(`(() => {
      window.welcomeNote = document.querySelector('.explore-note');
      document.querySelector('#workspace-tab-revision').click();
    })()`);
    await waitFor(`(() => {
      const fields = document.querySelector('.build-page-fields');
      return fields.dataset.buildPage === 'start' &&
        Math.abs(fields.querySelector('.build-section').getBoundingClientRect().top - fields.getBoundingClientRect().top) < 2;
    })()`);
    await shot(name + '-inline-build');
    if (name === 'desktop') {
      const field = "document.querySelector('.build-section textarea')";
      const bounds = await evaluate(field + '.getBoundingClientRect().toJSON()');
      await send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: bounds.x + 12,
        y: bounds.y + 12,
      });
      const paper = "getComputedStyle(document.querySelector('.build-section'), '::before')";
      await waitFor(
        `new DOMMatrixReadOnly(${paper}.transform === 'none' ? undefined : ${paper}.transform).m42 < -3`,
      );
      await waitFor(paper + ".getPropertyValue('--paper-strength') === '1'");
      const outline = await evaluate(paper + '.clipPath');
      await waitFor(paper + '.clipPath !== ' + JSON.stringify(outline));
      assert.deepStrictEqual(await evaluate(field + '.getBoundingClientRect().toJSON()'), bounds);
      const transform =
        "getComputedStyle(document.querySelector('.workspace-build-page'), '::before').transform";
      await waitFor(`(() => {
        const offset = -new DOMMatrixReadOnly(${transform}).m42;
        return offset > 0 && offset < document.querySelector('.build-page-fields').scrollTop;
      })()`);
      await send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
      });
      await waitFor(`${transform} === 'none'`);
      await waitFor(paper + ".transform === 'none'");
      await send('Emulation.setEmulatedMedia', { features: [] });
    }
    assert(
      await evaluate(
        'window.welcomeNote.isConnected && document.querySelector(".build-page-fields").scrollTop > 0',
      ),
    );
    await evaluate('document.querySelector("#workspace-tab-babbage").click()');
    await waitFor('document.querySelector(".build-page-fields").scrollTop === 0');
  }
  await evaluate('document.querySelector("#site-menu-toggle").click()');
  await checkGuidedMenu();
  await evaluate('document.querySelector("[data-site-project-tools]").click()');
  await waitFor('!!document.querySelector(".workspace-project-menu")');
  for (const [name, width, height] of [
    ['desktop', 1440, 800],
    ['phone', 320, 568],
    ['landscape', 844, 390],
    ['surface', 960, 1440],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: width < 600 ? 1 : 0.55,
      mobile: width < 600,
    });
    await shot(name + '-project-tools');
  }
  await evaluate('document.querySelector("[data-action=reset-workspace]").click()');
  await waitFor('!!document.querySelector(".restart-dialog[open]")');
  await key('Escape', 'Escape', 27);
  await waitFor('!document.querySelector(".restart-dialog")');
  await evaluate('document.querySelector(".studio-back button").click()');
  await waitFor('!!document.querySelector(".explore-note [data-action=edit-context]")');
  await evaluate('document.querySelector(".explore-note [data-action=edit-context]").click()');
  await waitFor(
    'document.querySelector(".build-page-fields").scrollTop > 0 && document.querySelector("#workspace-tab-revision").ariaSelected === "true"',
  );
  await waitFor(`Math.abs(document.querySelector('.build-section').getBoundingClientRect().top -
    document.querySelector('.build-page-fields').getBoundingClientRect().top) < 2`);
  await evaluate(`(() => {
    const input = document.querySelector('#assignment-title');
    input.value = 'Example activity';
    input.dispatchEvent(new Event('input', { bubbles:true }));
    window.originalTitle = input;
    document.querySelector('.build-page-fields').scrollTop = 0;
  })()`);
  await waitFor('document.querySelector("#workspace-tab-babbage").ariaSelected === "true"');
  await evaluate(`(() => {
    const fields = document.querySelector('.build-page-fields');
    fields.scrollTop = fields.scrollHeight;
  })()`);
  await waitFor('document.querySelector("#workspace-tab-revision").ariaSelected === "true"');
  assert(
    await evaluate(`window.originalTitle.isConnected &&
    window.originalTitle.value === 'Example activity' &&
    document.querySelector('#workspace-section-picker').value === 'draft'`),
  );
};
