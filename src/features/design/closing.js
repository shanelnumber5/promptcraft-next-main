import { characterArt } from '../../shared/character-art.js';
import { renderScene } from '../opening/screen.js';
import { discussionOpening } from '../opening/content.js';

export function renderClosing(state, stage, page = 0) {
  const workspace = Boolean(state.workspace && state.experience !== 'scenario');
  stage ||= workspace ? 'dialogue' : 'board';
  const closingDialogue = stage === 'dialogue';
  const goal = (state.teacher.learningGoal || '').trim();
  const intention = (state.workspace?.creativeCore || '').trim();
  const brief = (text) => (text.length > 180 ? text.slice(0, 177) + '…' : text);
  const goalText = goal ? brief(goal) : '';
  const goalEnd = goalText && /[.!?…]$/.test(goalText) ? '' : '.';
  const completion = workspace ? 'Design complete' : 'Module complete';
  const dialogue = [
    `You’ve brought your activity, design choices, and reasoning together.${goal ? ' Your learning goal is “' + goalText + '”' + goalEnd : ''}`,
    intention
      ? `Your chosen design intention was: “${brief(intention)}”.`
      : 'Keep the activity realistic: match the goal, requirements, and time available. If AI is allowed, students still verify claims and explain decisions.',
    'The setting can give the activity personality; the goal should guide what students practice.',
    'When you try it, look at their work and how they use feedback. That will help you decide what to keep or change. Your guide is ready to take with you.',
  ];
  const scene = {
    id: 'module-closing',
    title: 'Make the conversation count',
    part: completion,
    speaker: 'pixel',
    portraits: {
      pixel: characterArt.pixel.pleasant,
    },
    board: {
      label: 'What we learned',
      title: 'Give the discussion a job',
      nodes: [
        {
          title: 'Explain a decision',
          detail: 'Give students a choice to make and reasons to explain.',
        },
        {
          title: 'Give replies a purpose',
          detail: 'Test a choice, compare evidence, or offer another perspective.',
        },
        {
          title: 'Make feedback matter',
          detail:
            'Name a peer’s contribution. Explain what changed or why the decision stayed the same.',
        },
      ],
      flowLabel: 'Three moves that make a discussion meaningful',
    },
    dialogue: dialogue[page] || dialogue[0],
  };
  // Completion uses the same dialogue and board as the opening.
  const scenario = {
    ...discussionOpening,
    characters: { pixel: discussionOpening.characters.pixel },
    scenes: [scene],
  };
  const lastPage = page >= dialogue.length - 1;
  const navigation = `<nav class="scene-actions" aria-label="Module navigation"><button type="button" class="nav-button nav-button--back" data-action="${closingDialogue && page > 0 ? 'closing-previous' : 'return-assignment'}"><span>${closingDialogue && page > 0 ? 'Back' : workspace ? 'Course Guide' : 'Your assignment'}</span></button><span class="navigation-hint"><strong class="navigation-progress">${completion}${closingDialogue ? ` · ${page + 1} of ${dialogue.length}` : ''}</strong>${!closingDialogue ? '<button type="button" class="story-read" data-action="toggle-narration" aria-pressed="false">Read aloud</button><span class="narration-status sr-only" role="status"></span>' : ''}</span><button type="button" class="primary nav-button nav-button--next" data-action="${!closingDialogue ? 'closing-pixel' : !lastPage ? 'closing-next' : 'preview-guide'}"><span>${!closingDialogue ? 'Hear Pixel' : !lastPage ? 'Continue' : 'View guide'}</span></button></nav>`;
  return renderScene(scenario, scene, state, 0, {
    closing: true,
    className: 'closing-experience',
    audioTitle: workspace ? 'Activity complete' : 'Guided Scenario · complete',
    audioDescription: 'Pixel’s closing reflection',
    stage,
    titleId: 'setup-title',
    progressLabel: completion,
    showHandoff: false,
    progressIndex: closingDialogue ? page : 0,
    progressCount: dialogue.length,
    navigation,
    designNotice: true,
  });
}
