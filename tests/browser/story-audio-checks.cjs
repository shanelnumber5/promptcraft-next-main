const assert = require('node:assert/strict');
module.exports = async ({
  send,
  evaluate,
  waitFor,
  shot,
  key,
  keyboardReach,
  accessibleScreen,
}) => {
  const waitForPage = async (condition) => {
    try {
      await waitFor(condition);
    } catch (error) {
      // Chrome can discard the previous document while polling during navigation.
      if (!/Inspected target navigated|Execution context was destroyed/.test(error.message))
        throw error;
      await waitFor(condition);
    }
  };
  const go = async (view) => {
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/?view=' + view });
    await waitForPage(
      'document.readyState==="complete" && !!document.querySelector("#scenario .paper-title")',
    );
  };
  await go('home');
  const nativeAudio = await evaluate(
    '({api:!!window.speechSynthesis,voices:window.speechSynthesis?.getVoices().map(v=>({name:v.name,lang:v.lang}))})',
  );
  console.log('Native browser audio capability: ' + JSON.stringify(nativeAudio));
  // Observe the actual content and control lifecycle without sound in automated runs.
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{
    window.__spoken=[];window.__cancelled=0;
    Object.defineProperty(window,'speechSynthesis',{value:{cancel(){window.__cancelled++;},getVoices(){return [{lang:'en-US',name:'Test voice'}];},speak(utterance){window.__spoken.push(utterance);}}});
    window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
  })()`,
  });
  const saves = `JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([key])=>key!=='promptcraft_entry_v1')))`;
  for (const [device, width, height] of [
    ['desktop', 1280, 800],
    ['tablet', 820, 1024],
    ['phone', 390, 844],
    ['small-phone', 320, 568],
    ['landscape', 844, 390],
  ].filter(
    ([name]) =>
      !process.env.PC_BROWSER_DEVICE || process.env.PC_BROWSER_DEVICE.split(',').includes(name),
  )) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
    for (const phase of ['design', 'closing']) {
      await go('home');
      await evaluate(`(async()=>{
        localStorage.clear();
        const {freshWorkspace,saveWorkspace}=await import('/src/features/workspace/storage.js');
        const {saveScenarioStudio}=await import('/src/features/workspace/scenario-storage.js');
        const {finalCheckContext}=await import('/src/features/design/content.js');
        const workspace=freshWorkspace();workspace.teacher.directions='Independent workspace directions';saveWorkspace(workspace);
        const state=freshWorkspace();state.experience='scenario';state.phase=${JSON.stringify(phase)};
        state.teacher.directions='Saved scenario directions';state.design.revision='Keep this saved design.';
        state.workspace.instructorPlan='Keep my teaching guidance.';
        state.teacher.learningGoal='Explain a decision using evidence.';state.design.reason='Make reasoning visible.';
        state.design.instructorPlan=state.workspace.instructorPlan;
        state.finalCheck={instructions:true,learning:true,requirements:true,completed:true,approved:true,context:finalCheckContext(state.teacher,state.design)};
        saveScenarioStudio(state);
      })()`);
      await go('home');
      const before = await evaluate(saves);
      assert.equal(
        await evaluate(
          'document.querySelectorAll("#scenario .paper-title, #workspace .paper-title").length',
        ),
        2,
      );
      assert(
        await evaluate(
          '!!document.querySelector("#water-scene") && document.querySelectorAll(".world img").length === 2',
        ),
      );
      await accessibleScreen(device + '-returning-home');
      await shot(device + '-' + phase + '-returning-home');
      await keyboardReach('#scenario .paper-title');
      await key('Enter', 'Enter', 13);
      await keyboardReach('[data-open=scenario]');
      await key('Enter', 'Enter', 13);
      await waitForPage('!!document.querySelector(".scenario-start")');
      await keyboardReach('.scenario-start');
      await key('Enter', 'Enter', 13);
      await waitForPage('!!document.querySelector(".guided-speech")');
      const geometry = await evaluate(`(()=>{
        const toolbar=document.querySelector('.guided-speech .story-read'),nav=document.querySelector('.scene-actions'),scene=document.querySelector('.focused-scene');
        return {toolbar:toolbar.getBoundingClientRect().toJSON(),nav:nav.getBoundingClientRect().toJSON(),scene:scene.getBoundingClientRect().toJSON(),children:[...scene.children].map(el=>({class:el.className,rect:el.getBoundingClientRect().toJSON(),display:getComputedStyle(el).display,position:getComputedStyle(el).position})),display:getComputedStyle(scene).display};
      })()`);
      assert(
        geometry.toolbar.height > 0 &&
          (await evaluate(`(() => {
            const box = document.querySelector('.guided-speech');
            const button = box.querySelector('.story-read').getBoundingClientRect();
            const bounds = box.getBoundingClientRect();
            const copy=box.querySelector('.guided-board-content').getBoundingClientRect();
            return button.left>=bounds.left && button.right<=bounds.right && button.top>=bounds.top && button.bottom<=bounds.bottom &&
              (copy.right<=button.left+1 || copy.bottom<=button.top+1);
          })()`)) &&
          geometry.toolbar.top >= 0 &&
          geometry.toolbar.bottom <= height &&
          geometry.nav.bottom <= height + 1,
        device + ' story audio and navigation visible: ' + JSON.stringify(geometry),
      );
      assert(await evaluate('location.search.includes("story=1")'));
      assert(
        await evaluate(
          'document.querySelector(".focused-scene").textContent.includes("saved design is preserved")',
        ),
      );
      assert.equal(await evaluate('window.__spoken.length'), 0);
      await keyboardReach('[data-action=toggle-narration]');
      await key('Enter', 'Enter', 13);
      assert(
        await evaluate(
          'window.__spoken.at(-1).text.includes(document.querySelector(":is(.guided-speech .guided-board-content > p,.speech-bubble p)").textContent)',
        ),
      );
      assert(
        await evaluate(
          `getComputedStyle(document.querySelector('.story-read[aria-pressed=true]')).backgroundColor==='rgb(244, 194, 90)'`,
        ),
        'Active narration displays a filled button',
      );
      assert(await evaluate('!document.querySelector("[data-action=repeat-narration]")'));
      await shot(device + '-' + phase + '-story-audio');
      assert(
        await evaluate(`(() => {
        window.storyPortrait = document.querySelector('.guided-portrait');
        const cast = document.querySelector('.guided-cast');
        const backdrop = cast.querySelector('.guided-backdrop[inert][aria-hidden=true]');
        window.boardText = backdrop.textContent;
        const visible = [...cast.querySelectorAll('.guided-portrait')].filter(el=>getComputedStyle(el).display!=='none');
        const dialogue = document.querySelector('.guided-speech').getBoundingClientRect();
        return window.boardText && visible.length===(innerWidth>=700 && innerHeight>550 ? 2 : 1) && visible[0].getBoundingClientRect().height>60 &&
          dialogue.left>=0 && dialogue.right<=innerWidth+1;
      })()`),
        'Dialogue restores the cast and keeps a readable response below it',
      );
      await keyboardReach('[data-action=reveal-board]');
      await key('Enter', 'Enter', 13);
      assert(
        await evaluate(`document.querySelector('.guided-portrait') === window.storyPortrait &&
          !document.querySelector('.guided-backdrop') && !!document.querySelector('.scene-actions .story-read') &&
          document.querySelector('.guided-board:not(.guided-speech)').textContent.includes(window.boardText)`),
        'The board layout keeps the same speaker mounted',
      );
      assert(
        await evaluate(
          'window.__spoken.at(-1).text.includes(document.querySelector(".guided-board-heading h2").textContent)',
        ),
      );
      await evaluate('document.querySelector("[data-action=toggle-narration]").click()');
      const stopped = await evaluate('window.__spoken.length');
      await evaluate('document.querySelector("[data-action=next]").click()');
      assert.equal(await evaluate('window.__spoken.length'), stopped);
      assert.deepEqual(
        JSON.parse(await evaluate(saves)),
        JSON.parse(before),
        'Revisiting story preserves all saved records',
      );
      if (phase === 'design') {
        const scenes = await evaluate(
          `(async()=>{const {discussionOpening}=await import('/src/features/opening/content.js');return discussionOpening.scenes.map(scene=>({id:scene.id,answer:scene.choice?.options.find(option=>option.correct).id}));})()`,
        );
        for (let index = 1; index < scenes.length; index++) {
          assert(
            await evaluate(
              `document.querySelector('.navigation-progress').textContent.includes('Step ${index + 1} of ${scenes.length}')`,
            ),
          );
          await evaluate('document.querySelector("[data-action=reveal-board]").click()');
          if (scenes[index].answer) {
            await evaluate('document.querySelector("[data-action=reveal-question]").click()');
            await evaluate(
              `document.querySelector('input[value="${scenes[index].answer}"]').click()`,
            );
            await evaluate('document.querySelector("[data-action=toggle-narration]").click()');
            for (const speaker of ['Maya', 'Pixel']) {
              await keyboardReach('[data-action=next]');
              await key('Enter', 'Enter', 13);
              assert(
                await evaluate(`(() => {
                const bar = document.querySelector('.guided-speech');
                const text = bar.querySelector('.guided-board-content > p').textContent;
                return bar.querySelector('h2').textContent.endsWith("${speaker}") &&
                  !document.querySelector('.guided-backdrop').textContent.includes(text) &&
                  window.__spoken.at(-1).text.includes(text);
              })()`),
              );
              await shot(device + '-feedback-' + index + '-' + speaker);
            }
            await evaluate('document.querySelector("[data-action=toggle-narration]").click()');
          }
          assert.deepEqual(
            JSON.parse(await evaluate(saves)),
            JSON.parse(before),
            'All seven replay steps preserve the saved design',
          );
          await evaluate(
            `document.querySelector('[data-action=${index === scenes.length - 1 ? 'start-design-studio' : 'next'}]').click()`,
          );
        }
      } else {
        assert.deepEqual(
          await evaluate(
            `[...document.querySelectorAll('.header-actions button')].filter(item => item.offsetWidth).map(item => item.dataset.action || item.id)`,
          ),
          width >= 700 ? ['restart-module', 'open-references'] : ['site-menu-toggle'],
        );
        await send('Page.navigate', { url: 'http://127.0.0.1:8783/studio.html?view=scenario' });
      }
      await waitForPage('!!document.querySelector(".workspace-shell,.closing-experience")');
      assert(await evaluate('location.search.includes("view=scenario")'));
      if (phase === 'closing') {
        await keyboardReach('[data-action=toggle-narration]');
        await key('Enter', 'Enter', 13);
        assert(await evaluate('window.__spoken.at(-1).text.includes("Explain a decision")'));
        await evaluate('document.querySelector("[data-action=closing-pixel]").click()');
        assert(
          await evaluate(
            'window.__spoken.at(-1).text.includes(document.querySelector(":is(.guided-speech .guided-board-content > p,.speech-bubble p)").textContent)',
          ),
        );
        await shot(device + '-completion-audio');
      }
    }
  }
  console.log(
    'PASS: keyboard menu entry, all seven story steps, completed-story replay, unchanged saves, opt-in/repeat/stop and closing narration at the selected screen sizes. Speech output mocked; no listening verification.',
  );
};
