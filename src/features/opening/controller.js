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
import { updateNarrationControls as updateAudio } from '../../shared/narration-controls.js';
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
  let feedbackSpeaker = null;
  function currentScene() {
    const scene = discussionOpening.scenes[index()];
    if (state.storyStage !== 'question') feedbackSpeaker = null;
    if (!feedbackSpeaker) return scene;
    const option = scene.choice.options.find((item) => item.id === state.answers[scene.id]);
    return {
      ...scene,
      feedbackSpeaker,
      speaker: feedbackSpeaker,
      dialogue: option.narrative?.[feedbackSpeaker] || option.feedback,
    };
  }

  function render(focus = false, choice = null) {
    const scene = currentScene();
    document.querySelector('.skip-link')?.setAttribute('href', '#scene-title');
    const className = `scene-${scene.id}${scene.choice && state.answers[scene.id] ? ' answer-selected' : ''}`;
    const markup = renderScene(discussionOpening, scene, state, index(), {
      className,
      replay,
      stage: feedbackSpeaker ? 'dialogue' : state.storyStage,
    });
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
        const choices = current.querySelector('.choices');
        choices.className = incoming.querySelector('.choices').className;
        choices.querySelector('.answer-result')?.remove();
        const result = incoming.querySelector('.answer-result');
        if (result) choices.append(result);
      } else {
        current.querySelector('.guided-backdrop')?.remove();
        const backdrop = incoming.querySelector('.guided-backdrop');
        if (backdrop) current.querySelector('.guided-cast').prepend(backdrop);
        current.querySelector('.guided-board').replaceWith(incoming.querySelector('.guided-board'));
        current.querySelector('.guided-classroom').scrollTop = 0;
      }
      // Keep each decoded portrait mounted as the speaking role changes.
      const cast = current.querySelector('.guided-cast');
      const portraits = new Map(
        [...cast.querySelectorAll('.guided-portrait')].map((figure) => [
          figure.querySelector('img').dataset.character,
          figure,
        ]),
      );
      for (const figure of incoming.querySelectorAll('.guided-portrait')) {
        const image = figure.querySelector('img');
        const existing = portraits.get(image.dataset.character);
        if (existing) {
          existing.className = figure.className;
          updateDialoguePortrait(existing.querySelector('img'), image.getAttribute('src'));
          portraits.delete(image.dataset.character);
        } else {
          cast.append(figure);
        }
      }
      for (const unused of portraits.values()) unused.remove();
    } else {
      app.innerHTML = markup;
    }
    updateNarrationControls();
    narrator.read(storyNarration(discussionOpening, currentScene(), state));
    const next = app.querySelector('.scene-actions button.primary:not(:disabled)');
    next?.classList.add('suggested-next');
    next?.setAttribute('aria-description', 'Suggested next action');
    if (choice) app.querySelector(`input[value="${choice}"]`)?.focus({ preventScroll: true });
    else if (focus) {
      const target = feedbackSpeaker
        ? app.querySelector('.guided-speech')
        : document.getElementById('scene-title');
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    }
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
      if (action === 'restart-scenario') {
        restart?.click();
        return;
      }
      const scene = discussionOpening.scenes[index()];
      if (action === 'toggle-narration') {
        narrator.toggle(storyNarration(discussionOpening, currentScene(), state));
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
        if (state.storyStage === 'question' && feedbackSpeaker !== 'pixel') {
          const option = scene.choice.options.find((item) => item.id === state.answers[scene.id]);
          feedbackSpeaker = !feedbackSpeaker && option.narrative ? 'maya' : 'pixel';
          render(true);
          return;
        }
        feedbackSpeaker = null;
        state.sceneId =
          discussionOpening.scenes[Math.min(index() + 1, discussionOpening.scenes.length - 1)].id;
        state.storyStage = 'dialogue';
      } else if (action === 'back') {
        if (feedbackSpeaker) {
          const option = scene.choice.options.find((item) => item.id === state.answers[scene.id]);
          feedbackSpeaker = feedbackSpeaker === 'pixel' && option.narrative ? 'maya' : null;
          render(true);
          return;
        }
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
    restart.textContent = 'Restart Scenario';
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
            confirmLabel: 'Restart Scenario',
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
