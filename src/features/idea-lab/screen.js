import { ideaTags, filterIdeas, findIdea } from './ideas.js';

import { escapeHTML as e } from '../../shared/html.js';

// Cards and details share the same plain-language activity description.

const whenToTry = {
  'decision-clinic': 'Students give opinions without explaining their choices.',

  'failure-file': 'Students suggest fixes before they understand the problem.',

  'two-audiences': 'Students struggle to explain familiar content to someone new.',

  'evidence-detectives': 'Students accept claims without checking the evidence.',

  'shift-change': 'Students need practice making decisions with competing needs.',

  'artifact-story': 'Students describe what they see but do not explain what it means.',

  'ai-cross-exam': 'Students need practice checking AI-generated information.',

  'constraint-remix': 'Students can follow a method but struggle when conditions change.',

  'museum-of-misconceptions':
    'Students keep making the same mistake or repeating a misunderstanding.',

  'community-brief': 'Students need practice giving useful advice to a specific audience.',

  'question-upgrade': 'Discussion questions lead to short, predictable answers.',

  'human-ai-editors': 'Students accept edits without deciding whether they help.',
};

export const categoryColors = {
  'Critical thinking': '#D9EDFA',

  Communication: '#FFF0CC',

  Workplace: '#E8E1F5',

  Research: '#DCEFE2',

  'Responsible AI': '#F7DFE8',

  'Peer feedback': '#DFE8EC',
};

const categoryFor = (item) => item.tags.find((tag) => tag !== 'Discussion') || 'Discussion';

const categoryStyle = (item) =>
  `--lab-category-color:${categoryColors[categoryFor(item)] || '#F2F2F2'}`;

const labFilters = (tag) =>
  `<div class="lab-category-filters"><label for="idea-category">Learning focus</label><select id="idea-category">${['', ...ideaTags.filter((item) => item !== 'Discussion')].map((item) => `<option value="${e(item)}"${item === tag ? ' selected' : ''}>${e(item || 'All ideas')}</option>`).join('')}</select></div>`;

const browseURL = (query, tag, page = 0, id = '', part = 'overview') =>
  '?' +
  new URLSearchParams({
    view: 'lab',
    ...(id ? { idea: id } : {}),
    ...(query ? { q: query } : {}),
    ...(tag ? { category: tag } : {}),
    ...(page ? { page: String(page) } : {}),
    ...(part !== 'overview' ? { part } : {}),
  }).toString();

export function renderIdeaCards(query = '', tag = '', page = 0, pageSize = 2) {
  const matches = filterIdeas(query, tag);

  const size = pageSize === 1 ? 1 : 2;

  const pages = Math.max(1, Math.ceil(matches.length / size));

  const current = Math.max(0, Math.min(Number(page) || 0, pages - 1));

  const html =
    matches
      .slice(current * size, current * size + size)
      .map(
        (item) =>
          `<article class="lab-card" style="${categoryStyle(item)}"><div><h2>${e(item.title)}</h2><p>${e(item.summary)}</p><p class="lab-use"><strong>Try it when:</strong> ${e(whenToTry[item.id] || item.purpose)}</p></div><a class="lab-button primary" href="${e(browseURL(query, tag, current, item.id))}" aria-label="Explore ${e(item.title)}">Explore this idea</a></article>`,
      )
      .join('') ||
    '<div class="lab-empty"><h2>No matching ideas</h2><p>Try fewer search words or choose All ideas.</p><button type="button" data-lab-clear>Clear filters</button></div>';

  return { count: matches.length, page: current, pages, html, size };
}

export function renderGallery(query = '', tag = '', page = 0, pageSize = 2) {
  const results = renderIdeaCards(query, tag, page, pageSize);

  return `<section class="lab-browser" aria-labelledby="entry-title"><header class="lab-heading"><div><h1 id="entry-title" tabindex="-1">Babbage’s Idea Lab</h1><p>Choose a starting idea, then shape it for your course.</p></div></header><div class="lab-menu-layout"><div class="lab-listing"><div class="lab-filters"><div><label for="idea-search">Find an idea</label><input type="search" id="idea-search" value="${e(query)}" placeholder="Search ideas"></div>${labFilters(tag)}<button type="button" data-lab-clear>Clear filters</button></div><p id="idea-results" class="lab-results" role="status" aria-live="polite">${results.count ? results.page * results.size + 1 : 0}–${Math.min((results.page + 1) * results.size, results.count)} of ${results.count} ideas</p><div class="lab-grid" id="idea-cards">${results.html}</div></div></div><footer class="lab-footer"><nav class="lab-pagination" aria-label="Idea pages"><button type="button" data-lab-page="${results.page - 1}"${results.page === 0 ? ' disabled' : ''}>Previous</button><span>Page ${results.page + 1} of ${results.pages}</span><button type="button" data-lab-page="${results.page + 1}"${results.page === results.pages - 1 ? ' disabled' : ''}>More ideas</button></nav></footer></section>`;
}

export function renderIdeaDetail(
  id,
  hasWorkspace = false,
  { query = '', tag = '', page = 0, part = 'overview' } = {},
) {
  const item = findIdea(id);

  if (!item)
    return `<section class="lab-browser"><h1 id="entry-title" tabindex="-1">That idea is unavailable</h1><a class="lab-button" href="?view=lab">Browse the Idea Lab</a></section>`;

  const current = ['overview', 'steps', 'teaching'].includes(part) ? part : 'overview';

  const parts = [
    ['overview', 'Why try it?'],
    ['steps', 'The learning experience'],
    ['teaching', 'Your role'],
  ];

  const content =
    current === 'steps'
      ? `<section class="lab-experience"><h2>The learning experience</h2><ol class="lab-phases">${item.actions.map((action, index) => `<li><h3>${['Share a first response', 'Respond to a classmate', 'Revisit your response'][index]}</h3><p>${e(action)}</p></li>`).join('')}</ol></section>`
      : current === 'teaching'
        ? `<section class="lab-instructor"><h2>Your role as instructor</h2><p>Choose the material and show an example of a useful reply. Step in when students need help with a course concept. Look for how they use a classmate’s response in their final explanation.</p><h3>Keep it manageable</h3><p>Choose one reading, example, or problem. Keep the reply focused on one useful question. Offer an alternative if nobody replies in time.</p></section>`
        : `<section class="lab-context"><h2>Why try it?</h2><p>${e(item.purpose)}</p><h3>Where it could fit</h3><p>${e(item.contexts)}</p><p class="lab-adapt-note">${hasWorkspace ? 'Your starting material and draft stay intact. Develop this idea in your current Workshop.' : 'Develop this idea in Workshop and adapt it to your course.'}</p></section>`;

  return `<section class="lab-browser lab-browser--detail" aria-labelledby="entry-title"><header class="lab-heading"><div><p class="lab-eyebrow">Idea Lab</p><h1 id="entry-title" tabindex="-1">${e(item.title)}</h1><p>${e(item.summary)}</p></div></header><nav class="preview-parts lab-detail-parts" aria-label="About this idea">${parts.map(([key, label]) => `<a href="${e(browseURL(query, tag, page, id, key))}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav><div class="lab-detail">${content}</div><footer class="lab-footer"><a class="lab-button" href="${e(browseURL(query, tag, page))}">Back to ideas</a><a class="lab-button primary" href="?view=workspace&amp;adapt=${e(item.id)}">Develop in Workshop</a></footer></section>`;
}
