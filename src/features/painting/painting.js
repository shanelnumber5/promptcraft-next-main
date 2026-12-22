import { mountPaintingSurface } from './surface.js';
import { mountPaintingSections } from './sections.js';
import { mountPaintingJourney } from './journey.js';
import { mountPaperNotes } from './paper-notes.js';
import { mountPaintingInformation } from './information.js';

mountPaintingSurface();
mountPaintingSections();
mountPaintingJourney();
mountPaperNotes();
const openInfo = mountPaintingInformation();

// The two main branches are handled by the journey's capture listener.
const directRoutes = { lab: 'lab', guide: 'guide' };
document.querySelectorAll('[data-open]').forEach((button) => {
  button.addEventListener('click', () => {
    if (button.dataset.open === 'about') return openInfo();
    const view = directRoutes[button.dataset.open];
    if (!view) return;
    const url = new URL('studio.html', location.href);
    url.searchParams.set('view', view);
    url.searchParams.set('paintingSection', button.dataset.open);
    if (new URLSearchParams(location.search).get('mockBabbage') === '1')
      url.searchParams.set('mockBabbage', '1');
    location.assign(url.href);
  });
});
if (new URLSearchParams(location.search).get('info')) openInfo();
