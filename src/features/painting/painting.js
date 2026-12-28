import { mountPaintingSurface } from './surface.js';
import { mountPaintingSections } from './sections.js';
import { mountPaintingJourney } from './journey.js';
import { mountPaperNotes } from './paper-notes.js';
import { mountPaintingInformation } from './information.js';

mountPaintingSurface();
mountPaintingSections();
mountPaperNotes();
const openInfo = mountPaintingInformation();
mountPaintingJourney(null, openInfo);
if (new URLSearchParams(location.search).get('info')) openInfo();
