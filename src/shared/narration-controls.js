function headerLabel(button, full, short) {
  button.innerHTML = `<span class="audio-label-wide">${full}</span><span class="audio-label-short" aria-hidden="true">${short}</span>`;
  button.setAttribute('aria-label', full);
}
export function updateNarrationControls(app, audio) {
  const toggle = app.querySelector('[data-action="toggle-narration"]');
  if (!toggle) return;
  toggle.disabled = !audio.available;
  toggle.setAttribute('aria-pressed', String(audio.enabled));
  toggle.textContent = audio.enabled ? 'Stop narration' : 'Read aloud';
  const repeat = app.querySelector('[data-action="repeat-narration"]');
  if (repeat) repeat.disabled = !audio.enabled;
  const status = app.querySelector('.narration-status');
  if (status) {
    status.setAttribute(
      'data-audio-error',
      String(!audio.available || audio.message.includes('could not play')),
    );
    status.textContent =
      audio.message ||
      (audio.available
        ? 'Dialogue and smartboard audio · device voices'
        : 'Audio is unavailable in this browser. Read the dialogue below.');
  }
  const header = globalThis.document?.querySelector('[data-header-story-audio]');
  if (header && !header.hidden) {
    const headerToggle = header.querySelector('[data-action="toggle-narration"]');
    const headerRepeat = header.querySelector('[data-action="repeat-narration"]');
    if (headerToggle) {
      headerToggle.disabled = toggle.disabled;
      headerLabel(
        headerToggle,
        audio.enabled ? 'Stop narration' : 'Read aloud',
        audio.enabled ? 'Stop' : 'Listen',
      );
      headerToggle.setAttribute('aria-pressed', String(audio.enabled));
    }
    if (headerRepeat) headerRepeat.disabled = !audio.enabled;
    const headerStatus = header.querySelector('.narration-status');
    if (headerStatus && status) headerStatus.textContent = status.textContent;
  }
}

// The source controls stay inside the activity so its existing event handlers
// continue to own narration. The header exposes matching controls.
export function mountHeaderNarration(app) {
  const header = globalThis.document?.querySelector('[data-header-story-audio]');
  if (!header) return;
  const source = app.querySelector('.narration-controls');
  header.replaceChildren();
  header.hidden = !source;
  if (!source) return;
  const controls = source.cloneNode(true);
  controls.querySelector('.narration-status')?.classList.add('sr-only');
  for (const button of controls.querySelectorAll('[data-action]')) {
    headerLabel(
      button,
      button.dataset.action === 'repeat-narration' ? 'Read again' : 'Read aloud',
      button.dataset.action === 'repeat-narration' ? 'Replay' : 'Listen',
    );
    button.addEventListener('click', () => {
      source.querySelector(`[data-action="${button.dataset.action}"]`)?.click();
    });
  }
  header.append(controls);
}
