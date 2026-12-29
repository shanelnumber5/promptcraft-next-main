import { mountPaintingSurface } from './surface.js';
function mountDetails(page) {
  const content = page.querySelector('.info-description');
  const controls = document.createElement('div');
  controls.className = 'detail-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Project slideshow');
  content.before(controls);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0,
    timer,
    playing = !reduced.matches;
  const slides = [...content.querySelectorAll('h3')].map((heading, index) => {
    const button = document.createElement('button');
    button.textContent = heading.textContent;
    button.onclick = () => show(index, false);
    controls.append(button);
    const slide = document.createElement('section');
    slide.append(heading, heading.nextElementSibling);
    content.append(slide);
    return { button, slide };
  });
  const toggle = document.createElement('button');
  controls.append(toggle);
  toggle.onclick = () => show(current, !playing);
  function show(index, auto) {
    clearTimeout(timer);
    current = (index + slides.length) % slides.length;
    playing = auto;
    toggle.textContent = auto ? 'Pause slideshow' : 'Play slideshow';
    content.setAttribute('aria-live', auto ? 'off' : 'polite');
    slides.forEach(({ button, slide }, i) => {
      button.setAttribute('aria-pressed', String(i === current));
      slide.hidden = i !== current;
    });
    if (auto) timer = setTimeout(() => show(current + 1, true), 15000);
  }
  controls.onkeydown = (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    show(current + (event.key === 'ArrowRight' ? 1 : -1), false);
    slides[current].button.focus();
  };
  let start;
  content.ontouchstart = (event) => {
    start = event.touches[0];
  };
  content.ontouchend = (event) => {
    if (!start) return;
    const end = event.changedTouches[0],
      dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - start.clientY))
      show(current + (dx < 0 ? 1 : -1), false);
    start = null;
  };
  const pause = () => show(current, false);
  reduced.addEventListener('change', pause);
  show(0, playing);
  return () => {
    clearTimeout(timer);
    reduced.removeEventListener('change', pause);
  };
}

