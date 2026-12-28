export function mountPaperNotes() {
  document.querySelectorAll('.reading').forEach((el, index) => {
    el.classList.add('paper-note');
    el.style.setProperty('--paper-turn', [-0.35, 0.4, -0.2, 0.3, -0.3][index] + 'deg');
    const title = el.querySelector('h2');
    if (!title) return;
    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'ink-title-text ink-title-trigger paper-title';
    label.textContent = title.textContent;
    label.setAttribute('aria-expanded', 'false');
    title.textContent = '';
    title.append(label);
    const detail = document.createElement('div');
    detail.className = 'menu-detail';
    detail.id = 'menu-detail-' + index;
    label.setAttribute('aria-controls', detail.id);
    const inner = document.createElement('div');
    inner.className = 'paper-detail-content';
    for (const child of [...el.children]) if (child !== title) inner.append(child);
    detail.append(inner);
    el.append(detail);
    function open() {
      el.classList.add('paper-open');
      label.setAttribute('aria-expanded', 'true');
      detail.inert = false;
      detail.setAttribute('aria-hidden', 'false');
    }
    function reset() {
      el.classList.remove('paper-open');
      label.setAttribute('aria-expanded', 'false');
      detail.inert = true;
      detail.setAttribute('aria-hidden', 'true');
    }
    reset();
    el.addEventListener('pointerenter', open);
    label.addEventListener('click', () => {
      open();
      el.querySelector('[data-open="about"]')?.click();
    });
    el.addEventListener('focusin', (e) => {
      if (el.dataset.focusLanding !== 'true' && e.target.matches(':focus-visible')) open();
    });
  });
}
