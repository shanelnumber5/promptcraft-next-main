const assert = require('node:assert/strict');
exports.measure = async ({ send, evaluate, waitFor, shot }) => {
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1600,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  });
  await send('Page.navigate', { url: 'http://127.0.0.1:8783/index.html' });
  await waitFor("document.readyState==='complete' && !!document.querySelector('.utility')");
  for (const guide of [false, true]) {
    if (guide) await evaluate("document.querySelector('.utility').click()");
    await new Promise((resolve) => setTimeout(resolve, 700));
    const fps = await evaluate(`new Promise(resolve=>{
      const target=document.querySelector('${guide ? '.info-art' : '.home'}');
      let start, frames=0;
      function move(now){
        start ??= now;
        const elapsed=now-start;
        target.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:340+200*Math.sin(elapsed/400),clientY:410+160*Math.cos(elapsed/350)}));
        if(elapsed>=2200) frames++;
        if(elapsed<5200) requestAnimationFrame(move);
        else resolve(Math.round(frames*1000/(elapsed-2200)));
      }
      requestAnimationFrame(move);
    })`);
    const name = guide ? 'guide' : 'menu';
    console.log(name, fps, 'FPS');
    await shot(name + '-ripples');
    if (guide) {
      assert.equal(await evaluate("document.querySelector('.info-art').dataset.relief"), 'assets/living-painting/info-relief.webp');
      await evaluate("document.querySelector('#info-tab-play').click()");
      assert(
        await evaluate(
          "document.querySelector('.info-texture').getContext('2d').getImageData(0,0,400,500).data.some((v,i)=>i%4===3 && v>0)",
        ),
      );
      assert.equal(await evaluate("document.querySelector('.info-art').textContent.trim()"), '');
      await send('Emulation.setTouchEmulationEnabled', { enabled: true });
      await send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: 300, y: 300 }],
      });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await waitFor("document.querySelector('.info-art').getAttribute('aria-pressed')==='true'");
      await shot('play-relief');
      await evaluate("document.querySelector('.info-art').focus()");
      for (const type of ['keyDown', 'keyUp'])
        await send('Input.dispatchKeyEvent', {
          type,
          key: 'Enter',
          code: 'Enter',
          windowsVirtualKeyCode: 13,
          text: type === 'keyDown' ? '\r' : '',
        });
      await waitFor("document.querySelector('.info-art').getAttribute('aria-pressed')==='false'");
    }
  }
};
if (require.main === module) {
  process.env.PC_BROWSER_FEATURE = 'reveal';
  require('./browser-harness.cjs');
}
