import { sceneReady } from '../../app/storage.js';
// Scenario-independent renderers. All supplied text is escaped before insertion.
import { escapeHTML } from '../../shared/html.js';
import { lemonadeVisual, planVisuals } from '../../shared/lemonade-visuals.js';
import { characterArt } from '../../shared/character-art.js';
const e = escapeHTML;
function renderBoardContent(board) {
  let content = '';
  if (board.visual === 'stand')
    content += `<div class="board-stand-visual">${lemonadeVisual('stand')}</div>`;
  if (board.quote) content += `<blockquote class="board-quote">${e(board.quote)}</blockquote>`;
  if (board.text) content += `<p class="board-text">${e(board.text)}</p>`;
  if (board.facts?.length)
    content += `<ul class="facts">${board.facts.map((f) => `<li>${e(f)}</li>`).join('')}</ul>`;
  if (board.nodes?.length) {
    const tag = board.numbered === false ? 'ul' : 'ol';
    content += `<${tag} class="service-flow${board.numbered === false ? ' service-flow--roles' : ''}" aria-label="${e(board.flowLabel || 'Plan in order')}">${board.nodes.map((n, i) => `<li>${board.visual === 'plan' ? planVisuals(board)[i] : ''}${board.numbered === false ? '' : `<span class="flow-number" aria-hidden="true">${i + 1}</span>`}<strong>${e(n.title)}</strong><span>${e(n.detail)}</span></li>`).join('')}</${tag}>`;
  }
  return content;
}

function smartboardExpressions(scene, answer) {
  const defaults = { maya: characterArt.maya.thoughtful, pixel: characterArt.pixel.confident };
  const base = {
    'meet-plan': { maya: characterArt.maya.neutral, pixel: characterArt.pixel.explaining },
    'peer-question': { maya: characterArt.maya.thoughtful, pixel: characterArt.pixel.explaining },
    'revised-plan': { maya: characterArt.maya.confident, pixel: characterArt.pixel.pleasant },
  };
  const choices = {
    'spot-hole': {
      roles: { maya: characterArt.maya.pleased, pixel: characterArt.pixel.thoughtful },
      drink: { maya: characterArt.maya.skeptical, pixel: characterArt.pixel.thoughtful },
      length: { maya: characterArt.maya.explaining, pixel: characterArt.pixel.skeptical },
    },
    'peer-question': {
      roles: { maya: characterArt.maya.skeptical, pixel: characterArt.pixel.thoughtful },
      words: { maya: characterArt.maya.pleased, pixel: characterArt.pixel.confident },
      agree: { maya: characterArt.maya.skeptical, pixel: characterArt.pixel.explaining },
    },
    'revised-plan': {
      changed: { maya: characterArt.maya.explaining, pixel: characterArt.pixel.skeptical },
      proven: { maya: characterArt.maya.confident, pixel: characterArt.pixel.skeptical },
      reasoned: { maya: characterArt.maya.pleased, pixel: characterArt.pixel.confident },
    },
  };
  const selected = answer && choices[scene.id]?.[answer];
  return selected || base[scene.id] || defaults;
}

function renderGuidedPortrait(character, source, modifier = '') {
  return `<figure class="guided-portrait${modifier ? ' ' + modifier : ''}"><div class="guided-portrait-art"><img src="${e(source)}" alt="" data-character="${e(character.id)}" width="832" height="1177" decoding="async"></div><figcaption>${e(character.name)}</figcaption></figure>`;
}

const readAloud =
  '<button type="button" class="story-read" data-action="toggle-narration" aria-pressed="false">Read aloud</button><span class="narration-status sr-only" role="status"></span>';

