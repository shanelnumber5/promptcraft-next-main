const assert = require('node:assert/strict');

module.exports = async ({ send, evaluate, shot, key, accessibleScreen }) => {
  const navigationChanged = (error) =>
    /navigated or closed|context was destroyed|Cannot find context/i.test(error.message);
  const waitFor = async (expression) => {
    for (let attempt = 0; attempt < 180; attempt++) {
      try {
        if (await evaluate(expression)) return;
      } catch (error) {
        if (!navigationChanged(error)) throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw Error('Timed out: ' + expression);
  };
  const go = async (path, selector) => {
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/' + path });
    await waitFor(
      `document.readyState === 'complete' && !!document.querySelector(${JSON.stringify(selector)})`,
    );
    await evaluate('document.fonts.ready');
  };
  const click = async (selector) => {
    try {
      await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
    } catch (error) {
      if (!navigationChanged(error)) throw error;
    }
  };
  const pointerClick = async (selector) => {
    const point = await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      const rect = el.getBoundingClientRect();
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
      return el.contains(document.elementFromPoint(x,y)) ? {x,y} : null;
    })()`);
    assert(point, 'Pointer can reach ' + selector);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
    for (const type of ['mousePressed', 'mouseReleased'])
      await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  };
  for (const [device, width, height] of [
    ['desktop', 1440, 900],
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
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    await go('index.html', '#about .paper-title');
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 45, y: 120 });
    await waitFor(`getComputedStyle(document.querySelector('header')).visibility === 'visible'`);
    await pointerClick('.utility');
    await waitFor(`!!document.querySelector('.info-dialog[open]')`);
    await pointerClick('#info-tab-play');
    await waitFor(
      `document.querySelector('#info-tab-play').getAttribute('aria-selected') === 'true'`,
    );
    await key('Escape', 'Escape', 27);
    await waitFor(`!document.querySelector('dialog').open`);
    await evaluate(`document.querySelector('#lab').scrollIntoView({behavior:'instant'})`);
    await waitFor(`!document.querySelector('.section-controls').hidden`);
    if (await evaluate(`!!document.querySelector('.nav-toggle').offsetWidth`))
      await pointerClick('.nav-toggle');
    await pointerClick('#sticky-links a[href="#about"]');
    await waitFor(`!!document.querySelector('.info-dialog[open]')`);
    await click('.info-copy .close');
    await waitFor(
      `!document.querySelector('dialog').open && scrollY < 2 && document.activeElement.id === 'main-links'`,
    );
    for (const [section, menu] of [
      ['scenario', 'scenario-menu.html'],
      ['workspace', 'workshop.html'],
    ]) {
      await go(menu + '?mockBabbage=1', 'main h1');
      await waitFor(
        `new URL(document.querySelector('a.brand').href).searchParams.get('mockBabbage') === '1'`,
      );
      await accessibleScreen(device + '-' + section + '-entrance');
      assert.equal(
        await evaluate(`document.querySelector('a.brand').getAttribute('aria-label')`),
        'Return to the painting',
      );
      assert(
        await evaluate(
          `(()=>{const links=[...document.querySelectorAll('main a')];return links.every(link=>{const r=link.getBoundingClientRect();return r.height>=44 && r.left>=0 && r.right<=innerWidth+1;});})()`,
        ),
        'Entrance actions retain touch targets and fit the viewport',
      );
      assert(
        await evaluate(
          `(()=>{const url=new URL(document.querySelector('a.brand').href);return url.searchParams.get('returnToPainting')===${JSON.stringify(section)} && url.hash===${JSON.stringify('#' + section)};})()`,
        ),
        'The logo uses the same return as the bottom action',
      );
      await shot(device + '-' + section + '-entrance');
      await click('a.brand');
      await waitFor(
        `document.querySelector('.flight')?.dataset.cameraMode === 'closed' && !document.body.classList.contains('flying') && !document.querySelector('main').inert`,
      );
      assert(
        await evaluate(
          `document.activeElement === document.querySelector('#${section} .paper-title')`,
        ),
        'Returning restores focus to the originating section',
      );
      await click('#' + section + ' .paper-title');
      await click('[data-open="' + section + '"]');
      await waitFor(`document.activeElement.matches('.flight-menu .scenario-start')`);
      await shot(device + '-' + section + '-panel');
      assert.equal(
        await evaluate(`new URL(location.href).searchParams.get('mockBabbage')`),
        '1',
        'The journey preserves explicit simulation',
      );
      if (section === 'scenario') {
        await waitFor(
          `new URL(document.querySelector('.scenario-start').href).searchParams.get('mockBabbage') === '1'`,
        );
        await click('.scenario-start');
        await waitFor(`!!document.querySelector('.guided-classroom')`);
        assert.equal(await evaluate(`new URL(location.href).searchParams.get('mockBabbage')`), '1');
      } else {
        await click('[data-enter]');
        await waitFor(`!!document.querySelector('.workspace-shell')`);
        assert.equal(await evaluate(`document.querySelector('h1').textContent.trim()`), 'Workshop');
      }
      await shot(device + '-' + section + '-entered');
    }
  }

  // Use the live controller to verify the final-check reference pager and feedback focus.
  await evaluate(`(async()=>{
    const {freshWorkspace,saveWorkspace}=await import('/src/features/workspace/storage.js');
    const state=freshWorkspace(); state.designPanel='reason'; state.babbage.mode='dev';
    Object.assign(state.teacher,{subject:'Management',directions:'Compare schedules.',learningGoal:'Justify a staffing decision.'});
    Object.assign(state.design,{revision:'### First task\\n\\nExplain the evidence.\\n\\n### Second task\\n\\nCompare the two staffing schedules.\\n\\n### Final task\\n\\nDefend your recommendation.',reason:'Students test a decision using evidence.'});
    Object.assign(state.creative.review,{manualOnly:true,perspectivesComplete:true});
    state.creative.mayaPaused=true; saveWorkspace(state);
  })()`);
  await go('studio.html?view=workspace&mockBabbage=1', '.workspace-final-review');
  await click('[data-document-key="checkActivityPage"][data-document-page="1"]');
  assert.equal(
    await evaluate(
      `document.querySelector('[data-document-key="checkActivityPage"][aria-current]').dataset.documentPage`,
    ),
    '1',
  );
  assert(
    await evaluate(
      `document.querySelector('.workspace-check-reference [data-reading-section-content]').textContent.includes('two staffing schedules')`,
    ),
    'Final checks shows the selected activity section',
  );
  assert(
    await evaluate(
      `document.activeElement.matches('[data-document-key="checkActivityPage"][aria-current]')`,
    ),
    'The selected reference section retains keyboard focus',
  );
  await shot('final-checks-selected-section');
  const headerStyle = () =>
    evaluate(
      `(()=>{const header=getComputedStyle(document.querySelector('.app-header')),brand=getComputedStyle(document.querySelector('.brand strong'));return {background:header.backgroundColor,color:brand.color,font:brand.font,fontSize:brand.fontSize};})()`,
    );
  const reviewHeader = await headerStyle();
  await click('[data-workspace-panel="revision"]');
  await waitFor(`!!document.querySelector('.workspace-build-page')`);
  assert.deepEqual(
    await headerStyle(),
    reviewHeader,
    'Build and Review retain the same header and wordmark',
  );
  await evaluate(`(async()=>{
    const {readWorkspace,saveWorkspace}=await import('/src/features/workspace/storage.js');
    const {assignmentContext}=await import('/src/features/design/babbage-client.js');
    const state=readWorkspace().state; state.designPanel='babbage';
    state.babbage.questions=[{id:'question-1',text:'What constraint should students preserve?',field:''}];
    const feedback=Array.from({length:14},(_,i)=>'Consideration '+(i+1)+': Students compare the evidence and explain how it changes their staffing decision.').join('\\n\\n');
    state.babbage.history=[{role:'assistant',content:feedback,display:feedback}];
    state.babbage.context=assignmentContext(state);
    saveWorkspace(state);
  })()`);
  await go('studio.html?view=workspace&mockBabbage=1', '[data-feedback-page="1"]');
  await click('[data-feedback-page="1"]');
  assert(
    await evaluate(
      `document.activeElement.id==='ai-title' && document.querySelector('.feedback-page-count').textContent.startsWith('Part 2')`,
    ),
    'Changing feedback pages focuses the new task heading',
  );
  await shot('feedback-next-page-focus');

  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await go('index.html?info=play&mockBabbage=1', '.info-dialog[open]');
  assert.equal(
    await evaluate(
      `document.querySelector('[data-info-tab="play"]').getAttribute('aria-selected')`,
    ),
    'true',
    'Information bookmarks select How to play',
  );

  for (const tab of ['about', 'play', 'details']) {
    await click('[data-info-tab="' + tab + '"]');
    assert.equal(
      await evaluate("document.querySelectorAll('[data-guide-start]').length"),
      tab === 'play' ? 2 : 0,
    );
    assert.equal(await evaluate('document.activeElement.id'), 'info-title');
    assert(
      await evaluate(
        "document.querySelector('.info-copy .close').getBoundingClientRect().bottom <= innerHeight",
      ),
      'Back to main menu remains visible on desktop',
    );
    assert(
      await evaluate(
        "document.querySelector('.info-description').clientWidth > document.querySelector('.info-pane').clientWidth * .85",
      ),
    );
    if (tab === 'details') {
      assert.equal(
        await evaluate(
          "Array.from(document.querySelectorAll('.info-description h3'), h => h.textContent).join(',')",
        ),
        'Creator,Research,Project status',
      );
      await click('.detail-controls button:nth-child(2)');
      assert.equal(
        await evaluate(
          "document.querySelector('.info-description section:not([hidden]) h3').textContent",
        ),
        'Research',
      );
      await evaluate("document.querySelector('.detail-controls button:nth-child(2)').focus()");
      await key('ArrowRight', 'ArrowRight', 39);
      assert.equal(
        await evaluate(
          "document.querySelector('.info-description section:not([hidden]) h3').textContent",
        ),
        'Project status',
      );
      await click('.detail-controls button:first-child');
    }
    await pointerClick('.info-art');
    assert(await evaluate("!!document.querySelector('.info-art.show-texture')"));
    await waitFor(`(() => {
      const canvas = document.querySelector('.info-texture');
      return canvas.getContext('2d').getImageData(canvas.width/2,canvas.height/2,1,1).data[3] > 240;
    })()`);
    if (tab === 'about') await shot('guide-white-relief');
    await evaluate("document.querySelector('.info-art').focus()");
    await key('Enter', 'Enter', 13);
    await waitFor("document.querySelector('.info-art').getAttribute('aria-pressed') === 'false'");
    await accessibleScreen('painting-information-' + tab);
    await shot('painting-information-' + tab);
  }
  await evaluate(`document.querySelector('[data-info-tab="play"]').focus()`);
  await key('ArrowLeft', 'ArrowLeft', 37);
  assert(
    await evaluate(
      `document.activeElement.id==='info-tab-about' && document.activeElement.getAttribute('aria-selected')==='true'`,
    ),
    'Information tabs retain keyboard navigation',
  );
  await click('[data-info-tab="play"]');
  await click('[data-guide-start="workspace"]');
  await waitFor(`document.activeElement.matches('[data-enter]')`);
  await click('.alternate');
  await waitFor(`!!document.querySelector('.lab-card')`);
  for (const view of ['lab', 'guide']) {
    await go('index.html?mockBabbage=1', '#' + view + ' .paper-title');
    await click('#' + view + ' .paper-title');
    await click('[data-open="' + view + '"]');
    await waitFor(`document.activeElement.matches('.flight-menu .scenario-start')`);
    await click('.scenario-start');
    await waitFor(
      `location.pathname.endsWith('studio.html') && new URL(location.href).searchParams.get('view') === '${view}' && !!document.querySelector('#app h1')`,
    );
    assert.equal(
      await evaluate(`new URL(location.href).searchParams.get('mockBabbage')`),
      '1',
      'Secondary routes preserve explicit simulation',
    );
  }
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  });
  const checkMotion = async (selector) => {
    const sample = `(() => {
      const source = document.querySelector('${selector}');
      const sample = document.createElement('canvas');
      sample.width = 64;
      sample.height = 20;
      sample.getContext('2d').drawImage(source, 0, 0, 64, 40);
      return sample.toDataURL();
    })()`;
    await new Promise((resolve) => setTimeout(resolve, 4000));
    const before = await evaluate(sample);
    await new Promise((resolve) => setTimeout(resolve, 1200));
    assert.notEqual(await evaluate(sample), before, 'Landscape keeps moving behind the menu');
  };
  await go('scenario-menu.html', '.rehearsal-painting canvas');
  await checkMotion('.rehearsal-painting canvas');
  await click('.scenario-start');
  await waitFor(
    `document.querySelector('.rehearsal-painting')?.dataset.cameraMode === 'returning'`,
  );
  await waitFor(`!!document.querySelector('.guided-speech')`);
  await go('index.html?mockBabbage=1', '#scenario .paper-title');
  await click('#scenario .paper-title');
  await click('[data-open="scenario"]');
  await evaluate('window.originalCanvas = document.querySelector(".flight canvas"); true');
  await waitFor('document.activeElement.matches(".flight-menu .scenario-start")');
  const arrival = await evaluate('Number(document.querySelector(".flight").dataset.travel)');
  await waitFor(`Number(document.querySelector(".flight").dataset.travel) > ${arrival + 4}`);
  assert(await evaluate('window.originalCanvas === document.querySelector(".flight canvas")'));
  await shot('cruising-menu');
  await checkMotion('.flight canvas');
  await click('.scenario-start');
  await waitFor(
    `document.querySelector('.flight')?.dataset.cameraMode === 'returning' && Number(document.querySelector('.flight').dataset.travel) > ${arrival + 55}`,
  );
  await shot('scenario-light');
  await waitFor(`!!document.querySelector('.guided-speech')`);
  await waitFor(`(() => {
    const opacity = Number(getComputedStyle(document.documentElement, '::after').opacity);
    return opacity > 0.1 && opacity < 0.9;
  })()`);
  await shot('classroom-reveal');
  await waitFor(`!document.documentElement.dataset.arrival`);
  await go('index.html?mockBabbage=1', '#scenario .paper-title');
  await click('#scenario .paper-title');
  await click('[data-open="scenario"]');
  await waitFor('document.activeElement.matches(".flight-menu .scenario-start")');
  await click('.flight-home');
  await waitFor('!document.body.classList.contains("flying")');
  await go('index.html?mockBabbage=1', '#workspace .paper-title');
  await click('#workspace .paper-title');
  await click('[data-open="workspace"]');
  await waitFor(`document.body.classList.contains('flying')`);
  await key('Escape', 'Escape', 27);
  await waitFor(`!document.body.classList.contains('flying')`);
  const cancelled = await evaluate(
    `({blocked:document.querySelector('main').inert,active:document.activeElement.outerHTML.slice(0,300),flight:document.querySelector('.flight').dataset.cameraMode})`,
  );
  assert(
    await evaluate(
      `!document.querySelector('main').inert && document.activeElement.matches('[data-open="workspace"], #workspace .paper-title')`,
    ),
    'Cancelling a journey restores background and opener focus: ' + JSON.stringify(cancelled),
  );
  await click('[data-open="workspace"]');
  await waitFor(`document.activeElement.matches('[data-enter]')`);
  await click('.flight-home');
  await waitFor(
    `document.querySelector('.flight')?.dataset.cameraMode === 'closed' && !document.body.classList.contains('flying')`,
  );
  assert(
    await evaluate(
      `document.activeElement===document.querySelector('#workspace .paper-title') && !document.querySelector('main').inert`,
    ),
    'Animated return ends at the correct section with restored focus',
  );
  await shot('animated-return-complete');
  for (const section of ['workspace', 'lab', 'guide', 'about']) {
    await go('index.html?mockBabbage=1', '#' + section + ' .paper-title');
    await click('#' + section + ' .paper-title');
    await click('[data-open="' + section + '"]');
    await waitFor(`document.activeElement.matches('.flight-menu .scenario-start')`);
    const distance = await evaluate('Number(document.querySelector(".flight").dataset.travel)');
    await waitFor(`Number(document.querySelector(".flight").dataset.travel) > ${distance + 5}`);
    await shot('route-' + section);
    await click('.scenario-start');
    await waitFor(`document.querySelector('.flight')?.dataset.cameraMode === 'returning'`);
    if (section === 'about') await waitFor(`!!document.querySelector('.info-dialog[open]')`);
    else
      await waitFor(
        `new URL(location.href).searchParams.get('view') === '${section}' && !!document.querySelector('#app') && !document.documentElement.dataset.arrival`,
      );
  }
  console.log(
    'PASS: entrances and reduced-motion journeys at four sizes; animated journey/cancel/return; information topics and keyboard tabs; direct routes; simulation continuity; final-check paging and feedback focus. Mocked services only.',
  );
};
