import { mountPaintingSurface } from '../painting/surface.js';
import { STORAGE_KEY } from '../../app/storage.js';
import { readScenarioStudio } from '../workspace/scenario-storage.js';
import { discussionOpening } from '../opening/content.js';
import { readWorkspace } from '../workspace/storage.js';
import { openGuidePreview } from '../design/guide-preview.js';
import { escapeHTML as e } from '../../shared/html.js';
// Read existing snapshots only. Visiting the guide never changes progress or the resume path.
export function mountCourseGuide(app, storage = window.localStorage) {
  const entries = [];
  let notice = '';
  try {
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) || 'null');
    if (raw) {
      if (
        raw.version !== 1 ||
        raw.scenarioId !== discussionOpening.id ||
        raw.contentVersion !== discussionOpening.contentVersion ||
        !discussionOpening.scenes.some((scene) => scene.id === raw.sceneId)
      )
        throw Error('Invalid save');
      const scenario = readScenarioStudio(storage);
      if (scenario.error) throw Error(scenario.error);
      entries.push({
        path: scenario.needsIntro ? 'play' : 'scenario&build=draft',
        title: 'Guided scenario',
        state: scenario.state,
      });
    }
  } catch {
    notice = 'Your scenario save could not be read. It has not been changed.';
  }
  const workspace = readWorkspace(storage);
  if (workspace.exists)
    entries.push({ path: 'workspace', title: 'Workshop', state: workspace.state });
  return renderGuideLibrary(app, entries, [notice, workspace.error].filter(Boolean).join(' '));
}

function assignmentRow(entry, index) {
  const { workspace, teacher, finalCheck } = entry.state;
  const completed = finalCheck.approved;
  const workshop = entry.path === 'workspace';
  const title =
    workspace?.assignmentTitle?.trim() ||
    workspace?.selectedDirection?.title ||
    teacher.subject?.trim() ||
    (workshop ? 'Untitled assignment' : 'Give the discussion a job');
  const course = teacher.subject?.trim();
  const summary = teacher.learningGoal?.trim();
  const resume = `<a class="action-link${completed ? '' : ' primary'}" href="?view=${e(entry.path)}">${completed ? 'Edit design' : workshop ? 'Resume Workshop' : 'Resume scenario'}</a>`;
  const preview = `<button type="button"${completed ? ' class="primary"' : ''} data-guide-index="${index}" aria-label="${completed ? 'Open guide' : 'Preview draft'} for ${e(title)}">${completed ? 'Open guide' : 'Preview draft'}</button>`;
  return `<article class="guide-entry" aria-labelledby="guide-entry-${index}" data-status="${completed ? 'completed' : 'progress'}">
    <div class="guide-entry-copy">
      <p class="guide-entry-status">${e(entry.title)} <span>·</span> ${completed ? 'Completed' : 'In progress'}</p>
      <h2 id="guide-entry-${index}">${e(title)}</h2>
      ${course && course !== title ? `<p class="guide-course">${e(course)}</p>` : ''}
      ${summary ? `<p>${e(summary.slice(0, 180))}${summary.length > 180 ? '…' : ''}</p>` : ''}
    </div>
    <div class="guide-entry-actions">${completed ? preview + resume : resume + preview}</div>
  </article>`;
}

export function renderGuideLibrary(app, entries, notice = '') {
  const completed = entries.filter((entry) => entry.state.finalCheck.approved).length;
  const filters = [
    ['all', 'All<span class="assignment-label"> assignments</span>', entries.length],
    ['progress', 'In progress', entries.length - completed],
    ['completed', 'Completed', completed],
  ];
  app.innerHTML = `<section class="course-guide-shell" aria-labelledby="entry-title">
    <button type="button" class="notebook-art" data-relief="assets/living-painting/course-relief.webp" aria-label="Reveal a drawing of the assembled Difference Engine across the open notebook" aria-pressed="false">
      <img src="assets/living-painting/course-notebook.webp" alt=""><canvas aria-hidden="true"></canvas>
    </button>
    <div class="guide-library">
      <header class="guide-heading"><h1 id="entry-title" tabindex="-1">Course Guide</h1>
        <p>${entries.length ? 'Resume a draft or open a completed assignment.' : 'Your assignments will appear here as you use PromptCraft.'}</p>
      </header>
      <div class="guide-tabs" role="tablist" aria-label="Filter assignments">
        ${filters.map(([id, label, count]) => `<button type="button" role="tab" id="guide-tab-${id}" aria-controls="guide-results" data-filter="${id}">${label} <span>${count}</span></button>`).join('')}
      </div>
      <div id="guide-results" role="tabpanel" tabindex="0">
        <p role="status" data-guide-notice>${e(notice)}</p>
        <div class="guide-list">${entries.map(assignmentRow).join('')}</div>
        <div class="guide-empty"></div>
      </div>
      <footer class="guide-library-note"><p>Saved in this browser. Download a guide from your workspace to keep a copy.</p></footer>
    </div>
  </section>`;
  const art = app.querySelector('.notebook-art');
  const cleanup = mountPaintingSurface(art);
  const panel = app.querySelector('#guide-results');
  const tabs = [...app.querySelectorAll('[role=tab]')];
  const rows = [...panel.querySelectorAll('.guide-entry')];
  const empty = panel.querySelector('.guide-empty');
  function select(index) {
    const [filter, , count] = filters[index];
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(index === i));
      tab.tabIndex = index === i ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', tabs[index].id);
    rows.forEach((row) => (row.hidden = filter !== 'all' && row.dataset.status !== filter));
    empty.hidden = !!count;
    if (!count) {
      empty.innerHTML = !entries.length
        ? `<h2>Start your first assignment</h2><p>Try a teaching scenario or bring your own activity to the Workshop.</p>
          <div class="guide-entry-actions"><a class="action-link primary" href="?view=play&amp;story=1">Start guided scenario</a><a class="action-link" href="?view=workspace">Open Workshop</a></div>`
        : `<h2>${filter === 'completed' ? 'No completed assignments yet' : 'No drafts in progress'}</h2>
          <p>${filter === 'completed' ? 'Approve an assignment in Review to see it here.' : 'All your saved assignments are complete.'}</p>
          <button type="button" data-show-all>Show all assignments</button>`;
    }
    panel.scrollTop = 0;
  }
  tabs.forEach((tab, index) => {
    tab.onclick = () => select(index);
    tab.onkeydown = (event) => {
      const next = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      tabs[next].focus();
    };
  });
  select(0);
  panel.onclick = async (event) => {
    if (event.target.closest('[data-show-all]')) {
      select(0);
      tabs[0].focus();
      return;
    }
    const button = event.target.closest('[data-guide-index]');
    if (!button) return;
    await openGuidePreview(entries[Number(button.dataset.guideIndex)].state, app);
    document
      .querySelector('.guide-preview')
      ?.addEventListener('close', () => button.focus(), { once: true });
  };
  return cleanup;
}
