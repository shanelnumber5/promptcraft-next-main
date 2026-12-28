import { fitIdeaLab } from './layout.js';
import { observeViewportLayout } from '../../shared/viewport-layout.js';
import { renderGallery, renderIdeaDetail } from './screen.js';
import { readWorkspace } from '../workspace/storage.js';

export function mountIdeaLab(app, params) {
  if (params.has('idea'))
    app.innerHTML = renderIdeaDetail(params.get('idea'), readWorkspace().exists, {
      query: params.get('q') || '',
      tag: params.get('category') || '',
      page: Number(params.get('page')) || 0,
      part: params.get('part') || 'overview',
    });
  else {
    let tag = params.get('category') || '';
    let query = params.get('q') || '';
    let page = Number(params.get('page')) || 0;
    const paint = () => {
      app.innerHTML = renderGallery(query, tag, page, window.innerWidth < 700 ? 1 : 2);
      fitIdeaLab(app);
    };
    paint();
    const update = () => {
      paint();
      const url = new URL(location.href);
      for (const [key, value] of [
        ['q', query],
        ['category', tag],
        ['page', page ? String(page) : ''],
      ]) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      history.replaceState(null, '', url);
    };
    app.addEventListener('input', (event) => {
      if (event.target.id !== 'idea-search') return;
      const selection = event.target.selectionStart;
      query = event.target.value;
      page = 0;
      update();
      const search = document.getElementById('idea-search');
      search.focus({ preventScroll: true });
      if (selection !== null) search.setSelectionRange?.(selection, selection);
    });
    app.addEventListener('change', (event) => {
      if (event.target.id !== 'idea-category') return;
      tag = event.target.value;
      page = 0;
      update();
      document.getElementById('idea-category').focus({ preventScroll: true });
    });
    app.addEventListener('click', (event) => {
      const clear = event.target.closest('[data-lab-clear]');
      const paging = event.target.closest('[data-lab-page]');
      if (paging && !paging.disabled) {
        page = Number(paging.dataset.labPage) || 0;
        update();
        document.getElementById('entry-title').focus({ preventScroll: true });
      }
      if (clear) {
        query = '';
        tag = '';
        page = 0;
        update();
        document.getElementById('idea-search').focus();
      }
    });
    let size = window.innerWidth < 700 ? 1 : 2;
    observeViewportLayout(app, () => {
      const nextSize = window.innerWidth < 700 ? 1 : 2;
      if (size !== nextSize) {
        page = Math.floor((page * size) / nextSize);
        size = nextSize;
        update();
      } else fitIdeaLab(app);
    });
  }
  fitIdeaLab(app);
  if (params.has('idea')) observeViewportLayout(app, fitIdeaLab);
}