function renderGuidedClassroom(scene, stage, speaker, listener, answer, handoff, extra = '') {
  const isDialogue = stage === 'dialogue';
  const isQuestion = stage === 'question' && scene.choice;
  const { board } = scene;
  const source = isDialogue
    ? speaker.src
    : smartboardExpressions(scene, answer)[speaker.id] || speaker.src;
  const portrait = renderGuidedPortrait(speaker, source, isDialogue ? 'is-speaking' : '');
  const companion = listener ? renderGuidedPortrait(listener, listener.src, 'guided-listener') : '';
  const title = isDialogue ? speaker.name : board.title;
  const label = isDialogue ? scene.part : board.label;
  const face = isDialogue
    ? `<span class="guided-face"><img alt="" src="${e(scene.feedbackSpeaker ? smartboardExpressions(scene, answer)[speaker.id] : source)}"></span>`
    : '';
  const heading = isQuestion
    ? ''
    : `<header class="guided-board-heading">${face}${label ? `<p>${e(label)}</p>` : ''}<h2 id="board-title">${e(title)}</h2></header>`;
  const material = `<div class="guided-board-material${board.visual === 'stand' ? ' has-stand' : ''}">${renderBoardContent(board)}</div>${board.note ? `<p class="board-note">${e(board.note)}</p>` : ''}`;
  const response = scene.feedbackSpeaker && scene.choice.options.find((item) => item.id === answer);
  const backdrop = isDialogue
    ? `<div class="guided-backdrop" aria-hidden="true" inert><div class="guided-board-content">${response ? `<div class="guided-board-heading"><h2>${e(scene.choice.question)}</h2></div><strong>Your answer</strong><p>${e(response.label)}</p>` : `<div class="guided-board-heading">${board.label ? `<p>${e(board.label)}</p>` : ''}<h2>${e(board.title)}</h2></div>${material}`}</div></div>`
    : '';
  const boardContent = isDialogue
    ? [scene.dialogue]
        .flat()
        .map((line) => `<p>${e(line)}</p>`)
        .join('')
    : isQuestion
      ? renderChoices(scene.choice, answer)
      : material + extra + handoff;
  const speakerAttribute = isDialogue ? ` data-speaker="${e(speaker.id)}"` : '';
  return `<div class="guided-classroom"><div class="guided-stage"><div class="guided-cast">${backdrop}${portrait}${companion}</div><section class="guided-board${isDialogue ? ' guided-speech' : ''}"${speakerAttribute} ${isQuestion ? 'aria-label="Scenario question"' : 'aria-labelledby="board-title"'}><div class="guided-board-content">${heading}${boardContent}</div>${isDialogue ? readAloud : ''}</section></div></div>`;
}

export function renderChoices(choice, answer) {
  if (!choice) return '';
  const option = choice.options.find((o) => o.id === answer);
  const resultNote =
    option && !option.correct
      ? `<p class="answer-result"><strong>Try again</strong> ${e(option.resultReason || '')}</p>`
      : '';
  const choices = choice.options
    .map((item) => {
      const selected = item.id === answer;
      const correct = Boolean(option && item.correct);
      const wrong = Boolean(option && selected && !item.correct);
      const result = correct ? '<strong class="choice-result">Strong choice</strong>' : '';
      return `<label class="choice${selected ? ' is-selected' : ''}${correct ? ' is-correct' : wrong ? ' is-incorrect' : option ? ' is-muted' : ''}"><input type="radio" name="scene-choice" value="${e(item.id)}"${selected ? ' checked' : ''}><span class="choice-copy">${result}<span>${e(item.label)}</span></span></label>`;
    })
    .join('');
  return `<fieldset class="choices${option ? ' choices--answered' : ''}"><legend>${e(choice.question)}</legend><p class="answer-rule">You can change your answer.</p><div class="choice-list">${choices}</div>${resultNote}</fieldset>`;
}

