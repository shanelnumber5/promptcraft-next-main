import { escapeHTML as e } from './html.js';
import { renderAssignmentDirections } from './directions.js';

// Page complete source blocks, preserving the draft and its original list numbers.
// A long unbroken paragraph is split at sentence boundaries for small screens.
export function readingSections(text, limit = 85) {
  const sections = [];
  let title = 'Overview',
    body = [],
    words = 0,
    part = 0;
  const flush = () => {
    if (body.length) {
      part++;
      sections.push({
        title: part === 1 ? title : `${title}, part ${part}`,
        text: body.join('\n\n'),
      });
    }
    body = [];
    words = 0;
  };
  for (const block of String(text || '')
    .trim()
    .split(/\n\s*\n|(?=^#{1,6}\s)/m)
    .filter(Boolean)) {
    const heading = block.match(/^#{1,6}\s+([^\n]+)\n?([\s\S]*)/);
    let source = block;
    if (heading) {
      flush();
      title = heading[1].replace(/[*_]/g, '');
      part = 0;
      source = heading[2];
    }
    const units = source.includes('\n')
      ? source.split('\n')
      : [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(source)].map((part) =>
          part.segment.trim(),
        );
    const bounded = units.filter(Boolean).flatMap((unit) => {
      const tokens = unit.split(/\s+/);
      if (tokens.length <= limit) return [unit];
      return Array.from({ length: Math.ceil(tokens.length / limit) }, (_, index) =>
        tokens.slice(index * limit, (index + 1) * limit).join(' '),
      );
    });
    for (const unit of bounded) {
      const count = unit.split(/\s+/).length;
      if (words && words + count > limit) flush();
      body.push(unit);
      words += count;
    }
  }
  flush();
  return sections.length ? sections : [{ title, text: 'No draft yet.' }];
}

export function renderReadingSections(
  text,
  page,
  key,
  { label = 'Draft sections', renderer = renderAssignmentDirections, limit = 85 } = {},
) {
  const sections = readingSections(text, limit);
  const current = Math.max(0, Math.min(Number(page) || 0, sections.length - 1));
  const button = (index, title) =>
    `<button type="button" data-document-key="${e(key)}" data-document-page="${index}"${index === current ? ' aria-current="page"' : ''}>${e(title)}</button>`;
  const tabs =
    sections.length > 4
      ? `${current ? button(current - 1, 'Previous') : ''}${button(current, sections[current].title + ' · ' + (current + 1) + ' of ' + sections.length)}${current < sections.length - 1 ? button(current + 1, 'Next') : ''}`
      : sections.map((section, index) => button(index, section.title)).join('');
  return `${sections.length > 1 ? `<nav class="reading-tabs" aria-label="${e(label)}">${tabs}</nav>` : ''}<div class="reading-section" data-reading-section-content>${renderer(sections[current].text)}</div>`;
}
