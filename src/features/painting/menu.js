// Reading the menu never changes or replaces saved work.
const landscape = document.querySelector('.rehearsal-painting');
if (landscape) {
  const { mountPaintingJourney } = await import('./journey.js');
  mountPaintingJourney(landscape);
  // Clear the controls before the return flight takes over the same view.
  for (const link of document.querySelectorAll('a.brand, a.return')) {
    link.addEventListener('click', async (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        matchMedia('(prefers-reduced-motion: reduce)').matches ||
        !Element.prototype.animate
      )
        return;
      event.preventDefault();
      const fades = [...document.querySelectorAll('.quiet, .rehearsal-paper')].map((element) =>
        element.animate({ opacity: 0 }, { duration: 220, fill: 'forwards' }),
      );
      await Promise.allSettled(fades.map((fade) => fade.finished));
      window.addEventListener('pageshow', () => fades.forEach((fade) => fade.cancel()), {
        once: true,
      });
      location.assign(link.href);
    });
  }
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