export function renderScene(scenario, scene, state, index, options = {}) {
  const stage = options.stage ?? state.storyStage ?? 'dialogue';
  const showingBoard = stage !== 'dialogue';
  const showingQuestion = stage === 'question' && !!scene.choice;
  const answer = state.answers[scene.id];
  const ready = !showingQuestion || sceneReady(scene, state);
  const isLast = index === scenario.scenes.length - 1;
  const boardContent = options.boardContent ?? '';
  const nextAction = scene.feedbackSpeaker
    ? 'next'
    : !showingBoard
      ? 'reveal-board'
      : scene.choice && !showingQuestion
        ? 'reveal-question'
        : isLast
          ? 'start-design-studio'
          : 'next';
  const nextLabel =
    scene.feedbackSpeaker === 'maya'
      ? 'Hear Pixel'
      : scene.feedbackSpeaker
        ? 'Continue'
        : showingQuestion && ready
          ? 'Read feedback'
          : !showingBoard
            ? 'Next: View the plan'
            : scene.choice && !showingQuestion
              ? 'See the question'
              : isLast
                ? options.replay
                  ? 'Return to my activity'
                  : 'Design my activity'
                : !ready
                  ? 'Choose a response'
                  : 'Continue';
  const cast = Object.values(scenario.characters).map((c) => ({
    ...c,
    src: scene.portraits?.[c.id] || c.src,
  }));
  const navigation =
    options.navigation ??
    `<nav class="scene-actions" aria-label="Story navigation"><button type="button" class="nav-button nav-button--back" data-action="back"${index === 0 && !showingBoard ? ' disabled' : ''}><span>Back</span></button><span class="navigation-hint"><strong class="navigation-progress">Step ${index + 1} of ${scenario.scenes.length}</strong>${showingBoard ? readAloud : ''}</span><button type="button" class="primary nav-button nav-button--next" data-action="${nextAction}"${!ready ? ' disabled' : ''}><span>${nextLabel}</span></button></nav>`;
  const progressLabel =
    options.progressLabel ?? scene.part + ' · ' + (index + 1) + ' of ' + scenario.scenes.length;
  const speaker = cast.find((c) => c.id === scene.speaker);
  const handoff =
    isLast && options.showHandoff !== false
      ? `<div class="handoff"><strong>Explore, build, and review your activity</strong><p>${e(scenario.endNote)}</p><button type="button" class="text-link" data-action="restart-scenario">Start over</button></div>`
      : '';
  const content = renderGuidedClassroom(
    scene,
    stage,
    speaker,
    cast.find((character) => character !== speaker),
    answer,
    handoff,
    boardContent,
  );
  const audio = options.replay
    ? '<p class="sr-only">Story replay · your saved design is preserved</p>'
    : '';
  const progressIndex = options.progressIndex ?? index;
  const progressCount = options.progressCount ?? scenario.scenes.length;
  const progressStep = Math.min(progressCount, Math.max(0, progressIndex + 1));
  const progress = `<div class="scene-progress" role="progressbar" aria-label="${options.closing ? 'Completion' : 'Scenario'} progress" aria-valuemin="0" aria-valuemax="${progressCount}" aria-valuenow="${progressStep}" aria-valuetext="Step ${progressStep} of ${progressCount}" style="--story-progress:${(progressStep / progressCount) * 100}%"><span class="scene-progress-fill" aria-hidden="true"></span></div>`;
  return `<section class="experience focused-scene focus--${e(stage)} camera--${e(speaker.side)}${options.className ? ' ' + e(options.className) : ''}" aria-label="${e(scenario.title)}"><div class="chapter-line" hidden><span>${e(scenario.title)}</span><span>${e(progressLabel)} · ${showingQuestion ? 'Question' : showingBoard ? 'Smartboard' : 'Dialogue'}</span></div><h1 id="${e(options.titleId ?? 'scene-title')}" class="sr-only" tabindex="-1">${e(scene.title)}</h1>${audio}${content}<section class="dialogue" aria-label="Story navigation">${navigation}${progress}</section>${options.designNotice ? '<p class="design-notice" role="status"></p>' : ''}<p class="save-notice" role="status">${e(state.saveNotice || '')}</p></section>`;
}
