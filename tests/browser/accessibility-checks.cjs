const assert = require('node:assert/strict');

module.exports = async ({
  send,
  evaluate,
  waitFor,
  accessibleScreen,
  shot,
  key,
  keyboardReach,
}) => {
  for (const [width, height] of [
    [1280, 800],
    [820, 1024],
    [390, 844],
    [320, 568],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
    for (const view of [
      'home',
      'how-to-play',
      'about',
      'babbage',
      'privacy',
      'guide',
      'lab',
      'play',
    ]) {
      if (view === 'play') await evaluate('localStorage.clear()');
      const url = `http://127.0.0.1:8783/${view === 'home' ? '' : 'studio.html'}?view=${view}${view === 'play' ? '&story=1' : ''}`;
      await send('Page.navigate', { url });
      await waitFor(
        `location.href === ${JSON.stringify(url)} && document.readyState === "complete" && !!document.querySelector("#app h1, #scenario .paper-title")`,
      );
      await accessibleScreen(`${width}/${view}`);
      if (view !== 'home')
        assert(
          await evaluate(
            '!!document.querySelector(document.querySelector(".skip-link").getAttribute("href"))',
          ),
          `${view}: skip link destination`,
        );
      await shot(`accessibility-${width}-${view}`);
    }
    // Native dialogs must close with Escape and return focus to the opener.
    await evaluate(
      'document.querySelector("[data-action=open-references]").focus(); document.querySelector("[data-action=open-references]").click()',
    );
    await waitFor('!!document.querySelector("dialog[open]")');
    await accessibleScreen(`${width}/references`);
    await shot(`accessibility-${width}-references`);
    await evaluate('document.querySelector("[data-reference-tab=samples]")?.click()');
    await key('Escape', 'Escape', 27);
    await waitFor('!document.querySelector(".reference-dialog")');
    assert(
      await evaluate('document.activeElement.matches("[data-action=open-references]")'),
      'References return focus to Sources',
    );
    await evaluate(`(() => {
      const restart = document.querySelector('button[data-action=restart-module]');
      restart.focus();
      restart.click();
    })()`);
    await waitFor('!!document.querySelector("dialog[open]")');
    await accessibleScreen(`${width}/restart`);
    await shot(`accessibility-${width}-restart`);
    await key('Escape', 'Escape', 27);
    await waitFor('!document.querySelector(".restart-dialog")');
    assert(
      await evaluate('document.activeElement.matches("[data-action=restart-module]")'),
      'Restart returns focus to its button',
    );
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/?view=home' });
    await waitFor('document.readyState === "complete" && !!document.querySelector("#water-scene")');
    await keyboardReach('#about .paper-title');
    await key('Enter', 'Enter', 13);
    await keyboardReach('[data-open=info]');
    await key('Enter', 'Enter', 13);
    assert(
      await evaluate(
        'document.activeElement.id === "info-title" && !!document.querySelector("dialog.info-dialog[open]")',
      ),
      'Information navigation announces the new page',
    );
    console.log(
      `${width}px PASS: public routes, skip destinations, dialog Escape and focus restoration, in-place page navigation.`,
    );
  }
};
