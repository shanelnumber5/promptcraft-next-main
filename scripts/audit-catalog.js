import { discussionOpening } from '/src/features/opening/content.js';
import { buildPages } from '/src/features/workspace/build-view.js';
import { renderInfoPage, infoPages } from '/src/features/entry/info-screen.js';
import { ideas } from '/src/features/idea-lab/ideas.js';

const fixture = (id, label = id) => ({ label, url: '/review.html?screen=' + id });
export const screens = [
  { label: 'Home', url: '/index.html?view=home' },
  { label: 'Guided Scenario · entrance', url: '/scenario-menu.html' },
  { label: 'Workshop · entrance', url: '/workshop.html' },
  ...infoPages.flatMap(([view, label]) => {
    const result = [];
    let previous;
    for (let index = 0; index < 30; index++) {
      const title = renderInfoPage(view, index).match(
        /id="info-topic-title"[^>]*>(.*?)<\/h2>/,
      )?.[1];
      if (title === previous) break;
      previous = title;
      result.push(fixture('info-' + view + '-' + index, label + ' · ' + title));
    }
    return result;
  }),
  { label: 'Idea Lab · gallery', url: '/index.html?view=lab' },
  ...ideas.map((idea) => ({
    label: 'Idea Lab · ' + idea.title,
    url: '/index.html?view=lab&idea=' + idea.id,
  })),
  { label: 'Course Guide · library', url: '/index.html?view=guide' },
  ...discussionOpening.scenes.flatMap((scene, index) => [
    fixture('story-' + index + '-dialogue', 'Scenario ' + (index + 1) + ' · dialogue'),
    fixture('story-' + index + '-board', 'Scenario ' + (index + 1) + ' · board'),
    ...(scene.choice
      ? ['question', 'wrong', 'correct'].map((stage) =>
          fixture('story-' + index + '-' + stage, 'Scenario ' + (index + 1) + ' · ' + stage),
        )
      : []),
  ]),
  ...[
    'welcome',
    'offline',
    'chosen',
    'ideas',
    'notes',
    'question',
    'suggested',
    'history',
    'connection',
    'loading',
  ].map((id) => fixture(id, 'Explore · ' + id)),
  ...buildPages.map(([id, label]) => fixture('build-' + id, 'Build · ' + label)),
  ...['empty-review', 'review', 'reasoning', 'rubric', 'final', 'approved'].map((id) =>
    fixture(id, 'Review · ' + id),
  ),
  ...['options', 'saved', 'combine', 'feedback', 'preview', 'idea', 'earlier', 'maya'].map((id) =>
    fixture('utility-' + id, 'Studio tools · ' + id),
  ),
  ...[
    'maya-dialog',
    'guide-preview',
    'restart',
    'references',
    'guide',
    'closing-board',
    'closing-dialogue',
  ].map((id) => fixture(id)),
];
