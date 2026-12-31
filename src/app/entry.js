import { mountPaintingNavigation } from '../shared/painting-navigation.js';
import { rememberPath } from '../features/workspace/storage.js';
import { infoPages } from '../features/entry/info-screen.js';
import { mountDropdowns } from '../shared/dropdown.js';
import { mountPublicNavigation, syncPublicNavigation } from '../shared/public-navigation.js';
import { openReferences } from '../shared/reference-dialog.js';
mountDropdowns();
mountPublicNavigation();
const references = document.querySelector('.header-actions [data-action="open-references"]');
references.addEventListener('click', () =>
  openReferences(
    references.closest('#site-menu-panel')
      ? document.getElementById('site-menu-toggle')
      : references,
  ),
);
const params = new URLSearchParams(window.location.search);
const requested = params.get('view');
const view = [
  'home',
  'play',
  'lab',
  'workspace',
  'scenario',
  'guide',
  ...infoPages.map(([id]) => id),
].includes(requested)
  ? requested
  : 'home';
document.body.dataset.appView = view === 'scenario' ? 'workspace' : view;
const app = document.getElementById('app');
if (['home', 'guide', 'lab', ...infoPages.map(([id]) => id)].includes(view))
  document.body.dataset.infoReader = '';
syncPublicNavigation(view);
const restart = document.querySelector('[data-action="restart-module"]');
if (params.get('mockBabbage') === '1')
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="?"]');
    if (!link) return;
    const url = new URL(link.href);
    url.searchParams.set('mockBabbage', '1');
    link.href = url.href;
  });
if (restart) restart.hidden = view !== 'play';
if (view === 'play') {
  const actions = document.querySelector('.header-actions');
  const menu = actions.querySelector('.site-menu');
  const project = restart.parentElement;
  const help = references.parentElement;
  const wide = matchMedia('(min-width: 700px)');
  function layoutStoryActions() {
    const toggle = menu.querySelector('#site-menu-toggle');
    if (toggle.getAttribute('aria-expanded') === 'true') toggle.click();
    if (wide.matches) actions.append(restart, references);
    else {
      project.append(restart);
      help.append(references);
    }
    menu.hidden = wide.matches;
  }
  layoutStoryActions();
  wide.addEventListener('change', layoutStoryActions);
}
document
  .querySelector('.skip-link')
  ?.setAttribute(
    'href',
    view === 'play'
      ? '#scene-title'
      : ['workspace', 'scenario'].includes(view)
        ? '#setup-title'
        : '#entry-title',
  );
if (view === 'play') {
  rememberPath('play');
  const { readScenarioStudio } = await import('../features/workspace/scenario-storage.js');
  const scenarioState = readScenarioStudio();
  if ((!scenarioState.needsIntro && params.get('story') !== '1') || scenarioState.error) {
    const destination = new URL(window.location.href);
    destination.searchParams.set('view', 'scenario');
    window.location.replace(destination);
  } else await import('./app.js');
} else if (view === 'workspace' || view === 'scenario') {
  rememberPath(view === 'scenario' ? 'play' : 'workspace');
  const { mountWorkspace } = await import('../features/workspace/controller.js');
  mountWorkspace(app, params, { scenario: view === 'scenario' });
} else {
  if (references) references.hidden = true;
  if (view === 'guide') {
    const back = document.createElement('a');
    back.className = 'guide-return';
    back.href = '?view=home';
    back.innerHTML =
      '<span aria-hidden="true">← </span><span class="guide-return-prefix">Back to </span>Main menu';
    document.querySelector('.header-actions').replaceChildren(back);
    const { mountCourseGuide } = await import('../features/entry/guide-screen.js');
    mountCourseGuide(app);
  } else if (infoPages.some(([id]) => id === view) || view === 'home') {
    const { mountInformation } = await import('../features/entry/controller.js');
    mountInformation(app, view);
  } else {
    const { mountIdeaLab } = await import('../features/idea-lab/controller.js');
    mountIdeaLab(app, params);
  }
}

const pageHeading = app.querySelector('h1');
if (pageHeading) document.title = `PromptCraft | ${pageHeading.textContent.trim()}`;

mountPaintingNavigation();

// Continue the final light frame until the classroom can be painted underneath.
const root = document.documentElement;
if (root.dataset.arrival === 'light') {
  const reveal = async () => {
    const background = new Image();
    background.src = 'assets/backgrounds/classroom.webp';
    const portraits = [...app.querySelectorAll('img')];
    await Promise.race([
      Promise.allSettled([
        document.fonts.ready,
        background.decode(),
        ...portraits.map((img) => img.decode()),
      ]),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
    let begin;
    function fade(now) {
      begin ??= now;
      const t = Math.min(1, (now - begin) / 700);
      root.style.setProperty('--arrival-opacity', String(1 - t * t * (3 - 2 * t)));
      if (t < 1) requestAnimationFrame(fade);
      else {
        delete root.dataset.arrival;
        root.style.removeProperty('--arrival-opacity');
        root.style.removeProperty('background-color');
      }
    }
    requestAnimationFrame(fade);
  };
  reveal();
}
