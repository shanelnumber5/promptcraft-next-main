// The artwork responds to pointer and keyboard focus; navigation remains ordinary links.
export function mountHomeInteractions(app) {
  const root = app.querySelector('.reference-home');
  if (!root) return () => {};
  const controller = new AbortController(),
    options = { signal: controller.signal };
  const captions = {
    0: 'Try a change before teaching it.',
    1: 'Can a classmate’s question improve the plan?',
    2: 'Start with your course and the students you teach.',
    3: 'Pick a starter and see what you’d change.',
    4: 'Preview your guide or download a copy.',
  };
  function show(id) {
    root.querySelectorAll('[data-workshop-plate]').forEach((plate) => {
      const active = plate.dataset.workshopPlate === id;
      plate.classList.toggle('is-active', active);
      plate.setAttribute('aria-hidden', String(!active));
    });
    root.querySelector('[data-workshop-caption]').textContent = captions[id] || captions[0];
  }
  const activate = (event) => {
    const row = event.target.closest('[data-home-plate]');
    if (row) show(row.dataset.homePlate);
  };
  root.addEventListener('pointerover', activate, options);
  root.addEventListener('focusin', activate, options);
  root.addEventListener(
    'pointerleave',
    () => {
      if (!root.contains(document.activeElement)) show('0');
    },
    options,
  );
  root.addEventListener(
    'focusout',
    (event) => {
      if (!root.contains(event.relatedTarget)) show('0');
    },
    options,
  );
  return () => controller.abort();
}
