const sections = new Set(['scenario', 'workspace', 'lab', 'guide']);

export function paintingReturnURL(params = new URLSearchParams(location.search)) {
  const view = params.get('view');
  const explicit = params.get('paintingSection');
  let section = sections.has(explicit) ? explicit : null;
  if (!section)
    section = {
      play: 'scenario',
      scenario: 'scenario',
      workspace: 'workspace',
      lab: 'lab',
      guide: 'guide',
    }[view];
  const url = new URL('index.html', location.href);
  if (section) {
    url.hash = section;
    if (section === 'scenario' || section === 'workspace')
      url.searchParams.set('returnToPainting', section);
  }
  if (params.get('mockBabbage') === '1') url.searchParams.set('mockBabbage', '1');
  return url;
}

export function mountPaintingNavigation() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (
      !link ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      link.target ||
      link.hasAttribute('download')
    )
      return;
    const destination = new URL(link.href);
    if (destination.origin !== location.origin || destination.searchParams.get('view') !== 'home')
      return;
    event.preventDefault();
    location.assign(paintingReturnURL().href);
  });
}
