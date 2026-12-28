import { mountPaintingSurface } from './surface.js';
import { mountPaintingSections } from './sections.js';
import { mountPaintingJourney } from './journey.js';
import { mountPaperNotes } from './paper-notes.js';
import { mountPaintingInformation } from './information.js';

mountPaintingSurface();
mountPaperNotes();
const openInfo = mountPaintingInformation();
mountPaintingSections(openInfo);
mountPaintingJourney(null, openInfo);
if (new URLSearchParams(location.search).get('info')) openInfo();
