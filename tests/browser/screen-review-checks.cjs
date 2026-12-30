const assert = require('node:assert/strict');
// Broad screenshot inventory complements the route tests that exercise interactions.
module.exports = async ({ send, evaluate, waitFor, shot, accessibleScreen }) => {
  const go = async (view) => {
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/?view=' + view });
    await waitFor('document.readyState === "complete" && !!document.querySelector("h1")');
    await evaluate('document.fonts.ready');
  };
  const navigationIssues = [];
  const smartboardIssues = [];
  const capture = async (label) => {
    await evaluate('window.scrollTo(0,0)');
    await evaluate('Promise.all([...document.images].map(image=>image.decode().catch(()=>{})))');
    assert(
      await evaluate(
        `(()=>{return [...document.querySelectorAll('dialog[open]')].every(dialog=>{const r=dialog.getBoundingClientRect();return r.left>=-1 && r.top>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1;});})()`,
      ),
      label + ': the complete dialog fits the viewport',
    );
    if (await evaluate('innerWidth===1920 && innerHeight===1080')) {
      const overflow = await evaluate(`(()=>{
        const selectors = 'main,.guided-classroom,.guided-board,.guided-board-content,.design-page-fields,.lab-menu-layout,.lab-detail,.maya-dialogue,.maya-state';
        return [...document.querySelectorAll(selectors)].filter(el=>el.getBoundingClientRect().height && !el.closest('[hidden]')).filter(el=>el.scrollHeight>el.clientHeight+2 || el.scrollWidth>el.clientWidth+2).map(el=>({element:el.id || el.className,extraHeight:el.scrollHeight-el.clientHeight,extraWidth:el.scrollWidth-el.clientWidth}));
      })()`);
      if (overflow.length) smartboardIssues.push({ screen: label, overflow });
    }
    if (label.includes('-public-') || label.endsWith('-guide-empty')) {
      assert(
        await evaluate(
          `(()=>{const header=document.querySelector('.app-header') || document.querySelector('header');const visible=[...header.querySelectorAll('.brand,.public-navigation,.public-page-chooser')].map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height);return visible.every((r,i)=>visible.slice(i+1).every(other=>r.right<=other.left+1||other.right<=r.left+1||r.bottom<=other.top+1||other.bottom<=r.top+1));})()`,
        ),
        label + ': public navigation does not overlap the brand or chooser',
      );
    }
    if (label.includes('-public-') && !label.includes('-public-home-')) {
      const information = await evaluate(`(() => {
        if (innerWidth > 1000) return { aligned: true };
        const title = document.getElementById('entry-title').getBoundingClientRect();
        const chooser = document.querySelector('.info-topic-select').getBoundingClientRect();
        const article = document.querySelector('.info-page').getBoundingClientRect();
        const artwork = document.querySelector('.info-art').getBoundingClientRect();
        const gutter = parseFloat(getComputedStyle(document.querySelector('.app-header')).paddingLeft);
        const aligned = [title, chooser, article, artwork].every(rect => Math.abs(rect.left - gutter) < 1)
          && Math.abs(chooser.right - (document.documentElement.clientWidth - gutter)) < 1
          && chooser.bottom <= article.top && article.bottom <= artwork.top;
        return { aligned, gutter, title: title.toJSON(), chooser: chooser.toJSON(), article: article.toJSON(), artwork: artwork.toJSON() };
      })()`);
      if (!information.aligned) await shot(label + '-alignment-failure');
      assert(
        information.aligned,
        label +
          ': topic chooser, article and artwork align in one column ' +
          JSON.stringify(information),
      );
    }
    if (label.endsWith('-studio-restore-error')) {
      assert(
        await evaluate(`(() => {
          const gutter = parseFloat(getComputedStyle(document.querySelector('.app-header')).paddingLeft);
          const recovery = document.querySelector('.workspace-recovery');
          return recovery && [...recovery.children].every(element => {
            const rect = element.getBoundingClientRect();
            return Math.abs(rect.left - gutter) < 1 && rect.right <= document.documentElement.clientWidth - gutter + 1;
          });
        })()`),
        label + ': recovery heading, message and action use the studio gutter',
      );
    }
    if (/-(?:story-\d+-|closing-(?:board|dialogue)-)/.test(label)) {
      assert(
        await evaluate(
          `(()=>{const toolbar=document.querySelector('[data-header-story-audio]:not([hidden])') || document.querySelector('.story-toolbar');if(!toolbar||!toolbar.getBoundingClientRect().height)return true;const bounds=toolbar.getBoundingClientRect();return [...toolbar.querySelectorAll('button')].filter(el=>el.getClientRects().length).every(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>=44&&r.left>=bounds.left&&r.right<=bounds.right+1&&r.top>=bounds.top&&r.bottom<=bounds.bottom+1;});})()`,
        ),
        label + ': narration controls remain visible inside the toolbar',
      );
    }
    if (label.includes('-studio-')) {
      const actionLayout = await evaluate(
        `(()=>{const bar=document.querySelector('.workspace-action-bar'),nav=bar?.querySelector('.studio-navigation');if(!nav)return null;const s=getComputedStyle(bar);return {bar:bar.getBoundingClientRect().toJSON(),nav:nav.getBoundingClientRect().toJSON(),padding:[s.paddingLeft,s.paddingRight],width:bar.clientWidth,navCSS:getComputedStyle(nav).cssText,barDisplay:s.display,navDisplay:getComputedStyle(nav).display};})()`,
      );
      assert(
        !actionLayout ||
          Math.abs(
            actionLayout.nav.width -
              (actionLayout.width -
                parseFloat(actionLayout.padding[0]) -
                parseFloat(actionLayout.padding[1])),
          ) < 2,
        label + ': task navigation spans the action bar ' + JSON.stringify(actionLayout),
      );
      assert(
        await evaluate(
          `(()=>{const header=document.querySelector('.app-header'),app=document.getElementById('app'),tabs=document.querySelector('.workspace-tabs');return [header,app,tabs].filter(Boolean).every(el=>Math.abs(el.getBoundingClientRect().right-innerWidth)<1);})()`,
        ),
        label + ': Studio chrome reaches the viewport edge without a reserved scrollbar strip',
      );
      assert(
        await evaluate(
          `(()=>{const nav=document.querySelector('.studio-navigation');if(!nav)return true;const bounds=nav.getBoundingClientRect();return [...nav.querySelectorAll('button')].every(el=>{const r=el.getBoundingClientRect();return r.left>=bounds.left-1&&r.right<=bounds.right+1;});})()`,
        ),
        label + ': Back and Continue stay inside the task navigation',
      );
    }
    if (label.includes('-public-home-')) {
      assert(
        await evaluate(
          `(()=>{return document.querySelectorAll('main .paper-title').length===5 && document.documentElement.scrollWidth<=innerWidth+1;})()`,
        ),
        'Main menu links remain inside the unclipped menu surface',
      );
    }
    if (
      label.startsWith('landscape-') &&
      /-(?:story-\d+-|closing-(?:board|dialogue)-)/.test(label)
    ) {
      const landscape = await evaluate(
        `(()=>{const nav=document.querySelector('.scene-actions').getBoundingClientRect(),audio=(document.querySelector('[data-header-story-audio]:not([hidden])') || document.querySelector('.story-read') || document.querySelector('.story-toolbar')).getBoundingClientRect();return {visible:audio.height>0 && audio.top>=0 && audio.bottom<=innerHeight+1 && nav.top>=0 && nav.bottom<=innerHeight+1,nav:nav.toJSON(),audio:audio.toJSON(),height:innerHeight};})()`,
      );
      if (!landscape.visible) await shot(label + '-navigation-failure');
      assert(landscape.visible, label + ': landscape story controls ' + JSON.stringify(landscape));
    }
    if (label.endsWith('-dialog-maya-reading') || label.endsWith('-dialog-pixel')) {
      if (await evaluate('innerWidth <= 600')) {
        const portrait = await evaluate(
          `(()=>{const actor=document.querySelector('.maya-dialog .maya-actor'),image=actor.querySelector('img'),copy=document.querySelector('.maya-dialogue h3');const art=image.getBoundingClientRect(),frame=actor.getBoundingClientRect(),text=copy.getBoundingClientRect();const clipped=getComputedStyle(actor).overflowY==='hidden';return {clear:(clipped?Math.min(art.bottom,frame.bottom):art.bottom)<=text.top+1,art:art.toJSON(),frame:frame.toJSON(),text:text.toJSON(),clipped};})()`,
        );
        if (!portrait.clear) await shot(label + '-portrait-failure');
        assert(
          portrait.clear,
          label + ': portrait does not overlap text ' + JSON.stringify(portrait),
        );
      }
      const navVisible = await evaluate(
        `(()=>{const dialog=document.querySelector('.maya-dialog[open]');const bounds=dialog.getBoundingClientRect();return [...dialog.querySelectorAll('.maya-scene-nav button:not([hidden])')].every(button=>{const r=button.getBoundingClientRect();return r.top>=bounds.top && r.bottom<=bounds.bottom && r.left>=bounds.left && r.right<=bounds.right;});})()`,
      );
      if (!navVisible)
        navigationIssues.push(label + ': dialogue navigation extends outside its dialog');
    }
    if (label.endsWith('build-ai-use'))
      assert(
        await evaluate(
          `(()=>{const choices=[...document.querySelectorAll('.workspace-requirements .radio-cards label')];const preference=document.querySelector('.studio-rubric-choice').getBoundingClientRect();return choices.every(el=>el.getBoundingClientRect().bottom<=preference.top);})()`,
        ),
        label + ': AI choices do not overlap rubric preference',
      );
    if (label.includes('-studio-') && !label.endsWith('restore-error')) {
      const controls = await evaluate(`(() => {
        const bar = document.querySelector('.workspace-action-bar');
        const fields = document.querySelector('.workspace-page > .design-page-fields');
        const bounds = bar.getBoundingClientRect();
        const problems = [];
        for (const button of bar.querySelectorAll('.studio-navigation button')) {
          const r = button.getBoundingClientRect();
          if (!r.width || r.height < 44 || r.left < bounds.left || r.right > bounds.right + 1 || r.top < bounds.top || r.bottom > bounds.bottom + 1 || r.bottom > innerHeight + 1)
            problems.push('Unreachable action: ' + button.textContent.trim());
        }
        if (fields.getBoundingClientRect().bottom > bounds.top + 1) problems.push('Fields overlap navigation: '+JSON.stringify([...document.querySelector('.workspace-page').children].map(el=>({class:el.className,rect:el.getBoundingClientRect().toJSON(),minHeight:getComputedStyle(el).minHeight,height:getComputedStyle(el).height,padding:getComputedStyle(el).padding})))) ;
        return problems;
      })()`);
      if (controls.length) await shot(label + '-content-failure');
      assert.deepEqual(controls, [], label + ': visible touch targets and separate content');
      const navigation = await evaluate(
        `(()=>{const nav=document.querySelector('.studio-navigation');if(!nav)return {visible:true};const r=nav.getBoundingClientRect();return {visible:r.top>=0 && r.bottom<=innerHeight+1,footer:r.toJSON(),height:innerHeight,shell:document.querySelector('.workspace-shell').getBoundingClientRect().toJSON(),header:document.querySelector('.app-header').getBoundingClientRect().toJSON(),app:document.getElementById('app').getBoundingClientRect().toJSON(),appCSS:{padding:getComputedStyle(document.getElementById('app')).padding,margin:getComputedStyle(document.getElementById('app')).margin},shellCSS:{padding:getComputedStyle(document.querySelector('.workspace-shell')).padding,margin:getComputedStyle(document.querySelector('.workspace-shell')).margin,minHeight:getComputedStyle(document.querySelector('.workspace-shell')).minHeight},task:document.querySelector('.design-page-heading').getBoundingClientRect().toJSON()};})()`,
      );
      if (!navigation.visible) await shot(label + '-navigation-failure');
      assert(
        navigation.visible,
        label + ': Back/Continue stay visible ' + JSON.stringify(navigation),
      );
    }
    if (label.endsWith('-dialog-guide')) {
      const guide = await evaluate(`(() => {
        const dialog = document.querySelector('.guide-preview');
        const index = dialog.querySelector('.guide-preview-index');
        const picker = dialog.querySelector('.guide-preview-section-picker');
        return {sections:index.children.length, options:picker.querySelector('select').options.length,
          indexVisible:!!index.getBoundingClientRect().width, pickerVisible:!!picker.getBoundingClientRect().width,
          readingHeight:dialog.querySelector('iframe').getBoundingClientRect().height};
      })()`);
      assert.equal(
        guide.sections,
        guide.options,
        label + ': index and picker list the same sections',
      );
      assert(
        guide.sections > 0 &&
          guide.indexVisible !== guide.pickerVisible &&
          guide.readingHeight >= 80,
        label + ': one section control and usable document area ' + JSON.stringify(guide),
      );
    }
    if (label.includes('-studio-build-')) {
      const editorArea = await evaluate(
        `(()=>{const fields=document.querySelector('.build-page-fields'),page=document.querySelector('.workspace-page'),shell=document.querySelector('.workspace-shell');return {height:innerHeight,fields:fields.getBoundingClientRect().toJSON(),page:page.getBoundingClientRect().toJSON(),pageGap:getComputedStyle(page).gap,pagePadding:getComputedStyle(page).padding,shell:shell.getBoundingClientRect().toJSON(),shellGap:getComputedStyle(shell).gap,header:page.querySelector('header').getBoundingClientRect().toJSON(),footer:page.querySelector('footer').getBoundingClientRect().toJSON()};})()`,
      );
      if (editorArea.height <= 450 && editorArea.fields.height < 80)
        await shot(label + '-editing-failure');
      assert(
        editorArea.height > 450 || editorArea.fields.height >= 80,
        label + ': usable editing area ' + JSON.stringify(editorArea),
      );
    }
    await accessibleScreen(label);
    await shot(label);
  };
  for (const [device, width, height] of [
    ['desktop', 1280, 800],
    ['tablet', 820, 1024],
    ['phone', 390, 844],
    ['small-phone', 320, 568],
    ['short-desktop', 1280, 600],
    ['landscape', 844, 390],
    ['compact-phone', 360, 640],
    ['short-phone', 320, 480],
    ['compact-tablet', 1024, 768],
    ['wide-desktop', 1920, 1080],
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
    await go('home');
    await evaluate('localStorage.clear()');
    for (const view of ['home', 'how-to-play', 'about', 'babbage', 'privacy']) {
      await go(view);
      const count = await evaluate('document.querySelectorAll("[data-info-section]").length');
      for (let index = 0; index < Math.max(1, count); index++) {
        if (count)
          await evaluate(`document.querySelector('[data-info-section="${index}"]').click()`);
        await capture(`${device}-public-${view}-${index}`);
      }
    }
    await go('guide');
    await capture(`${device}-guide-empty`);
    await go('play');
    const scenes = await evaluate(`(async()=>{
      const {discussionOpening}=await import('/src/features/opening/content.js');
      return discussionOpening.scenes.map(scene=>({id:scene.id,choices:scene.choice?.options.map(option=>option.id)||[]}));
    })()`);
    for (let index = 0; index < scenes.length; index++) {
      const scene = scenes[index];
      for (const stage of ['dialogue', 'board', ...(scene.choices.length ? ['question'] : [])]) {
        for (const answer of stage === 'question' ? ['', ...scene.choices] : ['']) {
          await evaluate(`(async()=>{
            const {discussionOpening}=await import('/src/features/opening/content.js');
            const {initialState}=await import('/src/app/storage.js');
            const {renderScene}=await import('/src/features/opening/screen.js');
            const state=initialState(discussionOpening);
            state.storyStage=${JSON.stringify(stage)};
            state.answers[${JSON.stringify(scene.id)}]=${JSON.stringify(answer)};
            document.getElementById('app').innerHTML=renderScene(discussionOpening,discussionOpening.scenes[${index}],state,${index},{className:${JSON.stringify('scene-' + scene.id + (answer ? ' answer-selected' : ''))}});
          })()`);
          await capture(`${device}-story-${index}-${stage}${answer ? '-' + answer : ''}`);
          if (stage === 'question' && !answer && width <= 700)
            assert(
              await evaluate(`(() => {
            const room = document.querySelector('.guided-classroom');
            if (${height} < 540) document.querySelector('.choice').scrollIntoView({ block: 'start' });
            const first = document.querySelector('.choice').getBoundingClientRect();
            const classroom = room.getBoundingClientRect();
            return !document.querySelector('.guided-board-heading') &&
              first.top >= classroom.top - 1 && first.top + 44 <= classroom.bottom;
          })()`),
              `${device}/${scene.id}: the first answer is reachable and the question has no duplicate title`,
            );
        }
      }
    }
    await go('workspace');
    await evaluate(String.raw`(async()=>{
      const {freshWorkspace}=await import('/src/features/workspace/storage.js');
      const {reviewFingerprint}=await import('/src/features/workspace/review-ai.js');
      const state=freshWorkspace();
      Object.assign(state.teacher,{subject:'Introduction to management',learnerLevel:'First-year students',learningGoal:'Evaluate competing evidence and justify a staffing decision.',directions:'Compare two staffing schedules.',aiUse:'No student AI use',workTime:'45 minutes',daysAvailable:'One week',mustStay:'Use the supplied case evidence.'});
      Object.assign(state.design,{sourceDirections:state.teacher.directions,revision:'### Staffing decision\n\n1. Compare two staffing schedules.\n2. Recommend a fair plan using the supplied workplace case.\n3. Explain a tradeoff and how you would check the plan.',previousRevision:'Explain which schedule you prefer and why.',reason:'Students compare evidence, explain a tradeoff, and use feedback to reconsider a choice.'});
      Object.assign(state.creative.rubric,{requested:true,title:'Staffing decision rubric',criteria:'Evidence\nReasoning\nTradeoffs',basis:state.design.revision,confirmed:true,rows:['Evidence','Reasoning','Tradeoffs'].map((name,index)=>({name,description:'Assess the use of '+name.toLowerCase()+' in the staffing recommendation.',points:index===0?34:33,ratings:['Uses case evidence to justify a clear staffing decision.','Gives some support but leaves the connection to the decision unclear.','Does not yet explain the decision using the supplied case.']}))});
      Object.assign(state.workspace,{instructorPlan:'Ask one question about the evidence before students submit their final plan.',studentContribution:'An evidence-based staffing recommendation.',peerInteraction:'Check a peer’s proposed tradeoff.',creativeCore:'Make the competing priorities visible.'});
      state.creative.directions=['Investigate conflicting evidence','Negotiate competing priorities','Trace a decision’s consequences'].map((title,index)=>({title,description:'Use the supplied workplace case to investigate a consequential staffing decision.',experience:'Compare approaches with a classmate and explain a choice using the evidence.',learning:'Justify a recommendation.',online:'Use an asynchronous board; allow a text alternative.',core:'Protect the distinctive decision structure '+index}));
      state.creative.alternatives=structuredClone(state.creative.directions);
      state.babbage.history=[{role:'user',content:'Preserve asynchronous participation.',display:'Preserve asynchronous participation.'},{role:'assistant',content:'Which tradeoff should students examine?',display:'Which tradeoff should students examine?'}];
      state.creative.mayaPaused=true;
      state.creative.review={fingerprint:reviewFingerprint(state),feedback:'The activity asks students to compare evidence and make a staffing choice. How will they know which tradeoff is consequential? Model one example, while leaving room for their own decisions.',status:'complete',error:'',offeredMaya:''};
      window.screenReviewState=state;
      window.renderScreenReview=async (options={})=>{
        const {renderWorkspace}=await import('/src/features/workspace/screen.js');
        const {fitWorkspace}=await import('/src/features/workspace/layout.js');
        const copy=structuredClone(state);
        copy.designPanel=options.panel||'babbage';
        if(options.empty) {copy.teacher.directions='';copy.design.revision='';copy.babbage.history=[];copy.creative.directions=[];copy.creative.alternatives=[];}
        if(options.question) copy.babbage.questions=[{id:'question-1',text:'Which practical constraint should students preserve while comparing these two staffing schedules?',field:''}];
        if(options.proposals) copy.creative.review.feedback=JSON.stringify({version:1,tone:'serious',aside:'',message:'Consider making the learning action and instructor feedback more specific.',teaching_notes:{learningGoal:'Justify a staffing recommendation using case evidence.',instructorPlan:'Before the final recommendation, ask students to explain how their evidence supports one tradeoff.'}});
        if(options.reviewError) Object.assign(copy.creative.review,{status:'error',error:'Babbage could not review this draft. Try again or keep working.'});
        if(options.approved) {
          const {finalCheckContext}=await import('/src/features/design/content.js');
          Object.assign(copy.finalCheck,{context:finalCheckContext(copy.teacher,copy.design),instructions:true,learning:true,requirements:true,completed:true,approved:true});
        }
        const ai={pending:false,configured:true,...options.ai};
        const app=document.getElementById('app');
        app.innerHTML=renderWorkspace(copy,ai,options.error||'',options.build||'draft',options.partner||'work',options.review||'rationale',options.ui||{screen:'work'});
        fitWorkspace(app);
        const {mountBuildScroll}=await import('/src/features/workspace/build-view.js');
        mountBuildScroll(app,copy,ai,()=>{});
      };
    })()`);
    const cases = [
      ['empty', { empty: true }],
      ['loading', { ai: { pending: true, stage: 'working', intent: 'explore' } }],
      ['offline', { ai: { configured: false } }],
      ['question', { question: true }],
      [
        'suggestion',
        {
          ai: {
            suggestion: {
              revision: 'Compare a classmate’s evidence and explain what it reveals.',
              reason: 'Test the reasons behind a choice.',
            },
          },
        },
      ],
      ['ideas', { partner: 'ideas' }],
      ['history', { partner: 'history' }],
      ['connection', { partner: 'options' }],
      ['empty-draft', { empty: true, panel: 'revision' }],
      [
        'restore-error',
        {
          error:
            'Your saved workspace could not be read. It has not been overwritten. Reset this workspace to start again.',
        },
      ],
      ...[
        'preview',
        'saved',
        'combine',
        'feedback',
        'earlier',
        'maya',
        'review-options',
        'sections',
        'options',
      ].map((screen) => [screen, { ui: { screen, index: 0 } }]),
      ...['overview', 'learning', 'online'].map((part) => [
        'idea-' + part,
        { ui: { screen: 'idea', index: 0, part } },
      ]),
      ['review-proposals', { panel: 'reason', proposals: true }],
      ['review-error', { panel: 'reason', reviewError: true }],
      ['approved', { panel: 'reason', review: 'checks', approved: true }],
    ];
    const buildIds = await evaluate(
      `(async()=>{const {buildSections}=await import('/src/features/workspace/build-view.js');return buildSections.map(section=>section.id);})()`,
    );
    cases.push(
      ...buildIds.map((build) => ['build-' + build, { panel: 'revision', build }]),
      ...['rationale', 'reasoning', 'rubric', 'checks', 'help'].map((review) => [
        'review-' + review,
        { panel: 'reason', review },
      ]),
    );
    for (const [name, options] of cases) {
      await evaluate(`window.renderScreenReview(${JSON.stringify(options)})`);
      await capture(`${device}-studio-${name}`);
    }
    await evaluate(`(async()=>{
      const {createAiWaiting}=await import('/src/features/design/ai-waiting.js');
      window.screenWaiting=createAiWaiting({onCancel(){window.screenWaiting({pending:false});}});
      window.screenWaiting({pending:true,stage:'working',intent:'explore'});
    })()`);
    await capture(`${device}-dialog-waiting`);
    await evaluate('window.screenWaiting({pending:false})');
    await evaluate('window.renderScreenReview({panel:"reason",review:"checks"})');
    for (const stage of ['board', 'dialogue']) {
      for (const page of stage === 'board' ? [0] : [0, 1, 2, 3]) {
        await evaluate(`(async()=>{
          const {renderClosing}=await import('/src/features/design/closing.js');
          const {mountHeaderNarration}=await import('/src/shared/narration-controls.js');
          document.getElementById('app').innerHTML=renderClosing(window.screenReviewState,${JSON.stringify(stage)},${page});
          mountHeaderNarration(document.getElementById('app'));
        })()`);
        await capture(`${device}-closing-${stage}-${page}`);
      }
    }
    await evaluate('window.renderScreenReview({panel:"reason",review:"checks"})');
    await evaluate(`(async()=>{
      const {openGuidePreview}=await import('/src/features/design/guide-preview.js');
      openGuidePreview(window.screenReviewState,document.getElementById('app'));
    })()`);
    await waitFor('!!document.querySelector("iframe[data-ready]")');
    await capture(`${device}-dialog-guide`);
    await evaluate('document.querySelector("dialog[open]").close()');
    await waitFor('!document.querySelector("dialog")');
    for (const mode of ['idle', 'reading', 'error', 'cameo']) {
      await evaluate(`(async()=>{
        const state=structuredClone(window.screenReviewState);
        if(${JSON.stringify(mode)}==='cameo') {
          const {showBabbageCameo}=await import('/src/shared/babbage-cameo.js');
          showBabbageCameo(state,document.getElementById('app'),'The schedule has more moving parts than my engine.',{preview:true});
        } else {
          const {openMayaDialog}=await import('/src/features/design/maya-dialog.js');
          openMayaDialog(state,document.getElementById('setup-title'),{autoStart:${mode === 'reading'},initialError:${mode === 'error' ? 'new Error("Reading unavailable. Your draft is unchanged.")' : 'null'}});
        }
      })()`);
      if (mode === 'reading')
        await waitFor('document.querySelector(".maya-dialog")?.dataset.state==="dialogue"');
      await capture(`${device}-dialog-maya-${mode}`);
      if (mode === 'reading') {
        for (let beat = 0; beat < 5; beat++) {
          const next = await evaluate(
            '(()=>{const dialog=document.querySelector(".maya-dialog[open]");if(!dialog || dialog.dataset.speaker==="pixel")return false;dialog.querySelector("[data-maya-next]").click();return true;})()',
          );
          if (!next) break;
        }
        await capture(`${device}-dialog-pixel`);
      }
      await evaluate('document.querySelector("dialog[open]")?.close()');
      await waitFor('!document.querySelector("dialog")');
    }
    await evaluate(
      `(async()=>{const {openReferences}=await import('/src/shared/reference-dialog.js');openReferences(document.querySelector('[data-action="open-references"]'));})()`,
    );
    await capture(`${device}-dialog-references`);
    await evaluate('document.querySelector("dialog[open]").close()');
    await waitFor('!document.querySelector("dialog")');
    await evaluate(
      `(async()=>{const {confirmRestart}=await import('/src/shared/restart-dialog.js');void confirmRestart({title:'Reset this activity workspace?',description:'Download your project first to keep a copy.',confirmLabel:'Reset workspace'});})()`,
    );
    await capture(`${device}-dialog-reset`);
    await evaluate('document.querySelector("dialog[open]").close()');
    await waitFor('!document.querySelector("dialog")');
    await evaluate(
      `(async()=>{const {saveWorkspace}=await import('/src/features/workspace/storage.js');saveWorkspace(window.screenReviewState);})()`,
    );
    await go('guide');
    await capture(`${device}-guide-saved`);
    await go('lab');
    const ids = await evaluate(
      `(async()=>{const {ideas}=await import('/src/features/idea-lab/ideas.js');return ideas.map(idea=>idea.id);})()`,
    );
    await capture(`${device}-lab-gallery`);
    await go('lab&page=1');
    await capture(`${device}-lab-gallery-2`);
    await evaluate(
      '(()=>{const input=document.getElementById("idea-search");input.value="no-such-idea-123";input.dispatchEvent(new Event("input",{bubbles:true}));})()',
    );
    await capture(`${device}-lab-empty`);
    for (const id of ids) {
      await go('lab&idea=' + id);
      await capture(`${device}-lab-${id}`);
      for (const part of ['steps', 'teaching']) {
        await go('lab&idea=' + id + '&part=' + part);
        await capture(`${device}-lab-${id}-${part}`);
      }
    }
    console.log(
      `${device} captured: public topics, all story stages and choices, studio utilities, AI states, closing, dialogs and all Idea Lab details.`,
    );
  }
  assert.deepEqual(navigationIssues, [], 'Dialogue navigation stays inside every dialog');
  require('node:fs').writeFileSync(
    require('node:path').join(process.env.PC_BROWSER_OUTPUT, 'smartboard-fit.json'),
    JSON.stringify(smartboardIssues, null, 2),
  );
  assert.deepEqual(smartboardIssues, [], 'Every 1920×1080 teaching screen fits without scrolling');
};
