import { sceneReady } from '../../app/storage.js';
// Scenario-independent renderers. All supplied text is escaped before insertion.
import { escapeHTML } from '../../shared/html.js';
import { lemonadeVisual, planVisuals } from '../../shared/lemonade-visuals.js';
import { characterArt } from '../../shared/character-art.js';
const e = escapeHTML;
const lemonadeIcon = `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M21 22h38l-6 47H27z" fill="#fff4d5" stroke="currentColor" stroke-width="3"/><path d="M25 42h30l-3 23H28z" fill="#e6a51d"/><path d="m45 9-7 45" stroke="currentColor" stroke-width="3"/><circle cx="60" cy="27" r="12" fill="#f4cc56" stroke="currentColor" stroke-width="2"/><path d="M60 17v20m-10-10h20" stroke="#98670d" stroke-width="2"/></svg>`;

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

function renderBoard(board, { afterContent = '' } = {}) {
  const content =
    renderBoardContent(board) + (board.note ? `<p class="board-note">${e(board.note)}</p>` : '');
  const reading =
    (board.text || board.quote) &&
    !board.visual &&
    !board.nodes?.length &&
    !board.facts?.length &&
    !afterContent;
  const title = board.title;
  return `<section class="smartboard${reading ? ' smartboard--reading' : ''}${board.facts?.length ? ' smartboard--facts' : ''}" aria-labelledby="board-title"><div class="board-camera" aria-hidden="true"><span></span></div><div class="board-screen"><div class="board-heading"><div><h2 id="board-title">${e(title)}</h2></div><span class="lemonade-icon">${lemonadeIcon}</span></div>${content}${afterContent}</div><div class="board-frame" aria-hidden="true"><span class="board-status"><span class="board-light"></span><span class="board-speaker"></span></span><span class="board-brand">PROMPTCRAFT</span><span class="board-power"><svg viewBox="0 0 20 20" fill="none"><path d="M10 2v7m-4-5a7 7 0 1 0 8 0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span></div><div class="board-pen-tray" aria-hidden="true"><span class="board-stylus"></span><span class="board-stylus board-stylus--gold"></span></div></section>`;
}

export function renderCharacter(character, active) {
  return `<figure class="character character--${e(character.side)}${active ? ' is-speaking' : ''}"><img src="${e(character.src)}" alt="${e(character.alt)}" data-character="${e(character.id)}" width="832" height="1177" decoding="async"><figcaption>${e(character.name)}</figcaption></figure>`;
}

function renderFeedbackTurn(character, text) {
  const maya = character === 'maya';
  return `<div class="feedback-turn feedback-turn--${character}"><strong>${maya ? 'Maya' : 'Pixel'}</strong><p>${e(text)}</p></div>`;
}

