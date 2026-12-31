const assert = require('node:assert/strict');

// Check the rendered design brief as well as keyboard navigation through Help.
module.exports = async ({
  send,
  evaluate,
  waitFor,
  shot,
  key,
  keyboardReach,
  accessibleScreen,
}) => {
  const go = async (view) => {
    const page = view === 'home' ? 'index.html' : 'studio.html';
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/' + page + '?view=' + view });
    await waitFor('document.readyState === "complete" && !!document.querySelector("h1")');
    await evaluate('document.fonts.ready');
  };
  const follow = async (selector) => {
    await keyboardReach(selector);
    await key('Enter', 'Enter', 13);
  };
  for (const [device, width, height] of [
    ['wide-desktop', 1920, 1080],
    ['desktop', 1280, 800],
    ['tablet', 820, 1024],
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
    if (process.argv.includes('--guide-only')) {
      await go('guide');
      if (device === 'wide-desktop') {
        await evaluate(`(async () => {
          const {mountCourseGuide}=await import('/src/features/entry/guide-screen.js');
          mountCourseGuide(document.querySelector('#app'), {getItem: () => null});
        })()`);
        await waitFor('!!document.querySelector(".guide-empty")');
        assert.deepEqual(
          await evaluate("Array.from(document.querySelectorAll('.guide-empty a'),a=>a.search)"),
          ['?view=play&story=1', '?view=workspace'],
        );
        await shot('guide-empty');
      }
    } else {
      await go('home');
      await waitFor('document.querySelectorAll("main .paper-title").length === 5');
      assert(
        await evaluate(
          '!!document.querySelector("#water-scene") && !document.querySelector("#public-page")',
        ),
        'The painting uses its own section menu',
      );
      assert(
        await evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),
        'Painting fits the viewport',
      );
      await keyboardReach('#scenario .paper-title');
      await key('Enter', 'Enter', 13);
      assert(
        await evaluate(
          'document.querySelector("#scenario .paper-title").getAttribute("aria-expanded") === "true"',
        ),
        'Keyboard activation opens the paper details',
      );
      await accessibleScreen(device + ' painting');
      await shot(device + '-painting-menu');

      await go('guide');
      assert.equal(
        await evaluate('document.getElementById("public-page").value'),
        'guide',
        'The studio keeps its current page chooser',
      );
      await follow('a.brand');
      await waitFor('!!document.querySelector("#workspace .paper-title")');
      await keyboardReach('#workspace .paper-title');
      await key('Enter', 'Enter', 13);
      await shot(device + '-painting-workshop');

      await go('about');
      assert(
        await evaluate(`(() => {
      const button = document.querySelector('.info-sidebar button[aria-current]');
      const s = getComputedStyle(button);
      return s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.textDecorationLine.includes('underline')
        && s.textDecorationColor === 'rgb(217, 143, 6)'
        && parseFloat(getComputedStyle(document.querySelector('.info-copy p')).fontSize) >= 18;
    })()`),
        'Information topics use an underline and readable body type',
      );

      await go('lab&page=1');
      assert.equal(
        await evaluate('document.querySelectorAll(".lab-card").length'),
        width < 700 ? 1 : 2,
        'Page URLs preserve a bounded set of ideas',
      );
      assert(
        await evaluate(
          `(()=>{const footer=document.querySelector('.lab-footer').getBoundingClientRect();return footer.top>=0 && footer.bottom<=innerHeight+1;})()`,
        ),
        'Idea Lab keeps paging controls visible',
      );
      assert(
        await evaluate(`(() => {
      const gutter = parseFloat(getComputedStyle(document.body).getPropertyValue('--editorial-gutter'));
      return ['.lab-heading h1', '#idea-search', '.lab-card h2'].every(selector => Math.abs(document.querySelector(selector).getBoundingClientRect().left - gutter) < 1);
    })()`),
        'Lab title, search, and ideas have the same left edge',
      );
      assert(
        await evaluate(`(() => {
        const items = [...document.querySelectorAll('.lab-card')];
        const rects = items.map(el => el.getBoundingClientRect());
        return items.every(el => {
          const copy = el.querySelector('div').getBoundingClientRect();
          const action = el.querySelector('.lab-button').getBoundingClientRect();
          return Math.abs(action.left - copy.left) < 1 && action.top >= copy.bottom
            && action.top - copy.bottom <= 20 && action.height >= 44;
        }) && (innerWidth >= 700
          ? Math.abs(rects[0].top - rects[1].top) < 1 && rects[1].left > rects[0].right
          : rects.length===1)
          && document.documentElement.scrollWidth <= innerWidth;
      })()`),
        'Idea starters use available columns and keep Explore next to each description',
      );
      if (width === 1920) {
        assert(
          await evaluate(
            `([...document.querySelectorAll('.lab-card .lab-button')].filter(el => el.getBoundingClientRect().bottom <= innerHeight).length === 2)`,
          ),
          'Full-screen Idea Lab shows both complete idea actions',
        );
      }
      await shot(device + '-lab-hero');
    }

    await evaluate(`(async () => {
      const { freshWorkspace, saveWorkspace } = await import('/src/features/workspace/storage.js');
      const state = freshWorkspace();
      state.designPanel = 'revision';
      state.teacher.directions = 'Compare two cases.';
      state.design.sourceDirections = state.teacher.directions;
      state.design.revision = 'Compare two cases and explain a decision using evidence.';
      state.creative.rubric.requested = false;
      saveWorkspace(state);
      const { initialState, saveState } = await import('/src/app/storage.js');
      const { discussionOpening } = await import('/src/features/opening/content.js');
      saveState(initialState(discussionOpening));
    })()`);
    await go('guide');
    await waitFor('document.querySelectorAll(".guide-entry").length === 2');
    const librarySave = await evaluate('JSON.stringify({...localStorage})');
    const libraryLayout = await evaluate(`(() => {
      const entries = [...document.querySelectorAll('.guide-entry')];
      const rects = entries.map(el => el.getBoundingClientRect());
      const intro = document.querySelector('.notebook-art').getBoundingClientRect();
      const heading = document.querySelector('.guide-heading').getBoundingClientRect();
      return {
        entries: rects.map(r => r.toJSON()), intro: intro.toJSON(), heading: heading.toJSON(),
        nearby: entries.every(el => {
          const copy = el.querySelector('.guide-entry-copy').getBoundingClientRect();
          const actions = el.querySelector('.guide-entry-actions').getBoundingClientRect();
          return Math.abs(actions.left - copy.left) < 1 && actions.top >= copy.bottom
            && actions.top - copy.bottom <= 24;
        }),
        touchTargets: entries.every(el => [...el.querySelectorAll('a,button')].every(action => action.getBoundingClientRect().height >= 44)),
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    })()`);
    assert(
      libraryLayout.nearby && libraryLayout.touchTargets && !libraryLayout.overflow,
      'Each saved design keeps its actions beside the content with full touch targets: ' +
        JSON.stringify(libraryLayout),
    );
    assert(libraryLayout.entries[1].top >= libraryLayout.entries[0].bottom - 1);
    assert(
      width > 800
        ? libraryLayout.intro.right <= libraryLayout.heading.left
        : libraryLayout.intro.bottom <= libraryLayout.heading.top,
    );
    await accessibleScreen(device + ' guide library');
    await shot(device + '-guide-library');
    if (device === 'desktop') {
      await send('Input.dispatchMouseEvent', {type:'mouseMoved', x:235, y:355});
      await waitFor("document.querySelector('.notebook-art canvas').getContext('2d').getImageData(235,291,1,1).data[3] > 0");
      await shot('guide-ripple');
    }
    await evaluate("document.querySelector('.notebook-art').click()");
    await waitFor(`(() => {
      const canvas=document.querySelector('.notebook-art canvas');
      return canvas.getContext('2d').getImageData(canvas.width/2,canvas.height/2,1,1).data[3]>240;
    })()`);
    if (device === 'desktop') await shot('guide-relief');
    await evaluate("document.querySelector('.notebook-art').click()");
    await evaluate("document.querySelector('#guide-tab-completed').click()");
    await waitFor("!!document.querySelector('[data-show-all]')");
    await evaluate("document.querySelector('[data-show-all]').click()");
    assert(
      await evaluate(`(() => {
      const back=document.querySelector('.guide-return');
      return !document.querySelector('#site-menu-toggle') && back.search === '?view=home' &&
        back.getBoundingClientRect().right <= innerWidth && back.offsetHeight >= 44;
    })()`),
      'Course Guide has a direct return link that fits the header',
    );
    await follow('[data-guide-index="0"]');
    await waitFor('!!document.querySelector("iframe[data-ready]")');
    await key('Escape', 'Escape', 27);
    await waitFor('!document.querySelector("dialog[open]")');
    assert.equal(
      await evaluate('JSON.stringify({...localStorage})'),
      librarySave,
      'Library and preview preserve both saved designs',
    );
    if (width === 1920 || width === 320) {
      await evaluate(`(async () => {
        const { readWorkspace, saveWorkspace } = await import('/src/features/workspace/storage.js');
        const state = readWorkspace().state;
        state.teacher.subject = 'Comparing community priorities and explaining a decision with evidence';
        state.teacher.learningGoal = 'Compare competing priorities, explain the evidence supporting a decision, and use a classmate’s question to revise or defend the proposal.';
        saveWorkspace(state);
      })()`);
      await go('guide');
      assert(
        await evaluate(`(() => {
        return [...document.querySelectorAll('.guide-entry')].every(el => {
          const copy = el.querySelector('.guide-entry-copy').getBoundingClientRect();
          const actions = el.querySelector('.guide-entry-actions').getBoundingClientRect();
          return actions.top >= copy.bottom && actions.top - copy.bottom <= 24;
        }) && document.documentElement.scrollWidth <= innerWidth;
      })()`),
        'Different title and summary lengths keep each action group next to its own content',
      );
      await accessibleScreen(device + ' long guide library');
      await shot(device + '-guide-library-long');
      await evaluate(
        `localStorage.setItem('promptcraft_assignment_workspace_v1', ${JSON.stringify(JSON.parse(librarySave).promptcraft_assignment_workspace_v1)})`,
      );
    }
    if (process.argv.includes('--guide-only')) {
      await evaluate(`(async()=>{
        const {renderGuideLibrary}=await import('/src/features/entry/guide-screen.js');
        const {freshWorkspace}=await import('/src/features/workspace/storage.js');
        const entries=['Making peer feedback meaningful','Comparing community priorities','Designing an accessible discussion','Evaluating claims','Group projects','Sharing field notes'].map((title,i)=>{
          const state=freshWorkspace();
          state.workspace.assignmentTitle=title;
          state.teacher.subject=i%2?'Introduction to Psychology':'Business Communication';
          state.finalCheck.approved=i%3===1;
          return {path:i%2?'workspace':'play',title:i%2?'Workshop':'Guided scenario',state};
        });
        renderGuideLibrary(document.querySelector('#app'),entries);
      })()`);
      await shot(device + '-six-assignments');
      await evaluate("document.querySelector('#guide-tab-progress').focus()");
      await key('ArrowRight', 'ArrowRight', 39);
      assert.equal(
        await evaluate("document.querySelectorAll('.guide-entry:not([hidden])').length"),
        2,
      );
      await evaluate("document.querySelector('#guide-tab-progress').click()");
      assert.equal(
        await evaluate("document.querySelectorAll('.guide-entry:not([hidden])').length"),
        4,
      );
      await follow('.guide-return');
      await waitFor('!!document.querySelector("#guide .paper-title")');
      continue;
    }
    await go('workspace&build=draft&mockBabbage=1');
    await waitFor('!!document.querySelector("#revision")');
    assert(
      await evaluate(`(() => {
      const gutter = parseFloat(getComputedStyle(document.body).getPropertyValue('--editorial-gutter'));
      const header = document.querySelector('.app-header').getBoundingClientRect();
      const tabs = [...document.querySelectorAll('.workspace-tabs button')].map(el => el.getBoundingClientRect());
      const brand = document.querySelector('.brand').getBoundingClientRect();
      const fields = document.querySelector('.build-page-fields');
      const fieldBounds = fields.getBoundingClientRect();
      const papers = [...fields.querySelectorAll('.build-section:not([hidden])')].map(el => el.getBoundingClientRect());
      return Math.abs(header.right - innerWidth) < 1 && Math.abs(document.getElementById('app').getBoundingClientRect().right - innerWidth) < 1
        && Math.abs(brand.left - gutter) < 1 && Math.abs(tabs[0].left - gutter) < 1
        && papers.length === 1 && papers.every(paper => paper.left >= fieldBounds.left && paper.right <= fieldBounds.right)
        && fields.scrollWidth <= fields.clientWidth + 1
        && tabs[1].left - tabs[0].right >= 12
        && Math.abs((tabs[1].left - tabs[0].right) - (tabs[2].left - tabs[1].right)) < 1;
    })()`),
      'Studio fills the viewport, aligns navigation, and keeps the current Build section inside the available area',
    );
    assert(
      await evaluate('!document.querySelector(".workspace-action-bar [data-dropdown-toggle]")'),
      'Activity tools do not compete with the footer',
    );
    const before = await evaluate('localStorage.getItem("promptcraft_assignment_workspace_v1")');
    await follow('#site-menu-toggle');
    assert(
      await evaluate(`document.querySelector('#site-menu-toggle').dataset.closedLabel === 'Menu'
      && [...document.querySelectorAll('#site-menu-panel [data-help-secondary]')].every(el => el.hidden)
      && document.querySelector('#site-menu-panel [data-action="restart-module"]').hidden`),
      'Project menus omit informational pages and reset commands',
    );
    assert(
      await evaluate(
        '!!document.querySelector("#site-menu-panel [data-current-activity-tools] [data-workspace-view=preview]")',
      ),
      'Help contains current task actions',
    );
    await accessibleScreen(device + ' Help');
    assert(
      await evaluate(`(() => {
      const panel = document.getElementById('site-menu-panel');
      const groups = [...panel.querySelectorAll('.site-menu-group')].filter(el => el.getClientRects().length);
      const actions = [...panel.querySelectorAll('a,button')].filter(el => el.getClientRects().length);
      return groups.every(el => el.querySelector('strong'))
        && actions.every(el => el.getBoundingClientRect().height >= 44)
        && panel.getBoundingClientRect().bottom <= innerHeight
        && panel.scrollWidth <= panel.clientWidth;
    })()`),
      'Menu groups have headings, full touch targets, and fit the viewport',
    );
    await follow('#site-menu-panel [data-site-project-tools]');
    await waitFor('!!document.querySelector("[data-project-file-input]")');
    assert(
      await evaluate(
        `!document.querySelector('#workspace-panel [data-action="open-references"]') && !!document.querySelector('#workspace-panel [data-action="reset-workspace"]')`,
      ),
      'Reset belongs to Project tools; resources stay in the contextual menu',
    );
    await follow('.studio-back button');
    await waitFor('!!document.querySelector("#revision")');
    await follow('#site-menu-toggle');
    await shot(device + '-help-activity-tools');
    await follow('#site-menu-panel [data-workspace-view=preview]');
    await waitFor('!!document.querySelector(".workspace-reading-preview")');
    assert(
      await evaluate(
        'document.querySelector(".workspace-reading-preview").textContent.includes("Compare two cases")',
      ),
      'Help preview opens the actual working draft',
    );
    await follow('.studio-next [data-workspace-view=work]');
    await waitFor('!!document.querySelector("#revision")');
    assert.equal(
      await evaluate('localStorage.getItem("promptcraft_assignment_workspace_v1")'),
      before,
      'Preview through Help preserves saved work',
    );
    await follow('#site-menu-toggle');
    await key('Escape', 'Escape', 27);
    assert(
      await evaluate(
        'document.activeElement.id === "site-menu-toggle" && document.getElementById("site-menu-panel").hidden',
      ),
      'Help Escape restores focus',
    );
    await shot(device + '-studio-draft');
    if (width === 1280) {
      const blockedNavigation = await evaluate(`(() => {
        const original = Storage.prototype.setItem;
        const href = location.href;
        const draft = document.querySelector('#revision').textContent;
        Storage.prototype.setItem = function(key, value) {
          if (key === 'promptcraft_assignment_workspace_v1') throw new DOMException('Fixture blocked save', 'QuotaExceededError');
          return original.call(this, key, value);
        };
        try {
          const chooser = document.getElementById('public-page');
          chooser.value = 'guide';
          chooser.dispatchEvent(new Event('change', {bubbles:true}));
          return {sameLocation: location.href === href, value: chooser.value,
            sameDraft: document.querySelector('#revision')?.textContent === draft,
            notice: document.querySelector('.save-notice')?.textContent.trim()};
        } finally { Storage.prototype.setItem = original; }
      })()`);
      assert(
        blockedNavigation.sameLocation &&
          blockedNavigation.value === 'workspace' &&
          blockedNavigation.sameDraft &&
          blockedNavigation.notice,
        'Page chooser honors blocked-save protection and restores the current destination: ' +
          JSON.stringify(blockedNavigation),
      );
    }
    await evaluate(`document.querySelector('[data-design-page="start"]').click()`);
    await waitFor('document.querySelector("#workspace-section-picker").value === "start"');
    assert.equal(
      await evaluate(`document.querySelector('.studio-next button').textContent.trim()`),
      'Next: Course & learners',
      'Next action names its destination',
    );
    // The footer advances the currently visible section.
    await evaluate('document.querySelector(".studio-next button").focus({preventScroll:true})');
    await key('Enter', 'Enter', 13);
    await waitFor('document.querySelector("#workspace-section-picker").value === "subject"');
    assert.equal(
      await evaluate(`document.querySelector('#workspace-section-picker').value`),
      'subject',
      'Next action and section menu stay synchronized',
    );
    await accessibleScreen(device + ' next section');
    await shot(device + '-next-section');
    await evaluate('document.querySelector("#site-menu-toggle").focus({preventScroll:true})');
    await key('Enter', 'Enter', 13);
    assert(
      await evaluate(`(() => {
      const panel = document.getElementById('site-menu-panel');
      return !panel.querySelector('[data-current-activity-tools]')
        && !panel.querySelector('[data-action="restart-module"]').getClientRects().length
        && [...panel.querySelectorAll('.site-menu-work button,.site-menu-information :is(a,button)')].filter(el => el.getClientRects().length).length === 3
        && [...panel.querySelectorAll('.story-pages a')].filter(el => el.getClientRects().length)
          .map(el => el.textContent).join('|') === 'Home|Guided Scenario|Babbage’s Idea Lab|Course Guide';
    })()`),
      'Course menu separates project tools and help from navigation and omits the current workspace',
    );
    await shot(device + '-course-tools');
    await key('Escape', 'Escape', 27);
    await evaluate(`document.querySelector('[data-design-page="ai-use"]').click()`);
    await waitFor('document.querySelector("#workspace-section-picker").value === "ai-use"');
    assert(
      await evaluate(`(() => {
      const fields = document.querySelector('.workspace-page > .design-page-fields').getBoundingClientRect();
      const footer = document.querySelector('.workspace-action-bar').getBoundingClientRect();
      const next = document.querySelector('.studio-next button').getBoundingClientRect();
      return fields.bottom <= footer.top + 1 && next.bottom <= innerHeight && next.left >= 0 && next.right <= innerWidth;
    })()`),
      'Long next destinations keep fields above the footer on compact screens',
    );
    await shot(device + '-long-next-destination');

    await evaluate('localStorage.removeItem("promptcraft_next_opening_v1")');
    await go('play&story=1');
    await waitFor('!!document.querySelector("[data-action=reveal-board]")');
    assert(
      await evaluate(`(() => {
      const back = document.querySelector('.nav-button--back');
      return back.disabled && getComputedStyle(back).opacity === '1'
        && document.querySelector('.scene-progress').getAttribute('aria-valuenow') === '1';
    })()`),
      'Current story step is marked and disabled Back stays readable',
    );
    await follow('[data-action=reveal-board]');
    await follow('[data-action=next]');
    assert(
      await evaluate(
        `document.querySelector('.scene-progress').getAttribute('aria-valuenow') === '2' && getComputedStyle(document.querySelector('.scene-progress-fill')).width !== '0px'`,
      ),
      'The quiet progress line advances to the second step',
    );
    await shot(device + '-story-progress');
    console.log(
      device +
        ' PASS: shared margins, full-bleed hero, twelve ideas, consistent navigation, Help actions, saved-work preservation, and story styling.',
    );
  }
};
