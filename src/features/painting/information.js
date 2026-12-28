export function mountPaintingInformation() {
  const dialog = document.querySelector('dialog'),
    body = document.querySelector('#dialog-body');
  dialog.querySelector('.close').onclick = () => dialog.close();
  let lastInfoFocus = null,
    launchPath = null,
    tab = 'about',
    indices = { about: 0, play: 0 };
  const pages = {
    about: [
      [
        'About PromptCraft',
        'A creative instructional-design playground for online higher education instructors. Rethink a familiar activity, try another approach, and explain the choices behind your design. Pixel guides, Babbage offers possibilities, and Maya brings a simulated student perspective. You make the decisions.',
      ],
      [
        'Meet the developer',
        'Shanel Lara Locke, MFA, is an instructional designer in the Teaching & Learning Center at Great Falls College Montana State University. PromptCraft brings together her work in faculty development, online course design, digital accessibility, and thoughtful AI use.',
      ],
      [
        'Graduate work',
        'PromptCraft is connected to Shanel’s Education Specialist work at Montana State University. The proposed study examines educators’ instructional-design reasoning through choices, explanations, revisions, and reflections. Playing or testing does not enroll you in research. Effectiveness has not been established.',
      ],
      [
        'An independent project',
        'PromptCraft is Shanel’s educational and scholarly project. Its content does not necessarily represent official positions of Great Falls College MSU, Montana State University, or the Montana University System. The painting opens the same working design studio, Idea Lab, and Course Guide.',
      ],
    ],
    play: [
      [
        'Choose your path',
        'Guided Scenario begins with Pixel’s example. Read the dialogue, consider Maya’s experience, and make a teaching choice. Workshop starts with your own activity or rough idea. Both paths use Explore, Build, and Review. Idea Lab offers sample starting points.',
      ],
      [
        'Shape your activity',
        'Compare Babbage’s sketches with your learning goal and constraints. Keep, combine, revise, or reject suggestions. In Build, write student directions and plan timing, access, workload, and feedback. Maya’s optional simulated student perspective can help you spot unclear expectations.',
      ],
      [
        'Review and save',
        'Explain what you kept or changed and why. Review your activity and download its Course Guide. Each path saves separately in your browser. Download a project backup before changing devices. AI feedback uses Chat MT AI. Keep identifying student information out of requests.',
      ],
    ],
  };
  function openInfo() {
    lastInfoFocus = document.activeElement;
    launchPath = null;
    tab = new URLSearchParams(location.search).get('info') === 'play' ? 'play' : 'about';
    indices = { about: 0, play: 0 };
    dialog.classList.add('info-dialog');
    dialog.setAttribute('aria-labelledby', 'info-title');
    dialog.querySelector('.close').setAttribute('aria-label', 'Close information');
    document.body.classList.add('info-open');
    body.innerHTML =
      '<div class="info-layout"><div class="info-art" aria-label="Interactive painting"><img class="info-painting" alt="" src="assets/living-painting/guide-painting.webp"><span class="info-art-help" aria-hidden="true">Move across the painting to reveal</span><button class="info-white" aria-pressed="false">Reveal white</button></div><div class="info-copy"><nav class="info-tabs" role="tablist" aria-label="Information"><button class="info-tab" id="info-tab-about" role="tab" aria-controls="info-panel" data-info-tab="about">About PromptCraft</button><button class="info-tab" id="info-tab-play" role="tab" aria-controls="info-panel" data-info-tab="play">How to play</button></nav><div class="info-pane" id="info-panel" role="tabpanel"><nav class="info-topics" aria-label="About topics"></nav><section class="info-page" aria-labelledby="info-title"></section></div></div></div>';
    body.querySelector('.info-copy').append(dialog.querySelector('.close'));
    const tabButtons = [...body.querySelectorAll('[data-info-tab]')];
    tabButtons.forEach((b, i) => {
      b.onclick = () => {
        tab = b.dataset.infoTab;
        renderInfo(true);
      };
      b.onkeydown = (e) => {
        let next = i;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') next = 1 - i;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = 1;
        else return;
        e.preventDefault();
        tab = tabButtons[next].dataset.infoTab;
        renderInfo(false);
        tabButtons[next].focus();
      };
    });
    const white = body.querySelector('.info-white');
    white.onclick = () => {
      document.querySelector('.phone-reveal').click();
      syncWhite();
    };
    function syncWhite() {
      const control = document.querySelector('.phone-reveal'),
        on = control.getAttribute('aria-pressed') === 'true';
      white.setAttribute('aria-pressed', String(on));
      white.textContent = on ? 'Show painting' : 'Reveal white';
      white.parentElement.classList.toggle('guide-live-art', on);
    }
    syncWhite();
    renderInfo(false);
    dialog.showModal();
    body.querySelector('h2').focus({ preventScroll: true });
    window.dispatchEvent(new Event('promptcraft-resume'));
  }
  function renderInfo(focus) {
    const page = body.querySelector('.info-page');
    if (!page) return;
    const index = indices[tab],
      items = pages[tab],
      item = items[index],
      last = index === items.length - 1;
    const labels =
      tab === 'about'
        ? ['Purpose', 'Creator', 'Research', 'Project status']
        : ['Choose a path', 'Shape an activity', 'Review and save'];
    const topics = body.querySelector('.info-topics');
    topics.setAttribute('aria-label', tab === 'about' ? 'About topics' : 'How to play topics');
    topics.innerHTML = labels
      .map(
        (label, i) =>
          '<button type="button" data-info-topic="' +
          i +
          '"' +
          (i === index ? ' aria-current="step"' : '') +
          '>' +
          label +
          '</button>',
      )
      .join('');
    topics.querySelectorAll('button').forEach(
      (b) =>
        (b.onclick = () => {
          indices[tab] = Number(b.dataset.infoTopic);
          renderInfo(true);
        }),
    );
    body.querySelector('.info-pane').setAttribute('aria-labelledby', 'info-tab-' + tab);
    body.querySelectorAll('[data-info-tab]').forEach((b) => {
      const selected = tab === b.dataset.infoTab;
      b.setAttribute('aria-selected', String(selected));
      b.tabIndex = selected ? 0 : -1;
      if (selected) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    page.innerHTML =
      '<h2 id="info-title" tabindex="-1"></h2><div class="info-description"></div><div class="info-actions"><button class="info-back" data-info-back' +
      (index === 0 ? ' disabled' : '') +
      '>Back</button><span class="info-position" aria-label="Page ' +
      (index + 1) +
      ' of ' +
      items.length +
      '">' +
      (index + 1) +
      ' of ' +
      items.length +
      '</span><button class="info-primary" data-info-next' +
      (last && tab === 'play' ? ' hidden' : '') +
      '>' +
      (last ? (tab === 'about' ? 'How to play' : 'Return to menu') : 'Next') +
      '</button></div>';
    const intro = tab === 'about' && index === 0;
    page.classList.toggle('guide-introduction', intro);
    page.querySelector('h2').textContent = intro
      ? 'Good teaching leaves room to rethink.'
      : item[0];
    const sentences = item[1].match(/[^.!?]+[.!?]+(?:[’”])?|[^.!?]+$/g) || [item[1]],
      lead =
        tab === 'about' && index === 1
          ? sentences.splice(0, 1).join('')
          : sentences.splice(0, Math.min(2, sentences.length - 1)).join('');
    for (const text of [lead, sentences.join('')].filter(Boolean)) {
      const p = document.createElement('p');
      p.textContent = text.trim();
      page.querySelector('.info-description').append(p);
    }
    if (intro) {
      const introText =
        'PromptCraft is a place to try a different approach to an online activity. Test an idea, consider a student’s experience, and decide what fits your course.';
      const description = page.querySelector('.info-description');
      description.replaceChildren(
        Object.assign(document.createElement('p'), { textContent: introText }),
      );
      const choices = document.createElement('div');
      choices.className = 'guide-choices';
      choices.innerHTML =
        '<section><h3>Try a scenario</h3><p>Meet Maya and Pixel. Make a choice and see what changes.</p><button type="button" class="info-primary" data-guide-start="scenario">Try a scenario</button></section><section><h3>Bring your activity</h3><p>Start with an assignment you know and shape another possibility.</p><button type="button" class="guide-secondary" data-guide-start="workspace">Open the workspace</button></section>';
      description.after(choices);
      choices.querySelectorAll('[data-guide-start]').forEach(
        (b) =>
          (b.onclick = () => {
            launchPath = b.dataset.guideStart;
            dialog.close();
          }),
      );
      page.querySelector('.info-actions').hidden = true;
    }
    page.querySelector('[data-info-next]').onclick = () => {
      if (last) {
        if (tab === 'play') {
          dialog.close();
          return;
        }
        tab = 'play';
        indices.play = 0;
      } else indices[tab]++;
      renderInfo(true);
    };
    page.querySelector('[data-info-back]').onclick = () => {
      if (indices[tab] > 0) {
        indices[tab]--;
        renderInfo(true);
      }
    };
    if (focus) page.querySelector('h2').focus({ preventScroll: true });
  }
  dialog.addEventListener('close', () => {
    if (!dialog.classList.contains('info-dialog')) return;
    dialog.classList.remove('info-dialog');
    dialog.removeAttribute('aria-labelledby');
    dialog.querySelector('.close').setAttribute('aria-label', 'Close preview');
    document.body.classList.remove('info-open');
    dialog.prepend(dialog.querySelector('.close'));
    body.innerHTML = '';
    lastInfoFocus?.focus({ preventScroll: true });
    window.dispatchEvent(new Event('promptcraft-resume'));
    const path = launchPath;
    launchPath = null;
    if (path) {
      const trigger = document.querySelector('main [data-open=' + path + ']');
      if (trigger) trigger.click();
    }
  });
  return openInfo;
}
