import { characterArt } from '../../shared/character-art.js';
import { renderScene } from '../opening/screen.js';
import { discussionOpening } from '../opening/content.js';
import { escapeHTML as e } from '../../shared/html.js';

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
    `Your activity is ready to try.${goal ? ' Your learning goal is “' + goalText + '”' + goalEnd : ''}`,
    intention
      ? `Here’s the idea you wanted to try: “${brief(intention)}”.`
      : 'If students share their work, what do you want them to do with a classmate’s response?',
    'Before you teach it, read the directions once more. Can you point to where students practice the skill in your goal?',
    'After you teach it, look at a few examples of student work. See where feedback changed a decision or helped a student explain it. Use your Course Guide to note what you’d change next time.',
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
  // Reuse the opening's classroom, smartboard, portraits, and speech bubble.
  const scenario = {
    ...discussionOpening,
    characters: { pixel: discussionOpening.characters.pixel },
    scenes: [scene],
  };
  const recap =
    '<div class="closing-board-recap"><section><h3>Keep it realistic</h3><p>Match the goal, requirements, and time available. If AI is allowed, students still verify claims and explain decisions.</p></section><section><h3>Look for evidence</h3><p>Notice how students use a peer’s contribution to examine their decision. Use what you learn to improve the next discussion.</p></section>' +
    (state.teacher.learningGoal
      ? '<div class="closing-goal"><strong>Your learning goal</strong><span>' +
        e(state.teacher.learningGoal) +
        '</span></div>'
      : '') +
    '</div>';
  const lastPage = page >= dialogue.length - 1;
  const navigation = `<nav class="scene-actions" aria-label="Module navigation"><button type="button" class="nav-button nav-button--back" data-action="${closingDialogue && page > 0 ? 'closing-previous' : 'return-assignment'}"><span>${closingDialogue && page > 0 ? 'Back' : workspace ? 'Course Guide' : 'Your assignment'}</span></button><span class="navigation-hint">${completion} · ${closingDialogue ? `Part ${page + 1} of ${dialogue.length}` : 'Take your learning into your course'}<button type="button" class="closing-restart text-link" data-action="reset-workspace">Start over</button></span><button type="button" class="primary nav-button nav-button--next" data-action="${!closingDialogue ? 'closing-pixel' : !lastPage ? 'closing-next' : 'preview-guide'}"><span>${!closingDialogue ? 'Hear Pixel' : !lastPage ? 'Continue' : 'View guide'}</span></button></nav>`;
  return renderScene(scenario, scene, state, 0, {
    className: 'closing-experience',
    audioTitle: workspace ? 'Activity complete' : 'Guided Scenario · complete',
    audioDescription: 'Pixel’s closing reflection',
    stage,
    titleId: 'setup-title',
    progressLabel: completion,
    showHandoff: false,
    boardContent: recap,
    navigation,
    designNotice: true,
  });
}
