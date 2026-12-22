import { downloadProjectFile, parseProjectFile, MAX_PROJECT_BYTES } from './project-file.js';

// Project-file interaction is independent of studio navigation and rendering.
export function mountProjectFiles(
  app,
  {
    scenario,
    getState,
    isPending,
    isBlocked,
    save,
    onImported,
    confirm = (message) => window.confirm(message),
  },
) {
  const notify = (message) => {
    const notice = app.querySelector('.design-notice');
    if (notice) notice.textContent = message;
  };
  app.addEventListener('change', async (event) => {
    if (!event.target.matches('[data-project-file-input]')) return;
    const input = event.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file || isPending() || isBlocked()) return;
    if (file.size > MAX_PROJECT_BYTES) return notify('Project file is too large.');
    let imported;
    try {
      imported = parseProjectFile(await file.text());
      if ((imported.experience === 'scenario') !== scenario)
        throw Error(
          'Open this project in its original path: ' +
            (imported.experience === 'scenario' ? 'Scenario 1.' : 'Workshop.'),
        );
    } catch (error) {
      notify(error.message);
      return;
    }
    if (
      !confirm(
        'Open this project? It will replace your current browser workspace. Download your current project first if you want to keep it.',
      )
    )
      return;
    if (!save(imported)) return notify(imported.saveNotice);
    onImported(imported);
  });
  return {
    download() {
      if (isBlocked()) return;
      downloadProjectFile(getState());
      notify('Project download started. Keep the JSON file to reopen this work later.');
    },
    open() {
      if (!isBlocked()) app.querySelector('[data-project-file-input]')?.click();
    },
  };
}
