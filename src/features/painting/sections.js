export function mountPaintingSections(openInfo) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sectionControls = document.querySelector('.section-controls'),
    pageSections = [...document.querySelectorAll('main>.section')];
  let navigated = false;
  function updatePageNavigation() {
    const welcome = document.querySelector('.welcome');
    sectionControls.hidden = welcome.getBoundingClientRect().bottom > 90;
    let current = null;
    pageSections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= innerHeight * 0.5 && rect.bottom > innerHeight * 0.5) current = section.id;
    });
    sectionControls.querySelectorAll('#sticky-links a').forEach((link) => {
      if (link.hash === '#' + current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  const navToggle = document.querySelector('.nav-toggle'),
    navLinks = document.querySelector('#sticky-links');
  function setSectionList(open, restoreFocus = false) {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.textContent = open ? 'Close' : 'Sections';
    sectionControls.classList.toggle('expanded', open);
    document.body.classList.toggle('section-list-open', open);
    document.querySelector('main').inert = open;
    document.querySelector('header').inert = open;
    document.querySelector('.phone-reveal').inert = open;
    if (restoreFocus) navToggle.focus({ preventScroll: true });
    if (!open) window.dispatchEvent(new Event('promptcraft-resume'));
  }
  navToggle.onclick = () => setSectionList(navToggle.getAttribute('aria-expanded') !== 'true');
  sectionControls.addEventListener('keydown', (event) => {
    if (navToggle.getAttribute('aria-expanded') !== 'true') return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setSectionList(false, true);
      return;
    }
    if (event.key === 'Tab') {
      const items = [
          sectionControls.querySelector('.nav-home'),
          navToggle,
          ...navLinks.querySelectorAll('a'),
        ],
        first = items[0],
        last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  function jump(id) {
    const target = document.getElementById(id);
    if (!target) return;
    const keyboard = document.activeElement?.matches(':focus-visible'),
      wasOpen = navToggle.getAttribute('aria-expanded') === 'true';
    document.body.classList.add('interface-visible');
    navigated = true;
    setSectionList(false);
    const top = id === 'top' ? 0 : target.getBoundingClientRect().top + window.scrollY - 74;
    window.scrollTo({ top, behavior: reduced.matches ? 'instant' : 'smooth' });
    try {
      history.replaceState(null, '', '#' + id);
    } catch {}
    updatePageNavigation();
    if (keyboard && wasOpen) {
      const label = target.querySelector('.ink-title-trigger');
      if (label) {
        const el = label.closest('.reading');
        el.dataset.focusLanding = 'true';
        label.focus({ preventScroll: true });
        delete el.dataset.focusLanding;
      } else navToggle.focus({ preventScroll: true });
    }
  }
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-jump]');
    if (button) {
      event.preventDefault();
      jump(button.dataset.jump);
      return;
    }
    const link = event.target.closest('a[href^="#"]');
    if (link) {
      event.preventDefault();
      if (link.hash === '#about') {
        if (navToggle.getAttribute('aria-expanded') === 'true') setSectionList(false, true);
        openInfo();
        return;
      }
      jump(link.getAttribute('href').slice(1));
    }
  });
  addEventListener('scroll', updatePageNavigation, { passive: true });
  addEventListener('resize', updatePageNavigation);
  updatePageNavigation();
  function revealInterface() {
    document.body.classList.add('interface-visible');
  }
  document.addEventListener('pointermove', revealInterface, { passive: true });
  document.addEventListener('pointerdown', revealInterface, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (['Tab', 'Enter', ' ', 'PageDown', 'ArrowDown'].includes(e.key)) revealInterface();
  });
  document.documentElement.addEventListener('pointerleave', () => {
    if (scrollY < innerHeight * 0.3 && !navigated)
      document.body.classList.remove('interface-visible');
  });
}
