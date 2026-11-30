import { freshWorkspace } from '/src/features/workspace/storage.js';
import { renderWorkspace } from '/src/features/workspace/screen.js';
import { createAiWaiting } from '/src/features/design/ai-waiting.js';
import { finalCheckContext } from '/src/features/design/content.js';
import { mountDropdowns } from '/src/shared/dropdown.js';
import { mountHeaderNarration } from '/src/shared/narration-controls.js';
import { fitWorkspace } from '/src/features/workspace/layout.js';
import { createGuide, guideOptions } from '/src/features/design/guide.js';
import { discussionOpening } from '/src/features/opening/content.js';
import { renderScene } from '/src/features/opening/screen.js';
import { initialState } from '/src/app/storage.js';
const name = new URLSearchParams(location.search).get('screen') || 'suggested';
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
state.design.reason =
  'The peer question tests a specific assumption. The follow-up makes students show how they used that contribution to reconsider their decision.';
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
state.designPanel = name === 'rubric' || name === 'final' ? 'reason' : 'babbage';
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
  'draft',
  'work',
  name === 'rubric' ? 'rubric' : name === 'final' ? 'checks' : 'rationale',
  {},
);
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
mountDropdowns();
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
await document.fonts.ready;
window.addEventListener('resize', () => fitWorkspace(app));
