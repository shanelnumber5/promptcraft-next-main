import { freshWorkspace } from '/src/features/workspace/storage.js';
import { renderWorkspace } from '/src/features/workspace/screen.js';
import { createAiWaiting } from '/src/features/design/ai-waiting.js';
import { finalCheckContext } from '/src/features/design/content.js';
import { mountDropdowns } from '/src/shared/dropdown.js';
import { mountHeaderNarration } from '/src/shared/narration-controls.js';
import { fitWorkspace } from '/src/features/workspace/layout.js';
import { mountBuildScroll } from '/src/features/workspace/build-view.js';
import { createGuide, guideOptions } from '/src/features/design/guide.js';
import { discussionOpening } from '/src/features/opening/content.js';
import { renderScene } from '/src/features/opening/screen.js';
import { initialState } from '/src/app/storage.js';
import { renderInfoPage } from '/src/features/entry/info-screen.js';
import { renderClosing } from '/src/features/design/closing.js';
import { openGuidePreview } from '/src/features/design/guide-preview.js';
import { openMayaDialog } from '/src/features/design/maya-dialog.js';
import { confirmRestart } from '/src/shared/restart-dialog.js';
import { openReferences } from '/src/shared/reference-dialog.js';
import { reviewFingerprint } from '/src/features/workspace/review-ai.js';
import { syncPublicNavigation, mountPublicNavigation } from '/src/shared/public-navigation.js';
const params = new URLSearchParams(location.search);
const name = params.get('screen') || 'suggested';
document.title = 'PromptCraft review: ' + name + ' (sample data)';
const state = freshWorkspace();
state.experience = 'workspace';
state.teacher.subject = 'Introduction to Management';
state.teacher.learningGoal =
  'Defend a staffing recommendation with evidence and explain a coverage-fairness tradeoff.';
state.teacher.directions =
  'Compare two staffing schedules. Recommend one, explain your reasons, and reply to two classmates.';
state.teacher.mustStay = 'Use the supplied case. Post by Thursday and follow up by Sunday.';
state.teacher.aiUse = 'Ideas and feedback only. Verify every claim.';
state.workspace.assignmentTitle = 'Staffing Schedule Decision';
state.workspace.instructorPlan =
  'Ask one midweek question about a tradeoff, then summarize recurring reasoning patterns.';
state.design.revision =
  '### Purpose\nUse the supplied staffing case to compare two schedules and defend a recommendation.\n\n### By Thursday\nRecommend a schedule. Use two case facts to explain its coverage and fairness tradeoff.\n\n### By Saturday\nAsk a peer one specific question that tests an assumption in their recommendation. Explain why the assumption matters.\n\n### By Sunday\nRespond to the question. Revise or defend your recommendation with evidence. Name one uncertainty that remains.';
state.design.sourceDirections = state.teacher.directions;
state.design.previousRevision = state.teacher.directions;
state.design.reason =
  'The peer question tests a specific assumption. The follow-up makes students show how they used that contribution to reconsider their decision.';
state.workspace.creativeCore =
  'Students test a decision through a consequential peer question, then explain how they used it.';
const idea = {
  title: 'Decision clinic',
  description: 'Test a staffing recommendation against a peer’s question.',
  experience:
    'Recommend a schedule, ask a targeted peer question, then revise or defend the choice.',
  learning: state.teacher.learningGoal,
  core: state.workspace.creativeCore,
  online:
    'Post the first recommendation Thursday, question a peer by Saturday, and follow up Sunday.',
};
state.creative.directions = [
  idea,
  { ...idea, title: 'Evidence exchange' },
  { ...idea, title: 'Tradeoff hearing' },
];
state.creative.alternatives = [idea];
state.babbage.history = [
  {
    role: 'assistant',
    content:
      'Your peer question should expose a choice students need to explain. Which tradeoff matters most?',
    display:
      'Your peer question should expose a choice students need to explain. Which tradeoff matters most?',
  },
];
state.creative.rubric.rows = [
  {
    name: 'Evidence use',
    description: 'Support the recommendation with relevant case facts.',
    points: 40,
    ratings: [
      'Uses two precise case facts and explains how both support the decision.',
      'Uses relevant evidence but leaves part of the connection unclear.',
      'Provides no relevant case evidence.',
    ],
  },
  {
    name: 'Peer question',
    description: 'Test a consequential assumption in a peer’s recommendation.',
    points: 30,
    ratings: [
      'Identifies an assumption and asks a specific question that could change the decision.',
      'Asks a relevant question but does not explain why it matters.',
      'Gives agreement or a general comment without testing a choice.',
    ],
  },
  {
    name: 'Reasoned follow-up',
    description: 'Use the peer contribution to revise or defend a choice.',
    points: 30,
    ratings: [
      'Connects the peer concern, evidence, and decision; names a remaining uncertainty.',
      'Responds to the concern but leaves part of the reasoning unstated.',
      'Repeats the original choice without addressing the peer contribution.',
    ],
  },
];
Object.assign(state.creative.rubric, {
  requested: true,
  basis: state.design.revision,
  title: 'Staffing Schedule Decision rubric',
  criteria: 'Evidence use\nPeer question\nReasoned follow-up',
  total: '100',
  submission: 'A recommendation, a peer question, and a reasoned follow-up.',
});
Object.assign(state.finalCheck, {
  instructions: true,
  learning: true,
  requirements: true,
  approved: false,
  completed: false,
  context: finalCheckContext(state.teacher, state.design),
});
const app = document.getElementById('app');
document.body.dataset.appView = 'workspace';
const ai = { configured: true, pending: false, error: '', rubricPending: false, rubricError: '' };
const reviewPages = {
  review: 'rationale',
  reasoning: 'reasoning',
  rubric: 'rubric',
  final: 'checks',
  approved: 'checks',
  'empty-review': 'rationale',
};
state.designPanel = reviewPages[name]
  ? 'reason'
  : name.startsWith('build-')
    ? 'revision'
    : 'babbage';
