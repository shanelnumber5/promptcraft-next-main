import { ideas, ideaTags, filterIdeas, findIdea } from './ideas.js';
import { escapeHTML as e } from '../../shared/html.js';

// Cards and details share the same plain-language activity description.
const whenToTry = {
  "decision-clinic": "Students give opinions without explaining their choices.",
  "failure-file": "Students suggest fixes before they understand the problem.",
  "two-audiences": "Students struggle to explain familiar content to someone new.",
  "evidence-detectives": "Students accept claims without checking the evidence.",
  "shift-change": "Students need practice making decisions with competing needs.",
  "artifact-story": "Students describe what they see but do not explain what it means.",
  "ai-cross-exam": "Students need practice checking AI-generated information.",
  "constraint-remix": "Students can follow a method but struggle when conditions change.",
  "museum-of-misconceptions": "Students keep making the same mistake or repeating a misunderstanding.",
  "community-brief": "Students need practice giving useful advice to a specific audience.",
  "question-upgrade": "Discussion questions lead to short, predictable answers.",
  "human-ai-editors": "Students accept edits without deciding whether they help."
};
export const categoryColors = {
  'Critical thinking':'#D9EDFA',
  'Communication':'#FFF0CC',
  'Workplace':'#E8E1F5',
  'Research':'#DCEFE2',
  'Responsible AI':'#F7DFE8',
  'Peer feedback':'#DFE8EC',
};
const categoryFor = item => item.tags.find(tag=>tag!=='Discussion') || 'Discussion';
const categoryStyle = item => `--lab-category-color:${categoryColors[categoryFor(item)] || '#F2F2F2'}`;
const labFilters = tag => `<nav class="lab-category-filters" aria-label="Learning focus"><span>Learning focus</span>${['', ...ideaTags.filter(item=>item!=='Discussion')].map(item=>`<button type="button" data-lab-category="${e(item)}" aria-pressed="${item===tag}">${e(item || 'All ideas')}</button>`).join('')}</nav>`;

const browseURL = (query, tag, page=0, id='') => '?'+new URLSearchParams({view:'lab',...(id?{idea:id}:{}),...(query?{q:query}:{}),...(tag?{category:tag}:{})}).toString();
export function renderIdeaCards(query = '', tag = '', page = 0) {
  const matches = filterIdeas(query, tag);
  const html = matches.map(item => `<article class="lab-card" style="${categoryStyle(item)}"><div><h2>${e(item.title)}</h2><p>${e(item.summary)}</p><p class="lab-use"><strong>Try it when:</strong> ${e(whenToTry[item.id]||item.purpose)}</p></div><a class="lab-button" href="${e(browseURL(query,tag,0,item.id))}" aria-label="View idea: ${e(item.title)}">View idea</a></article>`).join('') || '<div class="lab-empty"><h2>No matching ideas</h2><p>Try fewer search words or choose All ideas.</p><button type="button" data-lab-clear>Clear filters</button></div>';
  return {count:matches.length,page:0,pages:1,html};
}
export function renderGallery(query = '', tag = '', page=0) {
  const results = renderIdeaCards(query, tag, page);
  return `<section class="lab-browser" aria-labelledby="entry-title"><header class="lab-heading"><div><h1 id="entry-title" tabindex="-1">Babbage’s Idea Lab</h1><p>Browse discussion starters by the skill you want students to practice.</p></div></header><div class="lab-menu-layout"><div class="lab-listing"><div class="lab-filters"><div><label for="idea-search">Search ideas</label><input type="search" id="idea-search" value="${e(query)}" placeholder="Try evidence, workplace, or revision"></div><button type="button" data-lab-clear>Clear filters</button></div>${labFilters(tag)}<p id="idea-results" class="lab-results" role="status" aria-live="polite">${results.count} of ${ideas.length} ideas</p><div class="lab-grid" id="idea-cards">${results.html}</div></div></div><footer class="lab-footer"><p>These AI-assisted examples are starting points. Adapt the steps to your course.</p></footer></section>`;
}
export function renderIdeaDetail(id, hasWorkspace = false, {query='',tag='',page=0}={}) {
  const item=findIdea(id);
  if(!item) return `<section class="lab-browser"><h1 id="entry-title" tabindex="-1">That idea is unavailable</h1><a class="lab-button" href="?view=lab">Browse the Idea Lab</a></section>`;
  return `<section class="lab-browser" aria-labelledby="entry-title"><header class="lab-heading"><div><h1 id="entry-title" tabindex="-1">${e(item.title)}</h1><p>${e(item.summary)}</p></div></header><div class="lab-detail"><aside class="lab-context" style="${categoryStyle(item)}"><h2>Why try it?</h2><p>${e(item.purpose)}</p><h3>Courses to try it in</h3><p>${e(item.contexts)}</p><h3>Set up the discussion</h3><p>Give students one shared reading, case, or problem. Show them what a useful reply looks like. Set a reply deadline and tell students what to do if they’re still waiting.</p><p>${hasWorkspace?'This changes the idea you’re working from. You keep your original material and draft. Babbage uses the new idea the next time you request a revision.':'Open this starter in Creative Workspace to adapt it for your course.'}</p></aside><div class="lab-experience"><h2>What students do</h2><ol class="lab-phases">${item.actions.map((action,index)=>`<li><h3>${['Share a first response','Respond to a classmate','Revisit your response'][index]}</h3><p>${e(action)}</p></li>`).join('')}</ol><section class="lab-instructor"><h3>Your role as instructor</h3><p>Check in while students are replying. If a course concept is causing confusion, offer a question or an example. In the final response, look for what students did with a classmate’s feedback.</p></section></div></div><footer class="lab-footer"><a class="lab-button" href="${e(browseURL(query,tag,page))}">Back to ideas</a><a class="lab-button primary" href="?view=workspace&amp;adapt=${e(item.id)}">Use in Creative Workspace</a></footer></section>`;
}
