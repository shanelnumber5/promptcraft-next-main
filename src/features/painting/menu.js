// Reading the menu never changes or replaces saved work.
const landscape = document.querySelector('.rehearsal-painting');
if (landscape) {
  const { mountPaintingJourney } = await import('./journey.js');
  mountPaintingJourney(landscape);
}

const enter = document.querySelector('[data-enter]');
if (enter) {
  const { readWorkspace } = await import('../workspace/storage.js');
  const saved = readWorkspace(),
    status = document.querySelector('[data-save-status]');
  if (saved.exists && !saved.error) {
    enter.textContent = 'Continue your activity';
    document.querySelector('[data-start-description]').textContent =
      'Your saved work opens where you left it.';
  } else if (saved.error) {
    status.textContent = 'Open the Workshop to check your saved work.';
    status.hidden = false;
  }
}

if (new URLSearchParams(location.search).get('mockBabbage') === '1') {
  document.querySelectorAll('a[href]').forEach((link) => {
    const url = new URL(link.href);
    url.searchParams.set('mockBabbage', '1');
    link.href = url.href;
  });
}