function renderFeedback(option) {
  if (!option) return '<div class="feedback feedback--narrative" aria-hidden="true"></div>';
  const { narrative } = option;
  const maya = narrative ? renderFeedbackTurn('maya', narrative.maya) : '';
  const pixel = renderFeedbackTurn('pixel', narrative ? narrative.pixel : option.feedback);
  const outcome = option.correct
    ? ''
    : `<p class="answer-result"><span aria-hidden="true">↻</span> <strong>Try again, see the feedback below</strong><br>${e(option.resultReason || 'Consider which reply tests the group’s reasoning against the facts.')}</p>`;
  return `<div id="choice-feedback" tabindex="-1" class="feedback feedback--narrative has-feedback${option.correct ? ' feedback--correct' : ''}" role="status" aria-live="polite" aria-atomic="true">${outcome}${maya}${pixel}</div>`;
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

function renderGuidedClassroom(scene, stage, speaker, listener, answer, handoff) {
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
  const heading = isQuestion
    ? ''
    : `<header class="guided-board-heading">${label ? `<p>${e(label)}</p>` : ''}<h2 id="board-title">${e(title)}</h2></header>`;
  const boardContent = isDialogue
    ? [scene.dialogue]
        .flat()
        .map((line) => `<p>${e(line)}</p>`)
        .join('')
    : isQuestion
      ? renderChoices(scene.choice, answer)
      : `<div class="guided-board-material${board.visual === 'stand' ? ' has-stand' : ''}">${renderBoardContent(board)}</div>${board.note ? `<p class="board-note">${e(board.note)}</p>` : ''}${handoff}`;
  return `<div class="guided-classroom"><div class="guided-stage"><div class="guided-cast">${portrait}${companion}</div><section class="guided-board${isDialogue ? ' guided-speech' : ''}" ${isQuestion ? 'aria-label="Scenario question"' : 'aria-labelledby="board-title"'}><div class="guided-board-content">${heading}${boardContent}</div></section></div></div>`;
}

function renderClosingClassroom(scene, speaker, showingBoard, afterContent) {
  if (!showingBoard) {
    const dialogue = [scene.dialogue]
      .flat()
      .map((line) => `<p>${e(line)}</p>`)
      .join('');
    return `<div class="classroom"><div class="speaker-panel"><div class="cast">${renderCharacter(speaker, true)}</div><section class="speech-bubble speech-bubble--${e(speaker.side)}" aria-labelledby="speaker-label"><h2 id="speaker-label">${e(speaker.name)}</h2>${dialogue}</section></div></div>`;
  }
  const expressions = smartboardExpressions(scene);
  const maya = {
    id: 'maya',
    name: 'Maya',
    side: 'left',
    src: expressions.maya,
    alt: 'Maya, considering the plan.',
  };
  const pixel = {
    ...speaker,
    src: expressions.pixel,
    alt: 'Professor Pixel, considering the plan.',
  };
  return `<div class="classroom"><div class="smartboard-stage"><div class="smartboard-cast smartboard-cast--left">${renderCharacter(maya, false)}</div><div class="smartboard-stage-board">${renderBoard(scene.board, { afterContent })}</div><div class="smartboard-cast smartboard-cast--right">${renderCharacter(pixel, false)}</div></div></div>`;
}

export function renderChoices(choice, answer) {
  if (!choice) return '';
  const option = choice.options.find((o) => o.id === answer);
  const feedback = renderFeedback(option);
  const choices = choice.options
    .map((item) => {
      const selected = item.id === answer;
      const correct = Boolean(option && item.correct);
      const wrong = Boolean(option && selected && !item.correct);
      const result = correct
        ? '<strong class="choice-result"><span aria-hidden="true">✓</span> Strong choice</strong>'
        : '';
      return `<label class="choice${selected ? ' is-selected' : ''}${correct ? ' is-correct' : wrong ? ' is-incorrect' : option ? ' is-muted' : ''}"><input type="radio" name="scene-choice" value="${e(item.id)}"${selected ? ' checked' : ''}><span class="choice-copy">${result}<span>${e(item.label)}</span></span></label>`;
    })
    .join('');
  return `<fieldset class="choices${option ? ' choices--answered' : ''}"><legend>${e(choice.question)}</legend><p class="answer-rule">You can change your answer.${option ? ' <a href="#choice-feedback" data-action="read-choice-feedback">Read feedback</a>' : ''}</p><div class="choice-list">${choices}</div>${feedback}</fieldset>`;
}

export function renderScene(scenario, scene, state, index, options = {}) {
  const stage = options.stage ?? state.storyStage ?? 'dialogue';
  const showingBoard = stage !== 'dialogue';
  const showingQuestion = stage === 'question' && !!scene.choice;
  const answer = state.answers[scene.id];
  const ready = !showingQuestion || sceneReady(scene, state);
  const isLast = index === scenario.scenes.length - 1;
  const boardContent = options.boardContent ?? '';
  const nextAction = !showingBoard
    ? 'reveal-board'
    : scene.choice && !showingQuestion
      ? 'reveal-question'
      : isLast
        ? 'start-design-studio'
        : 'next';
  const nextLabel = !showingBoard
    ? 'View smartboard'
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
    `<nav class="scene-actions" aria-label="Story navigation"><button type="button" class="nav-button nav-button--back" data-action="back"${index === 0 && !showingBoard ? ' disabled' : ''}><span>Back</span></button><span class="navigation-hint"><strong class="navigation-progress">Step ${index + 1} of ${scenario.scenes.length}</strong><span class="navigation-guidance">${!showingBoard ? 'Read the dialogue, then view the smartboard.' : !ready ? 'Choose a response, then use the feedback to reconsider.' : showingQuestion && scene.choice.allowAnyResponse ? 'Read the feedback. Change your answer or continue.' : 'Continue when you are ready.'}</span></span><button type="button" class="primary nav-button nav-button--next" data-action="${nextAction}"${!ready ? ' disabled' : ''}><span>${nextLabel}</span></button></nav>`;
  const progressLabel =
    options.progressLabel ?? scene.part + ' · ' + (index + 1) + ' of ' + scenario.scenes.length;
  const speaker = cast.find((c) => c.id === scene.speaker);
  const handoff =
    isLast && options.showHandoff !== false
      ? `<div class="handoff"><strong>Explore, build, and review your activity</strong><p>${e(scenario.endNote)}</p><button type="button" class="text-link" data-action="restart-scenario">Start over</button></div>`
      : '';
  const content = options.closing
    ? renderClosingClassroom(scene, speaker, showingBoard, boardContent + handoff)
    : renderGuidedClassroom(
        scene,
        stage,
        speaker,
        cast.find((character) => character !== speaker),
        answer,
        handoff,
      );
  const audio = `<div class="story-toolbar"><div class="story-identity"><strong>${e(options.audioTitle || 'Guided Scenario')}</strong>${options.replay ? '<span class="sr-only">Story replay · your saved design is preserved</span>' : `<span>${e(options.audioDescription || 'Pixel & Maya’s classroom')}</span>`}</div><div class="narration-controls" role="group" aria-label="Story audio"><button type="button" data-action="toggle-narration" aria-pressed="false">Read aloud</button><button type="button" data-action="repeat-narration" disabled>Read again</button><span class="narration-status" role="status">Dialogue and smartboard audio · device voices</span></div></div>`;
  const progress = `<ol class="scene-progress" aria-hidden="true">${scenario.scenes.map((_, step) => `<li class="${step < index ? 'is-complete' : step === index ? 'is-current' : ''}"></li>`).join('')}</ol>`;
  return `<section class="experience focused-scene focus--${e(stage)} camera--${e(speaker.side)}${options.className ? ' ' + e(options.className) : ''}" aria-label="${e(scenario.title)}"><div class="chapter-line" hidden><span>${e(scenario.title)}</span><span>${e(progressLabel)} · ${showingQuestion ? 'Question' : showingBoard ? 'Smartboard' : 'Dialogue'}</span></div><h1 id="${e(options.titleId ?? 'scene-title')}" class="sr-only" tabindex="-1">${e(scene.title)}</h1>${audio}${content}<section class="dialogue" aria-label="Story navigation">${navigation}${progress}</section>${options.designNotice ? '<p class="design-notice" role="status"></p>' : ''}<p class="save-notice" role="status">${e(state.saveNotice || '')}</p></section>`;
}