const ui = { screen: 'work', index: 0, saved: false, part: 'overview' };
if (name.startsWith('utility-')) ui.screen = name.slice(8);
if (name === 'chosen') state.workspace.selectedDirection = idea;
if (name === 'welcome') {
  state.design.revision = '';
  state.teacher.directions = '';
  state.creative.directions = [];
  state.babbage.history = [];
}
if (name === 'approved') state.finalCheck.approved = true;
if (name === 'review') {
  state.creative.review.feedback =
    'The peer question tests a meaningful assumption. Keep the follow-up focused on how evidence affects the decision. Consider providing a fallback question if a classmate does not reply.';
  state.creative.review.fingerprint = reviewFingerprint(state);
}
if (name === 'notes' || name === 'question') {
  state.babbage.questions = [
    {
      id: 'touchpoint',
      text: 'Where would a brief instructor check-in help students compare their evidence?',
      type: 'text',
    },
  ];
  ui.clarifyNow = name === 'question';
}
if (name === 'suggested')
  ai.suggestion = { revision: state.design.revision, reason: state.design.reason };
if (name === 'loading') Object.assign(ai, { pending: true, stage: 'working', intent: 'revise' });
if (name === 'offline') ai.configured = false;
if (name === 'empty-review') {
  state.designPanel = 'reason';
  state.design.revision = '';
  state.teacher.directions = '';
}
app.innerHTML = renderWorkspace(
  state,
  ai,
  '',
  name.startsWith('build-') ? name.slice(6) : 'draft',
  name === 'connection'
    ? 'options'
    : name === 'ideas'
      ? 'ideas'
      : name === 'history'
        ? 'history'
        : 'work',
  reviewPages[name] || 'rationale',
  ui,
);
if (name.startsWith('info-')) {
  const match = name.match(/^info-(.+)-(\d+)$/);
  document.body.dataset.appView = match[1];
  document.body.dataset.infoReader = '';
  app.innerHTML = renderInfoPage(match[1], Number(match[2]));
}
if (name.startsWith('story-')) {
  const [, number, stage] = name.split('-'),
    scene = discussionOpening.scenes[Number(number)],
    story = initialState(discussionOpening);
  document.body.dataset.appView = 'play';
  story.sceneId = scene.id;
  story.storyStage = ['wrong', 'correct', 'question'].includes(stage) ? 'question' : stage;
  if (stage === 'wrong' || stage === 'correct')
    story.answers[scene.id] = scene.choice.options.find(
      (option) => Boolean(option.correct) === (stage === 'correct'),
    ).id;
  app.innerHTML = renderScene(discussionOpening, scene, story, Number(number));
}
if (name.startsWith('closing-')) app.innerHTML = renderClosing(state, name.slice(8));
if (name.startsWith('board')) {
  document.body.dataset.appView = 'play';
  const story = initialState(discussionOpening);
  const item = discussionOpening.scenes.find(
    (s) =>
      s.id ===
      (name === 'board-last' ? 'bridge' : name === 'board-plan' ? 'revised-plan' : 'spot-hole'),
  );
  story.storyStage = name === 'board-wrong' ? 'question' : 'board';
  if (name === 'board-wrong') story.answers[item.id] = 'drink';
  app.innerHTML = renderScene(
    discussionOpening,
    item,
    story,
    discussionOpening.scenes.indexOf(item),
  );
}
mountHeaderNarration(app);
fitWorkspace(app);
mountBuildScroll(app, state, ai, () => {});
mountDropdowns();
mountPublicNavigation();
syncPublicNavigation(document.body.dataset.appView);
document.querySelectorAll('.public-navigation a,#site-menu-panel a').forEach((link) => {
  const url = new URL(link.href);
  url.pathname = '/index.html';
  link.href = url.href;
});
document.querySelector('.skip-link').href =
  location.pathname +
  location.search +
  (app.querySelector('h1') ? '#' + app.querySelector('h1').id : '#app');
if (name === 'loading')
  createAiWaiting({
    onCancel() {
      location.href = '/review.html?screen=suggested';
    },
  })(ai);
if (name === 'guide') {
  document.open();
  document.write(createGuide(state.design, guideOptions(state)));
  document.close();
}
if (name === 'guide-preview') await openGuidePreview(state, app);
if (name === 'restart') confirmRestart();
if (name === 'references') openReferences(document.getElementById('site-menu-toggle'));
if (name === 'maya-dialog')
  openMayaDialog(state, document.getElementById('site-menu-toggle'), {
    initialError: new Error('This is a sample offline screen. Your saved work has not changed.'),
  });
await document.fonts.ready;
window.addEventListener('resize', () => fitWorkspace(app));
