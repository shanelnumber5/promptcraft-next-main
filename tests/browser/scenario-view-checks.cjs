const assert = require('node:assert/strict');

module.exports = async ({ send, evaluate, waitFor, shot }) => {
  const click = (selector) =>
    evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  for (const [device, width, height] of [
    ['smartboard', 1920, 1080],
    ['desktop', 1280, 720],
    ['phone', 390, 844],
    ['small-phone', 320, 568],
    ['landscape', 844, 390],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
    await send('Page.navigate', { url: 'http://127.0.0.1:8783/scenario-menu.html?mockBabbage=1' });
    await waitFor(
      'document.readyState==="complete" && !!document.querySelector(".scenario-start")',
    );
    await evaluate('document.fonts.ready');
    assert.equal(
      await evaluate('document.querySelector("main h1").textContent.trim()'),
      'Guided Scenario',
    );
    assert.equal(
      await evaluate('document.querySelectorAll("main a").length'),
      2,
      'One start and one return action',
    );
    await shot(device + '-entrance');
    await evaluate(
      'localStorage.removeItem("promptcraft_next_opening_v1");localStorage.removeItem("promptcraft_scenario_studio_v1")',
    );
    await click('.scenario-start');
    await waitFor('!!document.querySelector(".guided-speech")');
    const checkDialogue = async (label) => {
      await evaluate('document.fonts.ready');
      await evaluate('Promise.all([...document.images].map(img=>img.decode().catch(()=>{})))');
      const geometry = await evaluate(`(()=>{
        const room=document.querySelector('.guided-classroom').getBoundingClientRect();
        const speech=document.querySelector('.guided-speech').getBoundingClientRect();
        const cast=document.querySelector('.guided-cast').getBoundingClientRect();
        const images=[...document.querySelectorAll('.guided-portrait img')].filter(img=>img.getBoundingClientRect().width);
        const portraits=images.map(img=>{const r=img.getBoundingClientRect(),frame=img.closest('.guided-portrait-art').getBoundingClientRect();return {fits:r.left>=frame.left-1 && r.right<=frame.right+1 && r.top>=frame.top-1 && r.bottom<=frame.bottom+1,contain:getComputedStyle(img).objectFit==='contain'};});
        const scroller=document.querySelector('.guided-classroom');
        return {portraits,bottom:speech.bottom<=room.bottom+1,reachable:speech.bottom<=room.top+scroller.scrollHeight+1,left:speech.left>=room.left,right:speech.right<=room.right+1,below:cast.bottom<=speech.top+1,castHeight:cast.height,nav:document.querySelector('.scene-actions').getBoundingClientRect().bottom<=innerHeight+1};
      })()`);
      assert(
        geometry.portraits.every((p) => p.fits && p.contain),
        'Full portraits fit their frames: ' + JSON.stringify(geometry),
      );
      assert(
        (geometry.bottom || (width < 700 && height < 650 && geometry.reachable)) &&
          geometry.left &&
          geometry.right &&
          geometry.nav,
        'Dialogue and navigation fit: ' + JSON.stringify(geometry),
      );
      if (height > 550) assert(geometry.below, 'Dialogue stays below the cast');
      assert(geometry.castHeight >= 150, 'The portrait is not reduced to a tiny figure');
      await shot(device + '-' + label);
    };
    await checkDialogue('maya');
    assert.equal(
      await evaluate('document.querySelector(".scene-progress").getAttribute("aria-valuenow")'),
      '1',
    );
    assert.equal(
      await evaluate('document.querySelectorAll(".scene-progress li").length'),
      0,
      'Progress is not a row of false navigation buttons',
    );
    await click('[data-action="reveal-board"]');
    await waitFor('!!document.querySelector(".guided-board:not(.guided-speech)")');
    if (width === 1920)
      assert(
        await evaluate(
          '(()=>{const board=document.querySelector(".guided-board");return board.scrollHeight<=board.clientHeight+2;})()',
        ),
        'Plan fits the smartboard',
      );
    await shot(device + '-plan');
    await click('[data-action="next"]');
    await waitFor('!!document.querySelector(".guided-speech")');
    await checkDialogue('pixel');
    assert.equal(
      await evaluate('document.querySelector(".scene-progress").getAttribute("aria-valuenow")'),
      '2',
    );
    console.log(
      device +
        ' PASS: clear entrance, complete portraits, bottom dialogue, visible next action and advancing progress.',
    );
  }
};
