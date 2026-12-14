// One page chooser serves every viewport; Home belongs to the brand and About to Help.
export function syncPublicNavigation(view) {
  const project = view === 'workspace' || view === 'scenario';
  const context = project ? 'project' : view === 'play' ? 'story' : 'help';
  document.body.dataset.menuContext = context;
  document.querySelectorAll('#site-menu-panel a').forEach((link) => {
    const destination = new URL(link.href).searchParams.get('view');
    if (destination === view || (view === 'scenario' && destination === 'play'))
      link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
    if (link.closest('.site-menu-information'))
      link.hidden =
        (link.hasAttribute('data-help-secondary') && context !== 'help') || destination === view;
  });
  const toggle = document.getElementById('site-menu-toggle');
  if (toggle) {
    toggle.dataset.closedLabel = project ? 'Tools' : context === 'story' ? 'Story tools' : 'Help';
    if (toggle.getAttribute('aria-expanded') !== 'true')
      toggle.textContent = toggle.dataset.closedLabel;
  }
  const chooser = document.getElementById('public-page');
  if (chooser) {
    const value = view === 'play' || view === 'scenario' ? 'play&story=1' : view;
    chooser.value = [...chooser.options].some((option) => option.value === value) ? value : '';
  }
}

export function mountPublicNavigation() {
  document.getElementById('public-page')?.addEventListener('change', (event) => {
    const value = event.target.value;
    if (![...event.target.options].some((option) => !option.disabled && option.value === value))
      return;
    const link = document.createElement('a');
    link.href = '?view=' + value;
    link.hidden = true;
    document.body.append(link);
    // Use the same navigation and save guards as an ordinary link, including blocked storage.
    try {
      link.click();
    } finally {
      link.remove();
      const current = new URL(window.location.href).searchParams.get('view') || 'home';
      syncPublicNavigation(current);
    }
  });
}
