import { renderInlineProse } from '../../shared/directions.js';
import { escapeHTML as e } from '../../shared/html.js';
export function renderPossibilities(state, ai, extraActions = '', includeActions = true, page = 0) {
  const items = state.creative.directions;
  const index = Math.max(0, Math.min(Number(page) || 0, items.length - 1));
  const item = items[index];
  return `<section class="creative-possibilities" aria-labelledby="possibilities-title" tabindex="-1"><h3 id="possibilities-title">${items.length ? 'Choose an idea to explore' : 'Where could this go?'}</h3>${item ? `<p class="idea-position">Idea ${index + 1} of ${items.length}</p><article class="creative-sketch"><h4>${e(item.title)}</h4><p>${renderInlineProse(item.description)}</p><button type="button" class="primary" id="workspace-idea-${index}" data-view-direction="${index}">Explore this idea</button></article><nav class="workspace-reading-nav" aria-label="Explore ideas"><button type="button" data-possibility-index="${index - 1}"${index === 0 ? ' disabled' : ''}>Previous idea</button><button type="button" data-possibility-index="${index + 1}"${index === items.length - 1 ? ' disabled' : ''}>Next idea</button></nav>` : '<p>Try three approaches to your idea or activity. A learning purpose can take shape as you explore.</p>'}${includeActions ? `<div class="workspace-view-actions">${renderPossibilityActions(state, ai, extraActions)}</div>` : ''}</section>`;
}
export function renderPossibilityActions(state, ai, extraActions = '') {
  const disabled =
    ai.pending ||
    state.babbage.mode === 'dev' ||
    ai.configured !== true ||
    !state.teacher.directions.trim();
  return (
    (state.creative.directions.length
      ? '<button type="button" data-workspace-view="combine">Combine ideas</button><button type="button" data-workspace-view="feedback">Try different ideas</button>'
      : `<button type="button" class="primary" data-action="explore-directions"${disabled ? ' disabled' : ''}>Explore three possibilities</button><button type="button" data-workspace-view="feedback">Add a preference</button>`) +
    extraActions +
    (state.creative.alternatives.length
      ? `<button type="button" data-workspace-view="saved">Saved possibilities (${state.creative.alternatives.length})</button>`
      : '')
  );
}
export function renderCreativeCore(state) {
  return `<div class="creative-core">${state.workspace.selectedDirection ? `<p>${e(state.workspace.selectedDirection.title)}</p>` : ''}<label for="creative-core">What should the interaction help students notice, improve, or reconsider?</label><textarea id="creative-core" data-workspace-meta="creativeCore" rows="3">${e(state.workspace.creativeCore || '')}</textarea><p>Keep or change the learning mechanism in this starting point. If you are unsure, ask Babbage for examples.</p></div>`;
}