export function mountPaintingInformation() {
  let stopSlides;
  const dialog = document.querySelector('dialog'),
    body = document.querySelector('#dialog-body');
  dialog.querySelector('.close').onclick = () =>
    dialog.close(dialog.classList.contains('info-dialog') ? 'home' : '');
  let cleanupArt,
    lastInfoFocus = null,
    launchPath = null,
    tab = 'about';
  function openInfo() {
    lastInfoFocus = document.activeElement;
    launchPath = null;
    tab = new URLSearchParams(location.search).get('info') === 'play' ? 'play' : 'about';
    dialog.classList.add('info-dialog');
    dialog.setAttribute('aria-labelledby', 'info-title');
    const back = dialog.querySelector('.close');
    back.removeAttribute('aria-label');
    back.textContent = '← Back to main menu';
    document.body.classList.add('info-open');
    body.innerHTML =
      '<div class="info-layout"><div class="info-art" aria-label="Interactive painting"><img class="info-painting" alt="" src="assets/living-painting/guide-painting.webp"><canvas class="info-texture" aria-hidden="true"></canvas><span class="info-art-help" aria-hidden="true">Move across the painting to reveal the white relief</span><button class="info-white" aria-pressed="false">Reveal white</button></div><div class="info-copy"><nav class="info-tabs" role="tablist" aria-label="Information"><button class="info-tab" id="info-tab-about" role="tab" aria-controls="info-panel" data-info-tab="about">About</button><button class="info-tab" id="info-tab-play" role="tab" aria-controls="info-panel" data-info-tab="play">How to play</button><button class="info-tab" id="info-tab-details" role="tab" aria-controls="info-panel" data-info-tab="details">Project details</button></nav><div class="info-pane" id="info-panel" role="tabpanel"><section class="info-page" aria-labelledby="info-title"></section></div></div></div>';
    body.querySelector('.info-copy').append(back);
    const tabButtons = [...body.querySelectorAll('[data-info-tab]')];
    tabButtons.forEach((b, i) => {
      b.onclick = () => {
        tab = b.dataset.infoTab;
        renderInfo(true);
      };
      b.onkeydown = (e) => {
        let next = i;
        if (e.key === 'ArrowRight') next = (i + 1) % tabButtons.length;
        else if (e.key === 'ArrowLeft') next = (i + tabButtons.length - 1) % tabButtons.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabButtons.length - 1;
        else return;
        e.preventDefault();
        tab = tabButtons[next].dataset.infoTab;
        renderInfo(false);
        tabButtons[next].focus();
      };
    });

    const art = body.querySelector('.info-art');
    cleanupArt = mountPaintingSurface(art);
    renderInfo(false);
    dialog.showModal();
    body.querySelector('h2').focus({ preventScroll: true });
  }
  function renderInfo(focus) {
    stopSlides?.();
    stopSlides = null;
    const page = body.querySelector('.info-page');
    const pane = body.querySelector('.info-pane');
    pane.setAttribute('aria-labelledby', 'info-tab-' + tab);
    pane.scrollTop = 0;
    pane.tabIndex = 0;
    body.querySelectorAll('[data-info-tab]').forEach((b) => {
      const selected = tab === b.dataset.infoTab;
      b.setAttribute('aria-selected', String(selected));
      b.tabIndex = selected ? 0 : -1;
      if (selected) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });

    page.innerHTML =
      tab === 'about'
        ? '<h2 id="info-title" tabindex="-1">About PromptCraft</h2>' +
          '<div class="info-description"><p>PromptCraft is a playground for college instructors who design online learning activities.</p>' +
          '<p>Its purpose is to help instructors see how their design choices shape a student’s experience. What happens when you change the format of a discussion, the timing of feedback, or the way students show what they’ve learned?</p>' +
          '<p>Instructors can try alternatives, hear from a simulated student, and explain which choices best support their learning goals.</p></div>'
        : tab === 'details'
          ? '<h2 id="info-title" tabindex="-1">Project details</h2><div class="info-description">' +
            '<h3>Creator</h3><p>Shanel Lara Locke, MFA, is an instructional designer in the Teaching &amp; Learning Center at Great Falls College Montana State University. PromptCraft brings together her work in faculty development, online course design, digital accessibility, and thoughtful AI use.</p>' +
            '<h3>Research</h3><p>PromptCraft is connected to Shanel’s Education Specialist work at Montana State University. The proposed study examines educators’ instructional-design reasoning through choices, explanations, revisions, and reflections. Playing or testing does not enroll you in research. Effectiveness has not been established.</p>' +
            '<h3>Project status</h3><p>PromptCraft is Shanel’s independent educational and scholarly project. Its content does not necessarily represent official positions of Great Falls College MSU, Montana State University, or the Montana University System.</p></div>'
          : '<h2 id="info-title" tabindex="-1">How to play</h2>' +
            '<div class="info-description"><ol>' +
            '<li><strong>Choose a starting point.</strong> In Guided Scenario, read Pixel’s example, consider Maya’s experience and make a teaching choice. In Workshop, bring your own assignment or rough idea. Idea Lab offers sample starting points. Both paths use Explore, Build and Review.</li>' +
            '<li><strong>Build your activity.</strong> Compare Babbage’s sketches with your learning goal and constraints. Keep, combine, revise or reject suggestions. Write student directions and plan timing, access, workload and feedback. Ask Maya for a simulated student’s perspective to spot unclear expectations.</li>' +
            '<li><strong>Review and save.</strong> Explain what you kept or changed and why. Review your activity and download your Course Guide. Each path saves separately in this browser. Download a project backup to switch devices.</li>' +
            '</ol><p>AI feedback uses Chat MT AI. Leave identifying student information out of your requests.</p></div>' +
            '<div class="guide-choices"><button class="info-primary" data-guide-start="scenario">Try a scenario</button><button class="info-primary" data-guide-start="workspace">Open the workspace</button></div>';
    page.querySelectorAll('[data-guide-start]').forEach((button) => {
      button.onclick = () => {
        launchPath = button.dataset.guideStart;
        dialog.close();
      };
    });
    if (tab === 'details') stopSlides = mountDetails(page);
    if (focus) page.querySelector('h2').focus({ preventScroll: true });
  }
  dialog.addEventListener('close', () => {
    if (!dialog.classList.contains('info-dialog')) return;
    stopSlides?.();
    stopSlides = null;
    cleanupArt();
    cleanupArt = null;
    const home = dialog.returnValue === 'home';
    dialog.returnValue = '';
    dialog.querySelector('.close').textContent = 'Close';
    dialog.classList.remove('info-dialog');
    dialog.removeAttribute('aria-labelledby');
    dialog.querySelector('.close').setAttribute('aria-label', 'Close preview');
    document.body.classList.remove('info-open');
    dialog.prepend(dialog.querySelector('.close'));
    body.innerHTML = '';
    const url = new URL(location.href);
    if (url.searchParams.has('info')) {
      url.searchParams.delete('info');
      history.replaceState(history.state, '', url);
    }
    if (home) {
      document.querySelector('.brand').click();
      document.querySelector('#main-links').focus({ preventScroll: true });
    } else lastInfoFocus?.focus({ preventScroll: true });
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
