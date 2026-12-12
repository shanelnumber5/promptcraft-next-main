import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initialState, loadState, STORAGE_KEY, sceneReady } from '../../src/app/storage.js';
import { discussionOpening } from '../../src/features/opening/content.js';
import { transitionStory } from '../../src/features/opening/flow.js';
import { renderScene } from '../../src/features/opening/screen.js';
import { storyNarration } from '../../src/features/opening/narration.js';
import { freshWorkspace, WORKSPACE_KEY } from '../../src/features/workspace/storage.js';
import {
  resetScenarioStudio,
  SCENARIO_STUDIO_KEY,
} from '../../src/features/workspace/scenario-storage.js';
import { renderPartner } from '../../src/features/workspace/partner-view.js';
import { renderReview } from '../../src/features/workspace/review-view.js';
import { renderLoading, updateLoadingStage } from '../../src/features/design/loading.js';
import { createAiWaiting } from '../../src/features/design/ai-waiting.js';
import { createGuide, guideOptions } from '../../src/features/design/guide.js';

for (const scene of discussionOpening.scenes.filter((item) => item.choice)) {
  for (const option of scene.choice.options) {
    test(`${scene.id}/${option.id}: both characters respond before the next scene`, () => {
      const state = initialState(discussionOpening);
      const index = discussionOpening.scenes.indexOf(scene);
      Object.assign(state, { sceneId: scene.id, storyStage: 'question' });
      state.answers[scene.id] = option.id;
      assert(
        renderScene(discussionOpening, scene, state, index).includes(
          option.correct ? '>Correct<' : '>Not quite<',
        ),
      );
      assert(transitionStory(discussionOpening, state, 'hear-maya'));
      assert.equal(state.sceneId, scene.id);
      assert.equal(storyNarration(discussionOpening, scene, state)[0].speaker, 'maya');
      assert(
        storyNarration(discussionOpening, scene, state)[0].text.includes(option.narrative.maya),
      );
      assert(transitionStory(discussionOpening, state, 'hear-pixel'));
      assert.equal(state.sceneId, scene.id);
      const narration = storyNarration(discussionOpening, scene, state)[0];
      assert.equal(narration.speaker, 'pixel');
      assert(narration.text.includes(option.narrative.pixel));
      assert(narration.text.includes(scene.choice.checkIn));
      assert(scene.choice.checkIn.endsWith('?'));
      const restored = loadState(discussionOpening, { getItem: () => JSON.stringify(state) });
      assert.equal(restored.storyStage, 'response-pixel');
      if (sceneReady(scene, state)) {
        assert(transitionStory(discussionOpening, state, 'next'));
        assert.equal(state.sceneId, discussionOpening.scenes[index + 1].id);
      } else {
        assert.equal(transitionStory(discussionOpening, state, 'next'), false);
        transitionStory(discussionOpening, state, 'try-another-answer');
        assert.equal(state.storyStage, 'question');
        assert.equal(state.answers[scene.id], undefined);
      }
    });
  }
}

test('Back revisits both responses, and Next cannot skip character feedback', () => {
  const state = initialState(discussionOpening);
  state.sceneId = 'spot-hole';
  state.storyStage = 'question';
  state.answers['spot-hole'] = 'roles';
  transitionStory(discussionOpening, state, 'next');
  assert.equal(state.storyStage, 'response-maya');
  transitionStory(discussionOpening, state, 'next');
  assert.equal(state.storyStage, 'response-pixel');
  transitionStory(discussionOpening, state, 'back');
  assert.equal(state.storyStage, 'response-maya');
  transitionStory(discussionOpening, state, 'back');
  assert.equal(state.storyStage, 'question');
});
