const assert = require('node:assert/strict');
module.exports = async ({
  send,
  evaluate,
  waitFor,
  shot,
  key,
  keyboardReach,
  accessibleScreen,
  scenarioMode = false,
}) => {
  const choose = (selector) =>
    evaluate(
      `(()=>{const el=document.querySelector(${JSON.stringify(selector)});const dropdown=el.closest('[data-dropdown]');if(dropdown?.querySelector('.dropdown-panel').hidden)dropdown.querySelector('[data-dropdown-toggle]').click();el.click();})()`,
    );
  if (scenarioMode) {
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/?view=home' });
    await waitFor('document.readyState==="complete"');
    await evaluate('localStorage.clear()');
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/?view=play' });
    await waitFor('!!document.querySelector("[data-action=reveal-board]")');
    const scenes = await evaluate(
      `(async()=>{const {discussionOpening}=await import('/src/features/opening/content.js');return discussionOpening.scenes.map(scene=>({id:scene.id,answer:scene.choice?.options.find(option=>option.correct).id}));})()`,
    );
    for (let index = 0; index < scenes.length; index++) {
      assert(
        await evaluate(
          `document.querySelector('.navigation-progress').textContent.includes('Step ${index + 1} of ${scenes.length}')`,
        ),
        'Story shows the current step',
      );
      if (index === 0) {
        await keyboardReach('[data-action=reveal-board]');
        await key('Enter', 'Enter', 13);
      } else await choose('[data-action=reveal-board]');
      if (scenes[index].answer) {
        await choose('[data-action=reveal-question]');
        await choose('input[value="' + scenes[index].answer + '"]');
        await choose('[data-action=next]');
        await choose('[data-action=next]');
      }
      if (index < scenes.length - 1) await choose('[data-action=next]');
    }
    await choose('[data-action=start-design-studio]');
    await waitFor('!!document.querySelector(".workspace-shell")');
    assert(await evaluate('new URL(location.href).searchParams.get("view")==="scenario"'));
    assert(
      !(await evaluate('!!document.querySelector(".summary-shell,.setup-shell--teacher")')),
      'Opening hands off directly without the retired intake',
    );
  }
  for (const [device, width, height] of [
    ['desktop', 1280, 800],
    ['tablet', 820, 1024],
    ['phone', 390, 844],
    ['small-phone', 320, 568],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/?view=home' });
    await waitFor('document.readyState==="complete"');
    await evaluate(`(async()=>{
      const {freshWorkspace,saveWorkspace}=await import('/src/features/workspace/storage.js');
      const {reviewFingerprint}=await import('/src/features/workspace/review-ai.js');
      localStorage.clear();
      const state=freshWorkspace();
      state.designPanel='revision';
      Object.assign(state.teacher,{directions:'Compare two case studies.',subject:'Introduction to management',learningGoal:'Evaluate competing evidence.',learnerLevel:'First-year students',aiUse:'No student AI use'});
      state.creative.mayaPaused=true; Object.assign(state.creative.rubric,{requested:false,criteria:'Evidence',basis:state.design.revision,rows:[{name:'Evidence',description:'Use the supplied case.',points:100,ratings:['Supports a choice.','Partly supports a choice.','No support.']}]});
      Object.assign(state.design,{sourceDirections:state.teacher.directions,revision:'Compare the evidence, choose a response, and explain your reasoning.',reason:'Make students’ reasoning visible.'});
      state.creative.review={fingerprint:reviewFingerprint(state),feedback:'Which evidence would help students test their decision?',status:'complete',error:'',offeredMaya:'',perspectivesComplete:true};
      ${scenarioMode ? "state.experience='scenario';const {saveScenarioStudio}=await import('/src/features/workspace/scenario-storage.js');saveScenarioStudio(state);" : 'saveWorkspace(state);'}
    })()`);
    await send('Page.navigate', {
      url: 'http://127.0.0.1:8783/?view=' + (scenarioMode ? 'scenario' : 'workspace'),
    });
    await waitFor('!!document.querySelector(".workspace-section-sidebar")');
    if (device === 'desktop') await require('./asset-checks.cjs')(evaluate);
    const sidebar = await evaluate(
      '[...document.querySelectorAll(".workspace-section-sidebar button")].map(el=>el.dataset.designPage)',
    );
    assert.deepEqual(sidebar, [
      'start',
      'subject',
      'ai-use',
      'sharing',
      'intentions',
      'presence',
      'draft',
    ]);
    assert(
      await evaluate(
        `(()=>{const selected=document.querySelector('.workspace-tabs [aria-selected=true]');const picker=document.querySelector('#workspace-section-picker');return getComputedStyle(selected).textDecorationLine.includes('underline') && getComputedStyle(selected).textDecorationColor==='rgb(217, 143, 6)' && picker.getBoundingClientRect().height>=44 && !document.querySelector('details');})()`,
      ),
      'Underlined current stage and one visible section chooser',
    );
    await keyboardReach('.site-menu > [data-dropdown-toggle]');
    await key('Enter', 'Enter', 13);
    await keyboardReach('#site-menu-panel [data-action="open-references"]');
    assert(
      await evaluate(
        `getComputedStyle(document.activeElement).outlineColor==='rgb(246, 241, 231)' && parseFloat(getComputedStyle(document.activeElement).outlineWidth)>=3`,
      ),
      'Help controls have a paper-colored focus ring on their navy background',
    );
    await key('Escape', 'Escape', 27);
    await keyboardReach('[data-workspace-panel=revision]');
    await key('ArrowRight', 'ArrowRight', 39);
    assert(
      await evaluate(
        `document.activeElement.matches('[data-workspace-panel=reason][aria-selected=true]')`,
      ),
      'Stage navigation supports arrow keys and retains focus',
    );
    await key('ArrowLeft', 'ArrowLeft', 37);
    let desktopFooter;
    const sameFooter = async (label) => {
      const bars = await evaluate(
        '[...document.querySelectorAll("#workspace-panel .workspace-action-bar")].map(el=>({...el.getBoundingClientRect().toJSON(),y:el.getBoundingClientRect().y+scrollY}))',
      );
      assert.equal(bars.length, 1, `${label}: one main gold bar`);
      assert(bars[0].height >= 72, `${label}: comfortable action bar`);
      assert(
        await evaluate(
          `(()=>{const bar=document.querySelector('#workspace-panel .workspace-action-bar');const r=bar.getBoundingClientRect();return [...bar.querySelectorAll('button,a')].filter(el=>el.getClientRects().length).every(el=>{const b=el.getBoundingClientRect();return b.left>=r.left && b.right<=r.right+1 && b.top>=r.top && b.bottom<=r.bottom+1;});})()`,
        ),
        `${label}: every footer action is visible`,
      );
      desktopFooter ??= bars[0];
      for (const property of ['bottom'])
        assert(
          Math.abs(bars[0][property] - desktopFooter[property]) < 3,
          `${label}: stable gold bar ${property} (${bars[0][property]} vs ${desktopFooter[property]})`,
        );
    };
    await evaluate(`(() => {
      const fields = document.querySelector('.build-page-fields');
      window.buildInputs = [document.querySelector('#directions'), document.querySelector('#revision')];
      fields.scrollTop = 0;
    })()`);
    await waitFor('document.querySelector("#workspace-section-picker").value === "start"');
    await evaluate(`(() => {
      const fields = document.querySelector('.build-page-fields');
      const middle = fields.querySelector('[data-build-section=sharing]');
      fields.scrollTop += middle.getBoundingClientRect().top - fields.getBoundingClientRect().top;
    })()`);
    await waitFor('document.querySelector("#workspace-section-picker").value === "sharing"');
    assert(
      await evaluate(`document.querySelector('.studio-next button').dataset.designPage === 'intentions' &&
      document.querySelector('.studio-back button').dataset.designPage === 'ai-use'`),
    );
    for (const page of sidebar) {
      await choose(`[data-design-page="${page}"]`);
      if (page === 'ai-use')
        assert(
          await evaluate(
            `!document.querySelector('dialog[open]') && !!document.querySelector('[name=aiUse]')`,
          ),
          'AI-use choices are inline',
        );
      const layout = await evaluate(`(()=>{
        const footer=document.querySelector('.workspace-section-main .workspace-view-actions');
        const panel=document.getElementById('workspace-panel');
        return {width:document.documentElement.scrollWidth,viewport:innerWidth,
          footer:footer.getBoundingClientRect().toJSON(),panel:panel.getBoundingClientRect().toJSON(),
          nav:[...document.querySelectorAll('.workspace-section-sidebar button')].map(el=>({size:parseFloat(getComputedStyle(el).fontSize),height:el.getBoundingClientRect().height})),
          current:document.querySelectorAll('.workspace-section-sidebar [aria-current="page"]').length,
          fields:[...document.querySelectorAll('.build-page-fields input,.build-page-fields textarea,.build-page-fields select')].map(el=>({id:el.id||el.name,width:el.getBoundingClientRect().width}))};
      })()`);
      assert(layout.width <= layout.viewport, `${device}/${page}: no document overflow`);
      assert.equal(layout.current, 1);
      for (const item of layout.nav.filter((item) => item.height > 0))
        assert(
          item.size >= 16 && item.height >= 44,
          `${device}/${page}: readable navigation and targets`,
        );
      {
        assert.equal(
          await evaluate('document.getElementById("workspace-section-picker").value'),
          page,
          'Mobile chooser identifies the current section',
        );
        assert(
          await evaluate(
            'document.getElementById("workspace-section-picker").getBoundingClientRect().height>=44',
          ),
          'Mobile chooser is a comfortable touch target',
        );
        await evaluate(
          `(()=>{const picker=document.getElementById('workspace-section-picker');picker.value=${JSON.stringify(page)};picker.dispatchEvent(new Event('change',{bubbles:true}));})()`,
        );
        assert.equal(
          await evaluate('document.activeElement.id'),
          'workspace-section-picker',
          'Choosing a section retains focus',
        );
      }
      for (const field of layout.fields)
        assert(field.width > 0, `${device}/${page}: visible field ${field.id}`);
      assert(
        Math.abs(layout.footer.bottom - layout.panel.bottom) < 3,
        `${device}/${page}: footer at panel bottom ${JSON.stringify({ footer: layout.footer, panel: layout.panel })}`,
      );
      await sameFooter(`${device}/build/${page}`);
      if (page === 'draft' && width <= 700)
        assert(
          await evaluate(`(() => {
        const editor = document.getElementById('revision').getBoundingClientRect();
        const footer = document.querySelector('.workspace-action-bar').getBoundingClientRect();
        return editor.top < footer.top - 44;
      })()`),
          'The draft starts visibly above the phone footer without scrolling past help text',
        );
      assert(
        await evaluate(
          `document.querySelector('.design-page-heading').contains(document.getElementById('workspace-section-picker'))`,
        ),
        'Section choice shares the Build heading',
      );
      if (width >= 1100) {
        assert(
          await evaluate(`(() => {
          const heading = document.querySelector('.workspace-build-page > .design-page-heading').getBoundingClientRect();
          const picker = document.getElementById('workspace-section-picker').getBoundingClientRect();
          const fields = document.querySelector('.build-page-fields').getBoundingClientRect();
          const footer = document.querySelector('.workspace-action-bar').getBoundingClientRect();
          return heading.height <= 100 && picker.top >= heading.top && picker.bottom <= heading.bottom
            && fields.height >= 0.6 * (footer.bottom - heading.top);
        })()`),
          `${device}/${page}: compact heading reserves most of the task for fields`,
        );
        if (page === 'subject')
          assert(
            await evaluate(`(() => {
          const fields = document.querySelector('.build-page-fields');
          const boxes = ['subject', 'learnerLevel', 'workTime', 'daysAvailable'].map(id => document.getElementById(id).getBoundingClientRect());
          return boxes[1].left >= boxes[0].right && boxes[2].top > boxes[0].bottom
            && boxes[3].bottom <= fields.getBoundingClientRect().bottom + 1;
        })()`),
            'All course fields fit without scrolling at a normal desktop size',
          );
        if (page === 'draft')
          assert(
            await evaluate(`(() => {
          const fields = document.querySelector('.build-page-fields');
          const draft = fields.querySelector('[data-build-section="draft"]');
          const style = getComputedStyle(draft);
          const editor = document.getElementById('revision').getBoundingClientRect();
          const availableWidth = draft.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          return editor.width >= availableWidth - 1 && editor.top < fields.getBoundingClientRect().bottom && editor.height >= 160;
        })()`),
            'The draft uses the available width and height without a second scrollbar',
          );
      }
      if (page === 'ai-use')
        assert(
          await evaluate(
            '(()=>{const requirements=document.querySelector(".workspace-requirements");return requirements.getBoundingClientRect().width>0 && !!requirements.querySelector("[name=aiUse]");})()',
          ),
          `${device}: requirements span both columns`,
        );
      if (page === 'ai-use')
        assert(
          await evaluate(
            `(()=>{const end=Math.max(...[...document.querySelectorAll('.radio-cards label')].map(el=>el.getBoundingClientRect().bottom));return document.querySelector('.studio-rubric-choice').getBoundingClientRect().top>=end;})()`,
          ),
          'Requirements choices and rubric preference never overlap',
        );
      if (page === 'intentions' || page === 'presence') {
        const ids =
          page === 'intentions'
            ? ['creative-core', 'concern']
            : ['instructor-plan', 'open-questions'];
        assert(
          await evaluate(
            `(()=>{const first=document.getElementById(${JSON.stringify(ids[0])}).getBoundingClientRect();const second=document.getElementById(${JSON.stringify(ids[1])}).getBoundingClientRect();return (innerWidth>700 ? second.left>=first.right+16 : second.top>first.bottom) && Math.abs(first.width-second.width)<2;})()`,
          ),
          `${device}/${page}: related answers use columns when space permits and stack on phones`,
        );
      }
      assert(
        await evaluate(
          'getComputedStyle(document.getElementById("design-page-title")).fontFamily.startsWith("Fraunces")',
        ),
        `${device}/${page}: Fraunces task headings`,
      );
      await accessibleScreen(`${device}/${page}`);
      assert(
        await evaluate(`(() => {
        const fields = document.querySelector('.build-page-fields');
        const section = fields.querySelector('[data-build-section="${page}"]');
        return Math.abs(section.getBoundingClientRect().top - fields.getBoundingClientRect().top) < 3 &&
          window.buildInputs.every(input => input.isConnected);
      })()`),
        device + '/' + page + ': navigation scrolls the existing form',
      );
      await shot(`layout-${device}-build-${page}`);
    }
    if (device === 'desktop') {
      await choose('[data-design-page=subject]');
      await evaluate(
        `(()=>{const el=document.getElementById('subject');el.value='Evidence design seminar';el.dispatchEvent(new Event('input',{bubbles:true}));})()`,
      );
      await choose('.studio-next [data-design-page=ai-use]');
      assert(
        await evaluate(
          `!document.querySelector('dialog[open]') && !!document.querySelector('[name=aiUse]')`,
        ),
        'Continue opens the inline requirements task',
      );
      await choose('.studio-back button');
      assert.equal(
        await evaluate('document.getElementById("subject").value'),
        'Evidence design seminar',
        'Back preserves the entered course',
      );
      await choose('[data-design-page=ai-use]');
      await evaluate(`document.querySelectorAll('[name=aiUse]')[1].click()`);
      assert.equal(
        await evaluate('document.getElementById("aiUseDetails").value'),
        'Brainstorming or feedback only; students write their own work.',
        'Changing a legacy AI choice does not retain a contradictory old policy',
      );
      await evaluate(
        `(()=>{const el=document.getElementById('aiUseDetails');el.value+=String.fromCharCode(10)+'Name the tool and verify every claim.';el.dispatchEvent(new Event('input',{bubbles:true}));document.querySelectorAll('[name=aiUse]')[2].click();document.querySelector('[data-rubric-preference]').click();})()`,
      );
      assert.equal(
        await evaluate('document.getElementById("aiUseDetails").value'),
        'AI drafting allowed; students verify claims and revise the output.\nName the tool and verify every claim.',
        'Changing AI choice preserves the educator’s custom instructions',
      );
      await choose('[data-workspace-panel=reason]');
      await choose('[data-review-page=checks]');
      assert(
        await evaluate(`!document.querySelector('dialog[open]')`),
        'Final checks do not reopen the saved rubric over the task',
      );
      await choose('[data-workspace-panel=revision]');
      await choose('[data-design-page=ai-use]');
      assert(
        await evaluate(
          `document.querySelector('[data-rubric-preference]').checked && document.querySelectorAll('[name=aiUse]')[2].checked`,
        ),
        'AI choices and rubric preference survive task navigation',
      );
      await require('./editor-controls-checks.cjs')({ evaluate, choose, scenarioMode });
    }
    await keyboardReach('#workspace-section-picker');
    const focus = await evaluate(
      '(()=>{const style=getComputedStyle(document.activeElement);return {color:style.outlineColor,width:parseFloat(style.outlineWidth)};})()',
    );
    assert.equal(focus.color, 'rgb(30, 45, 89)');
    assert(focus.width >= 3);
    {
      await key('Home', 'Home', 36);
      assert.equal(
        await evaluate('document.getElementById("workspace-section-picker").value'),
        'start',
        'Mobile section navigation works from the keyboard',
      );
    }
    await choose('[data-workspace-panel="reason"]');
    for (const page of ['rationale', 'reasoning', 'rubric', 'checks']) {
      await choose(`[data-review-page="${page}"]`);
      await evaluate(`document.querySelector('[data-guide-close]')?.click();`);
      assert(
        await evaluate('document.documentElement.scrollWidth<=innerWidth'),
        `${device}/${page}: no document overflow`,
      );
      assert.equal(await evaluate('document.querySelectorAll(".review-actions").length'), 1);
      await sameFooter(`${device}/review/${page}`);
      await accessibleScreen(`${device}/review/${page}`);
      await shot(`layout-${device}-review-${page}`);
    }
    await choose('[data-workspace-panel="babbage"]');
    await sameFooter(`${device}/explore`);
    if (width >= 820)
      assert(
        await evaluate('document.documentElement.scrollHeight<=innerHeight+1'),
        `${device}: workspace fits the browser height`,
      );
    await evaluate(
      'document.querySelector(".design-notice").textContent="Add your draft and design reasoning before checking the design."',
    );
    await sameFooter(`${device}/notice-visible`);
    await evaluate('document.querySelector(".design-notice").textContent=""');
    await accessibleScreen(`${device}/explore`);
    await shot(`layout-${device}-explore`);
    await choose('[data-workspace-view="options"]');
    await sameFooter(`${device}/options`);
    await shot(`layout-${device}-options`);
    console.log(
      `${device} PASS: continuous Build form, four Review pages, Explore, keyboard focus, footer placement, rendered contrast. Mocked service only.`,
    );
  }
  await require('./guide-download-checks.cjs')({
    send,
    evaluate,
    waitFor,
    shot,
    key,
    keyboardReach,
    scenarioMode,
  });
};
