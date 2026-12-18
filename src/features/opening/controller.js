import {
  updateDialoguePortrait,
  preloadDialoguePortraits,
} from '../../shared/dialogue-portrait.js';
import { discussionOpening } from './content.js?v=20261104-dialogue-feedback-3';
import { renderScene } from './screen.js';
import { loadState, saveState, initialState, sceneReady } from '../../app/storage.js';
import { resetScenarioStudio } from '../workspace/scenario-storage.js';
import { confirmRestart } from '../../shared/restart-dialog.js';
import { createNarrator } from '../../shared/narration.js';
import {
  updateNarrationControls as updateAudio,
  mountHeaderNarration,
} from '../../shared/narration-controls.js';
import { storyNarration } from './narration.js';

// The scenario owns its story only. All design forms and AI work are mounted by
// the shared studio after this single handoff.
export function mountOpening(
  app,
  {
    storage = window.localStorage,
    navigate = (url) => window.location.replace(url),
    location = window.location,
  } = {},
) {
  let state = loadState(discussionOpening, storage);
  // Revisit the classroom without rewriting a completed or in-progress design.
  const replay =
    new URL(location.href).searchParams.get('story') === '1' && state.phase !== 'opening';
  if (replay) state = initialState(discussionOpening);
  const returnLink = document.querySelector('.site-return-activity');
  if (returnLink) returnLink.hidden = !replay;
  const life = new AbortController();
  const narrator = createNarrator({
    speech: globalThis.window?.speechSynthesis,
    Utterance: globalThis.window?.SpeechSynthesisUtterance,
    onChange: updateNarrationControls,
  });
  function updateNarrationControls() {
    updateAudio(app, narrator.status());
  }
  const index = () =>
    Math.max(
      0,
      discussionOpening.scenes.findIndex((scene) => scene.id === state.sceneId),
    );
  const save = () => {
    if (!replay) saveState(state, storage);
    return !state.saveNotice;
  };
  const studio = () => {
    narrator.dispose();
    if (replay) {
      const url = new URL(location.href);
      url.searchParams.set('view', 'scenario');
      url.searchParams.delete('story');
      navigate(url.href);
      return;
    }
    const previousPhase = state.phase;
    if (previousPhase === 'opening' && index() === discussionOpening.scenes.length - 1)
      state.completed = true;
    state.phase = 'design';
    state.designStep = 2;
    state.designPanel = state.design.revision.trim() ? 'revision' : 'babbage';
    state.designReadPage = 0;
    state.designReturnPanel = '';
    if (!save()) {
      state.phase = previousPhase;
      render();
      return;
    }
    const url = new URL(location.href);
    url.searchParams.set('view', 'scenario');
    url.searchParams.delete('story');
    navigate(url.href);
  };
  function render(focus = false, choice = null) {
    const scene = discussionOpening.scenes[index()];
    document.querySelector('.skip-link')?.setAttribute('href', '#scene-title');
    const className = `scene-${scene.id}${scene.choice && state.answers[scene.id] ? ' answer-selected' : ''}`;
    const markup = renderScene(discussionOpening, scene, state, index(), { className, replay });
    const current = app.firstElementChild;
    if (current?.querySelector('.guided-stage')) {
      const template = document.createElement('template');
      template.innerHTML = markup;
      const incoming = template.content.firstElementChild;
      current.className = incoming.className;
      for (const selector of ['.chapter-line', '#scene-title', '.dialogue', '.save-notice']) {
        current.querySelector(selector).innerHTML = incoming.querySelector(selector).innerHTML;
      }
      if (choice) {
        for (const input of current.querySelectorAll('input[name="scene-choice"]')) {
          const label = input.closest('.choice');
          const updated = incoming
            .querySelector(`input[value="${input.value}"]`)
            .closest('.choice');
          input.checked = input.value === choice;
          label.className = updated.className;
          label.querySelector('.choice-copy').replaceWith(updated.querySelector('.choice-copy'));
        }
        for (const selector of ['.choices > .feedback', '.choices > .answer-rule']) {
          current.querySelector(selector).replaceWith(incoming.querySelector(selector));
        }
      } else {
        current.querySelector('.guided-board').replaceWith(incoming.querySelector('.guided-board'));
        current.querySelector('.guided-classroom').scrollTop = 0;
      }
      const portrait = current.querySelector('.guided-portrait');
      const updatedPortrait = incoming.querySelector('.guided-portrait');
      const image = portrait.querySelector('img');
      const updated = updatedPortrait.querySelector('img');
      if (image.dataset.character === updated.dataset.character) {
        portrait.className = updatedPortrait.className;
        updateDialoguePortrait(image, updated.getAttribute('src'));
      } else {
        portrait.replaceWith(updatedPortrait);
      }
      const previousListener = current.querySelector('.guided-listener');
      const listener = incoming.querySelector('.guided-listener');
      if (previousListener && listener) {
        const previousImage = previousListener.querySelector('img');
        const nextImage = listener.querySelector('img');
        if (previousImage.dataset.character === nextImage.dataset.character) {
          updateDialoguePortrait(previousImage, nextImage.getAttribute('src'));
        } else {
          previousListener.replaceWith(listener);
        }
      } else if (listener) {
        current.querySelector('.guided-cast').append(listener);
      } else {
        previousListener?.remove();
      }
    } else {
      app.innerHTML = markup;
    }
    mountHeaderNarration(app);
    updateNarrationControls();
    narrator.read(storyNarration(discussionOpening, scene, state));
    const next = app.querySelector('.scene-actions button.primary:not(:disabled)');
    next?.classList.add('suggested-next');
    next?.setAttribute('aria-description', 'Suggested next action');
    if (choice) app.querySelector(`input[value="${choice}"]`)?.focus({ preventScroll: true });
    else if (focus) document.getElementById('scene-title')?.focus({ preventScroll: true });
  }
  app.addEventListener(
    'change',
    (event) => {
      if (event.target.name !== 'scene-choice') return;
      const scene = discussionOpening.scenes[index()];
      if (!scene.choice?.options.some((option) => option.id === event.target.value)) return;
      state.answers[scene.id] = event.target.value;
      save();
      render(false, event.target.value);
    },
    { signal: life.signal },
  );
  app.addEventListener(
    'click',
    (event) => {
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (action === 'read-choice-feedback') {
        event.preventDefault();
        const feedback = app.querySelector('#choice-feedback');
        feedback?.focus({ preventScroll: true });
        feedback?.scrollIntoView({ block: 'start', behavior: 'instant' });
        return;
      }
      if (action === 'restart-scenario') {
        restart?.click();
        return;
      }
      const scene = discussionOpening.scenes[index()];
      if (action === 'toggle-narration') {
        narrator.toggle(storyNarration(discussionOpening, scene, state));
        return;
      }
      if (action === 'repeat-narration') {
        narrator.read(storyNarration(discussionOpening, scene, state));
        return;
      }
      if (action === 'start-design-studio' || action === 'start-setup') {
        if (index() === discussionOpening.scenes.length - 1 && sceneReady(scene, state)) studio();
        return;
      }
      if (action === 'reveal-board' || action === 'reveal-question')
        state.storyStage = action === 'reveal-board' ? 'board' : 'question';
      else if (action === 'next') {
        if (!sceneReady(scene, state)) return;
        state.sceneId =
          discussionOpening.scenes[Math.min(index() + 1, discussionOpening.scenes.length - 1)].id;
        state.storyStage = 'dialogue';
      } else if (action === 'back') {
        if (state.storyStage === 'question') state.storyStage = 'board';
        else if (state.storyStage === 'board') state.storyStage = 'dialogue';
        else {
          const prior = discussionOpening.scenes[Math.max(0, index() - 1)];
          state.sceneId = prior.id;
          state.storyStage = prior.choice ? 'question' : 'board';
        }
      } else return;
      save();
      render(true);
      preloadDialoguePortraits(
        discussionOpening.scenes
          .slice(index(), index() + 3)
          .flatMap((scene) => Object.values(scene.portraits || {})),
      );
    },
    { signal: life.signal },
  );
  const restart = document.querySelector('[data-action="restart-module"]');
  if (restart) {
    restart.hidden = false;
    restart.textContent = replay ? 'Replay from beginning' : 'Start over';
    restart.addEventListener(
      'click',
      async () => {
        if (replay) {
          state = initialState(discussionOpening);
          render(true);
          return;
        }
        if (
          !(await confirmRestart({
            title: 'Restart Scenario 1?',
            description:
              'This clears Scenario 1 progress and its design. Your Creative Workspace stays saved.',
            confirmLabel: 'Restart scenario',
          }))
        )
          return;
        if (!resetScenarioStudio(storage)) {
          state.saveNotice = 'Scenario progress could not be reset.';
          render();
          return;
        }
        state = initialState(discussionOpening);
        save();
        render(true);
      },
      { signal: life.signal },
    );
  }
  if (state.phase !== 'opening') studio();
  else {
    render();
    const warm = () => {
      if (!life.signal.aborted)
        preloadDialoguePortraits(
          discussionOpening.scenes
            .slice(index(), index() + 3)
            .flatMap((scene) => Object.values(scene.portraits || {})),
        );
    };
    if (document.readyState === 'complete') warm();
    else if (typeof window !== 'undefined')
      window.addEventListener('load', warm, { once: true, signal: life.signal });
  }
  globalThis.window?.addEventListener('pagehide', () => narrator.dispose(), {
    once: true,
    signal: life.signal,
  });
  return () => {
    narrator.dispose();
    life.abort();
  };
}
