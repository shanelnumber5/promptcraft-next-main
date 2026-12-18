const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

module.exports = async ({ send, evaluate, waitFor, shot, key }) => {
  const go = async (view) => {
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/?view=' + view });
    await waitFor('document.readyState==="complete" && !!document.querySelector("h1")');
    await evaluate('document.fonts.ready');
  };
  const size = async (width, height) => {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
    await evaluate(
      'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))',
    );
  };
  const click = (selector) =>
    evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{const original=window.fetch.bind(window);window.__rubricRequests=0;window.fetch=(url,options)=>{try{if(JSON.parse(options?.body||'{}').system?.startsWith('Create an assignment-specific analytic rubric.')){if(!window.releaseRubric)return new Promise(resolve=>{window.releaseRubric=()=>resolve(original(url,options));options.signal?.addEventListener('abort',()=>resolve(new Response(null,{status:499})));});window.__rubricRequests++;}}catch{}return original(url,options);};})()`,
  });
  await size(1440, 900);
  await go('home');
  await evaluate(String.raw`(async()=>{
    localStorage.clear();
    const {freshWorkspace,saveWorkspace}=await import('/src/features/workspace/storage.js');
    const {reviewFingerprint}=await import('/src/features/workspace/review-ai.js');
    const state=freshWorkspace();state.designPanel='reason';
    Object.assign(state.teacher,{directions:'Recommend a staffing schedule using the supplied case.',subject:'Management',learnerLevel:'First-year students',learningGoal:'Justify a staffing decision with evidence.',aiUse:'No student AI use'});
    Object.assign(state.design,{sourceDirections:state.teacher.directions,revision:'### Purpose\n\nUse the supplied case to compare two staffing schedules. Explain a coverage and fairness tradeoff.\n\n### Thursday\n\n1. Recommend a schedule using two case facts.\n2. Explain what your recommendation protects and what it gives up.\n\n### Sunday\n\nRespond to a peer question. Revise your recommendation or defend it with evidence.',previousRevision:'Choose a schedule and explain why you prefer it.',reason:'Students test their reasoning against a consequential peer question.'});
    Object.assign(state.workspace,{assignmentTitle:'Staffing Schedule Decision',creativeCore:'Test an assumption using a specific peer question.',selectedDirection:{title:'Tradeoff Interrogation',description:'A peer question exposes an assumption that the student must evaluate with case evidence.',experience:'Compare two staffing plans.',learning:'Justify a decision with evidence.',online:'Use an asynchronous exchange.',core:'Protect the evidence-based decision.'},instructorPlan:'Ask a question about the evidence before the final recommendation.'});
    state.creative.mayaPaused=true;
    state.creative.review={fingerprint:reviewFingerprint(state),feedback:'The activity makes the staffing tradeoff visible. Students use case evidence and test their recommendation through a peer question.\n\nHow will students recognize a consequential challenge rather than a change in preference?\n\nModel one question about coverage or fairness, while leaving students room to make and defend their own decisions.',status:'complete',error:'',offeredMaya:'',perspectivesComplete:true};
    saveWorkspace(state);window.roundTwoState=state;
  })()`);
  await go('workspace');
  await waitFor('!!document.querySelector(".review-comparison")');
  assert(
    await evaluate(
      '!document.querySelector("#workspace-section-picker") && document.querySelectorAll(".review-step-links button").length===4',
    ),
  );
  await shot('review-notes-1440');
  const noteMetrics = await evaluate(
    `(()=>{const body=document.querySelector('.design-page-fields');return {height:body.clientHeight,scroll:body.scrollHeight,nodes:[...body.children].map(el=>({class:el.className,rect:el.getBoundingClientRect().toJSON(),margin:getComputedStyle(el).margin,padding:getComputedStyle(el).padding}))};})()`,
  );
  assert(
    noteMetrics.scroll <= noteMetrics.height + 1,
    'Review notes fit without scrolling ' + JSON.stringify(noteMetrics),
  );
  await click('[data-review-page= rubric]'.replace('= ', '='));
  await waitFor('!!window.releaseRubric && !!document.querySelector(".ai-waiting-dialog[open]")');
  assert(
    await evaluate('document.querySelector(".ai-waiting-dialog").textContent.includes("rubric")'),
  );
  await shot('rubric-loading');
  await click('.ai-waiting-dialog > button');
  await waitFor(
    '!document.querySelector(".ai-waiting-dialog") && !!document.querySelector("[data-action=generate-rubric]")',
  );
  await click('[data-action=generate-rubric]');
  await waitFor(
    '!document.querySelector(".ai-waiting-dialog") && !!document.querySelector(".rubric-criterion-editor")',
  );
  assert.equal(
    await evaluate('window.__rubricRequests'),
    1,
    'Entering Rubric generates it automatically',
  );
  assert(
    await evaluate(
      '!document.querySelector("[data-action=generate-rubric]") && !document.querySelector(".rubric-stale")',
    ),
  );
  await shot('automatic-rubric-1440');
  const fits = await evaluate(
    `(()=>{const body=document.querySelector('.design-page-fields'),footer=document.querySelector('.workspace-action-bar').getBoundingClientRect();return {height:body.clientHeight,scroll:body.scrollHeight,fields:[...body.querySelectorAll('.rubric-criterion-editor textarea,.rubric-criterion-editor input')].map(el=>({bottom:el.getBoundingClientRect().bottom,label:!!el.labels?.length})),footer:footer.top};})()`,
  );
  assert(
    fits.scroll <= fits.height + 1 &&
      fits.fields.every((field) => field.label && field.bottom <= fits.footer),
    'Rubric fits above footer ' + JSON.stringify(fits),
  );
  await click('[data-review-page=reasoning]');
  await click('[data-review-page=rubric]');
  assert.equal(
    await evaluate('window.__rubricRequests'),
    1,
    'Re-entering a current rubric reuses it',
  );
  await click('[data-workspace-panel=revision]');
  await click('[data-design-page=draft]');
  await evaluate(
    `window.editorBefore=document.querySelector('[data-assignment-editor]');window.editorBefore.innerHTML+='<p>Explain which uncertainty remains.</p>';window.editorBefore.dispatchEvent(new Event('input',{bubbles:true}));`,
  );
  await waitFor('window.__rubricRequests===2');
  await waitFor(
    `(()=>{const state=JSON.parse(localStorage.getItem('promptcraft_assignment_workspace_v1'));return state.creative?.rubric.basis.includes('Explain which uncertainty remains.');})()`,
  );
  assert(
    await evaluate('window.editorBefore===document.querySelector("[data-assignment-editor]")'),
    'Automatic updates preserve the active editor',
  );
  await click('[data-workspace-panel=babbage]');
  await waitFor('!!document.querySelector(".chosen-idea-layout")');
  assert(
    await evaluate(
      '!!document.querySelector(".chosen-idea-layout [data-action=consult-babbage]") && !document.querySelector(".workspace-action-bar [data-action=consult-babbage]")',
    ),
  );
  await shot('chosen-idea-1440');
  // Exercise the saved draft comparison and the real pagination event handler.
  await evaluate(
    `(async()=>{const {readWorkspace}=await import('/src/features/workspace/storage.js');const {renderWorkspace}=await import('/src/features/workspace/screen.js');const {fitWorkspace}=await import('/src/features/workspace/layout.js');const state=readWorkspace().state;state.designPanel='babbage';window.roundTwoState=state;document.getElementById('app').innerHTML=renderWorkspace(state,{pending:false,configured:true,suggestion:{revision:state.design.revision,reason:'Test the tradeoff.'}});fitWorkspace(document.getElementById('app'));})()`,
  );
  assert(await evaluate('document.querySelectorAll(".draft-comparison>section").length===2'));
  await shot('draft-comparison-1440');
  // Waiting uses one indeterminate highlight and respects reduced motion.
  await evaluate(
    `(async()=>{const {createAiWaiting}=await import('/src/features/design/ai-waiting.js');window.stopRoundTwoWaiting=createAiWaiting({onCancel:()=>window.stopRoundTwoWaiting({pending:false})});window.stopRoundTwoWaiting({pending:true,intent:'clarify',stage:'working'});})()`,
  );
  assert(
    await evaluate(
      `(()=>{const heading=document.querySelector('.ai-waiting-dialog .babbage-loading-heading strong'),r=heading.getBoundingClientRect(),dialog=document.querySelector('.ai-waiting-dialog').getBoundingClientRect();return !document.querySelector('.ai-waiting-dialog .babbage-engine') && !document.querySelector('.ai-waiting-dialog [aria-valuenow]') && getComputedStyle(document.querySelector('.ai-waiting-dialog .babbage-progress span')).animationName==='waiting-light' && r.right<=dialog.right && heading.scrollWidth<=heading.clientWidth+1;})()`,
    ),
  );
  await shot('animated-analysis-1440');
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  assert(
    await evaluate(
      `getComputedStyle(document.querySelector('.ai-waiting-dialog .babbage-progress span')).animationName==='none'`,
    ),
  );
  await send('Emulation.setEmulatedMedia', { features: [] });
  await evaluate('window.stopRoundTwoWaiting({pending:false})');
  // Story boards: real selected states, centered headings, and no inner scroll.
  await go('play&story=1');
  await evaluate(
    `(async()=>{const {discussionOpening}=await import('/src/features/opening/content.js');const {initialState}=await import('/src/app/storage.js');const {renderScene}=await import('/src/features/opening/screen.js');window.showRoundTwoScene=(index,stage,answer='')=>{const state=initialState(discussionOpening),scene=discussionOpening.scenes[index];state.storyStage=stage;state.answers[scene.id]=answer;document.getElementById('app').innerHTML=renderScene(discussionOpening,scene,state,index);};})()`,
  );
  for (const [label, index, stage, answer] of [
    ['pixel-dialogue', 2, 'dialogue', ''],
    ['maya-dialogue', 0, 'dialogue', ''],
    ['correct-answer', 2, 'question', 'roles'],
    ['wrong-answer', 2, 'question', 'drink'],
    ['peer-quote', 3, 'board', ''],
    ['service-steps', 4, 'board', ''],
  ]) {
    await evaluate(
      `window.showRoundTwoScene(${index},${JSON.stringify(stage)},${JSON.stringify(answer)})`,
    );
    await evaluate('Promise.all([...document.images].map(image=>image.decode().catch(()=>{})))');
    if (stage !== 'dialogue') {
      const boardMetrics = await evaluate(
        `(()=>{const board=document.querySelector('.guided-board'),heading=board.querySelector('.guided-board-heading,.choices legend').getBoundingClientRect(),bounds=board.getBoundingClientRect();return {scroll:board.scrollHeight,height:board.clientHeight,overflow:getComputedStyle(board).overflowY,heading:heading.toJSON(),bounds:bounds.toJSON(),padding:getComputedStyle(board).padding};})()`,
      );
      await shot(label + '-1440');
      assert(
        await evaluate(
          `(()=>{const board=document.querySelector('.guided-board'),prompt=board.querySelector('.choices legend'),heading=(prompt||board.querySelector('.guided-board-heading')).getBoundingClientRect(),bounds=board.getBoundingClientRect();return !['auto','scroll'].includes(getComputedStyle(board).overflowY) && board.scrollHeight<=board.clientHeight+1 && heading.left>=bounds.left && heading.right<=bounds.right;})()`,
        ),
        label +
          ': readable question or board heading without overflow ' +
          JSON.stringify(boardMetrics),
      );
    }
    if (label === 'wrong-answer')
      assert(
        await evaluate(
          `!!document.querySelector('.is-correct .choice-result') && document.querySelector('.is-incorrect input').checked && document.querySelector('.answer-result').textContent.includes('Try again')`,
        ),
      );
    if (label === 'peer-quote')
      assert(
        await evaluate(
          `document.querySelector('.guided-board-heading p').textContent === "Another group's question"`,
        ),
        'The board attributes the quotation to the other group',
      );
    if (label === 'service-steps')
      assert(
        await evaluate(
          `[...document.querySelectorAll('.service-flow li')].every(li=>li.querySelector('.flow-number').getBoundingClientRect().bottom+11<=li.querySelector('strong').getBoundingClientRect().top)`,
        ),
      );
    await shot(label + '-1440');
  }
  // A standalone guide uses the same clean stylesheet in preview and print.
  await evaluate(
    `(async()=>{const {readWorkspace}=await import('/src/features/workspace/storage.js');const {createGuide,guideOptions}=await import('/src/features/design/guide.js');const {scenarioGuideSections}=await import('/src/features/opening/guide-content.js');const state=readWorkspace().state;state.experience='scenario';window.roundTwoGuide=createGuide(state.design,{...guideOptions(state),scenarioSections:scenarioGuideSections()});})()`,
  );
  const guide = await evaluate('window.roundTwoGuide');
  fs.writeFileSync(path.join(process.env.PC_BROWSER_OUTPUT, 'round-two-course-guide.html'), guide);
  assert(
    guide.includes('data:font/woff2;base64,') &&
      !guide.includes(':root:root') &&
      (guide.match(/<style>/g) || []).length === 1,
  );
  await evaluate('document.open();document.write(window.roundTwoGuide);document.close();');
  await evaluate('document.fonts.ready');
  assert.equal(
    await evaluate('document.querySelector("h1").textContent'),
    'Staffing Schedule Decision',
  );
  assert(
    await evaluate(
      `document.querySelector('.guide-heading').getBoundingClientRect().left===0 && getComputedStyle(document.querySelector('.toc ul')).listStyleType==='none' && getComputedStyle(document.querySelector('.toc a')).backgroundColor==='rgba(0, 0, 0, 0)'`,
    ),
  );
  await shot('guide-cover-1440');
  for (const id of ['lemonade-example', 'assignment-rubric', 'design-sources']) {
    await evaluate(`document.getElementById(${JSON.stringify(id)}).scrollIntoView()`);
    await shot('guide-' + id + '-1440');
  }
  const guideLayout = await send('Page.getLayoutMetrics');
  const full = await send('Page.captureScreenshot', {
    captureBeyondViewport: true,
    clip: {
      x: 0,
      y: 0,
      width: guideLayout.cssContentSize.width,
      height: guideLayout.cssContentSize.height,
      scale: 1,
    },
  });
  fs.writeFileSync(
    path.join(process.env.PC_BROWSER_OUTPUT, 'guide-full.png'),
    Buffer.from(full.data, 'base64'),
  );
  await send('Emulation.setEmulatedMedia', { media: 'print' });
  assert(
    await evaluate(
      `getComputedStyle(document.querySelector('.guide-section-grid')).display==='block' && getComputedStyle(document.querySelector('tr')).breakInside==='avoid'`,
    ),
  );
  await send('Emulation.setEmulatedMedia', { media: '' });
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ]) {
    await size(width, height);
    assert(
      await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),
      'Guide fits ' + width,
    );
    await evaluate('scrollTo(0,0)');
    await shot('guide-cover-' + width);
    await evaluate("document.getElementById('assignment-rubric').scrollIntoView()");
    assert(
      await evaluate(
        "getComputedStyle(document.querySelector('.assignment-rubric tbody td')).display==='block' && document.querySelector('.assignment-rubric tbody td').getBoundingClientRect().width>=innerWidth-50",
      ),
      'Phone rubric keeps each descriptor at readable width',
    );
    await shot('guide-rubric-' + width);
  }
  // Reset belongs to Project tools; cancellation must preserve the current project.
  await size(1440, 900);
  await go('workspace');
  await click('[data-workspace-panel=reason]');
  const before = await evaluate('localStorage.getItem("promptcraft_assignment_workspace_v1")');
  await click('#site-menu-toggle');
  await click('#site-menu-panel [data-site-project-tools]');
  await click('#workspace-panel [data-action=reset-workspace]');
  await waitFor('!!document.querySelector(".restart-dialog[open]")');
  await key('Escape', 'Escape', 27);
  await waitFor('!document.querySelector(".restart-dialog")');
  assert.equal(
    await evaluate('localStorage.getItem("promptcraft_assignment_workspace_v1")'),
    before,
  );
  assert(await evaluate('document.querySelector("[data-action=restart-module]").hidden'));
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ]) {
    await size(width, height);
    await click('.studio-back [data-workspace-view=work]');
    await click('[data-review-page=checks]');
    await click('#site-menu-toggle');
    await click('#site-menu-panel [data-site-project-tools]');
    await evaluate(
      'document.querySelector("#workspace-panel [data-action=reset-workspace]").scrollIntoView({block:"center"})',
    );
    assert(
      await evaluate(
        `(()=>{const r=document.querySelector('#workspace-panel [data-action=reset-workspace]').getBoundingClientRect();return r.width>=70&&r.height>=44&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;})()`,
      ),
      'Project tools keep reset reachable on phones',
    );
    await shot('review-checks-' + width);
  }
  // The older automatic perspective checkpoint must run after accepting a new draft.
  await size(1440, 900);
  await go('home');
  await evaluate(
    `(async()=>{const {readWorkspace,saveWorkspace}=await import('/src/features/workspace/storage.js');const state=readWorkspace().state;state.creative.mayaPaused=false;state.creative.review.perspectivesComplete=true;state.designPanel='revision';saveWorkspace(state);})()`,
  );
  await go('workspace&build=draft');
  await click('[data-action=compile-activity]');
  await waitFor('!!document.querySelector(".maya-dialog[open]")');
  await waitFor('!!document.querySelector(".maya-dialog:not([data-state=loading])")');
  await shot('restored-maya-pixel-checkpoint');
  await click('[data-maya-close]');
  await go('home');
  await evaluate(
    `(async()=>{const {readWorkspace,saveWorkspace}=await import('/src/features/workspace/storage.js');const {finalCheckContext}=await import('/src/features/design/content.js');const state=readWorkspace().state;state.designPanel='reason';state.creative.mayaPaused=true;state.finalCheck={context:finalCheckContext(state.teacher,state.design),instructions:true,learning:true,requirements:true,completed:true,approved:true};saveWorkspace(state);localStorage.setItem('promptcraft_scenario_studio_v1','independent-scenario-fixture');})()`,
  );
  await go('workspace');
  await click('[data-action=finish-workspace]');
  await waitFor('!!document.querySelector(".closing-experience")');
  await size(320, 568);
  assert(
    await evaluate(
      `(()=>{const r=document.querySelector('.closing-restart').getBoundingClientRect(),next=document.querySelector('.nav-button--next').getBoundingClientRect();return r.height>=44&&r.bottom<=innerHeight&&(r.right<=next.left||r.bottom<=next.top);})()`,
    ),
    'Closing reset has its own space',
  );
  await shot('closing-start-over-320');
  await click('.closing-restart');
  await waitFor('!!document.querySelector(".restart-dialog[open]")');
  await click('[data-action=confirm-restart]');
  await waitFor('!!document.querySelector(".partner-card--welcome")');
  assert(
    await evaluate(
      `(async()=>{const {readWorkspace}=await import('/src/features/workspace/storage.js');return !readWorkspace().state.teacher.directions && localStorage.getItem('promptcraft_scenario_studio_v1')==='independent-scenario-fixture';})()`,
    ),
    'Start over resets only the current journey',
  );
  console.log(
    'PASS: Round 2 boards, automatic rubric refresh, inline actions, comparison, motion/reduced motion, clean offline guide/print, restored Maya/Pixel, and confirmed journey-specific reset.',
  );
};
