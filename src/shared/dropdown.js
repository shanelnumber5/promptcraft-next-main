// Disclosure menus use native links/buttons and ordinary Tab order.
export function mountDropdowns(root = document) {
  const suspended = new Map();
  const restorePage = () => {
    for (const [element, inert] of suspended) element.inert = inert;
    suspended.clear();
    document.body.classList.remove('site-menu-open');
  };
  const close = (menu, focus = false) => {
    if (!menu) return;
    const toggle = menu.querySelector('[data-dropdown-toggle]');
    toggle.setAttribute('aria-expanded', 'false');
    if (toggle.dataset.closedLabel) toggle.textContent = toggle.dataset.closedLabel;
    const panel = menu.querySelector('.dropdown-panel');
    if (panel.id === 'site-menu-panel') restorePage();
    if (panel.isConnected && panel.matches(':popover-open')) panel.hidePopover();
    panel.hidden = true;
    if (focus) toggle.focus({ preventScroll: true });
  };
  const menus = () => [...root.querySelectorAll('[data-dropdown]')];
  const open = (menu) => {
    const toggle = menu.querySelector('[data-dropdown-toggle]'),
      panel = menu.querySelector('.dropdown-panel');
    if (!panel.hidden) return;
    if (panel.id === 'site-menu-panel') {
      panel.querySelector('[data-current-activity-tools]')?.remove();
      const command = (element) =>
        [...element.attributes]
          .filter(({ name }) => name === 'href' || name.startsWith('data-'))
          .map(({ name, value }) => name + '=' + value)
          .sort()
          .join('|') || element.textContent.trim();
      const visibleCommands = new Set(
        [...root.querySelectorAll('#app button, #app a')]
          .filter(
            (element) =>
              element.getClientRects().length && !element.closest('[data-activity-tools]'),
          )
          .map(command),
      );
      const actions = [
        ...root.querySelectorAll('#app [data-activity-tools] button, #app [data-activity-tools] a'),
      ].filter((action) => {
        const key = command(action);
        if (action.disabled || visibleCommands.has(key)) return false;
        visibleCommands.add(key);
        return true;
      });
      if (actions.length) {
        const group = panel.ownerDocument.createElement('div');
        group.className = 'site-menu-group site-menu-activity';
        group.dataset.currentActivityTools = '';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', 'Activity tools');
        const heading = panel.ownerDocument.createElement('strong');
        heading.textContent = 'On this page';
        group.append(heading);
        for (const action of actions) {
          const proxy = action.cloneNode(true);
          proxy.removeAttribute('id');
          proxy.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            close(menu);
            action.click();
            root.querySelector('dialog[open]')?.addEventListener(
              'close',
              () => {
                toggle.focus({ preventScroll: true });
              },
              { once: true },
            );
          });
          group.append(proxy);
        }
        panel.querySelector('.site-menu-work').prepend(group);
      }
      panel.querySelector('.site-menu-work').hidden = ![
        ...panel.querySelectorAll('.site-menu-work a, .site-menu-work button'),
      ].some((action) => !action.hidden);
    }
    toggle.setAttribute('aria-expanded', 'true');
    if (toggle.dataset.openLabel) toggle.textContent = toggle.dataset.openLabel;
    panel.hidden = false;
    panel.style.maxHeight = '';
    panel.showPopover?.();
    if (panel.id === 'site-menu-panel') {
      const header = toggle.closest('.app-header');
      const top = Math.max(0, header.getBoundingClientRect().bottom);
      const width = panel.getBoundingClientRect().width;
      const right = toggle.getBoundingClientRect().right;
      panel.style.left = Math.max(0, Math.min(right - width, innerWidth - width)) + 'px';
      panel.style.top = top + 'px';
      panel.style.height = 'auto';
      panel.style.maxHeight = Math.max(0, innerHeight - top - 16) + 'px';
      for (const element of [...document.body.children, ...header.children]) {
        if (element === header || element.contains(toggle)) continue;
        suspended.set(element, element.inert);
        element.inert = true;
      }
      document.body.classList.add('site-menu-open');
      [...panel.querySelectorAll('a,button')]
        .find((el) => !el.disabled && el.getClientRects().length)
        ?.focus();
      return;
    }
    const r = toggle.getBoundingClientRect();
    const below = innerHeight - r.bottom - 12,
      above = r.top - 12,
      up = below < Math.min(panel.scrollHeight, 320) && above > below;
    panel.style.maxHeight = Math.max(80, (up ? above : below) - 8) + 'px';
    const bounds = panel.getBoundingClientRect();
    panel.style.left =
      panel.id === 'site-menu-panel'
        ? '0px'
        : Math.max(12, Math.min(r.left, innerWidth - bounds.width - 12)) + 'px';
    panel.style.top = (up ? Math.max(12, r.top - bounds.height - 8) : r.bottom + 8) + 'px';
  };
  root.addEventListener('click', (event) => {
    if (event.target.closest('dialog')) return;
    // Header actions may open a modal in their own handlers before bubbling here.
    if (root.querySelector('dialog[open]')) {
      menus()
        .filter((menu) => {
          const panel = menu.querySelector('.dropdown-panel');
          return panel.id === 'site-menu-panel' && !panel.hidden;
        })
        .forEach((menu) => {
          root.querySelector('dialog[open]').addEventListener(
            'close',
            () => {
              menu.querySelector('[data-dropdown-toggle]').focus({ preventScroll: true });
            },
            { once: true },
          );
          close(menu);
        });
      return;
    }
    const toggle = event.target.closest('[data-dropdown-toggle]');
    const current = toggle?.closest('[data-dropdown]');
    for (const menu of menus()) if (menu !== current && !menu.contains(event.target)) close(menu);
    if (current) {
      const opening = toggle.getAttribute('aria-expanded') !== 'true';
      if (opening) open(current);
      else close(current);
      return;
    }
    const selected = event.target.closest('.dropdown-panel a,.dropdown-panel button');
    if (selected && !selected.disabled) {
      if (root.querySelector('dialog[open]')) return;
      const menu = selected.closest('[data-dropdown]');
      // Dialogs and screen changes may already have moved focus to their destination.
      close(menu, document.activeElement === selected);
    }
  });
  root.addEventListener('keydown', (event) => {
    const menu = event.target.closest('[data-dropdown]');
    if (!menu) return;
    const toggle = menu.querySelector('[data-dropdown-toggle]');
    const panel = menu.querySelector('.dropdown-panel');
    if (event.key === 'Tab' && panel.id === 'site-menu-panel' && !panel.hidden) {
      const targets = [toggle, ...panel.querySelectorAll('a,button')].filter(
        (el) => !el.disabled && el.getClientRects().length,
      );
      const first = targets[0],
        last = targets.at(-1);
      if (event.shiftKey && event.target === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && event.target === last) {
        event.preventDefault();
        first.focus();
      }
    }
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault();
      close(menu, true);
    }
    if (event.key === 'ArrowDown' && event.target === toggle) {
      event.preventDefault();
      open(menu);
      [...panel.querySelectorAll('a,button')]
        .find((el) => !el.hidden && !el.disabled && el.getClientRects().length)
        ?.focus();
    }
  });
  root.addEventListener('focusin', (event) => {
    if (root.querySelector('dialog[open]')) return;
    for (const menu of menus()) if (!menu.contains(event.target)) close(menu);
  });
  globalThis.window?.addEventListener('resize', () =>
    menus().forEach((menu) =>
      close(menu, menu.querySelector('.dropdown-panel').contains(root.activeElement)),
    ),
  );
}
