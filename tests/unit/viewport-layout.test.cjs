const assert = require('node:assert/strict');

(async () => {
  const { fitViewportPanel, observeViewportLayout } = await import(
    '../../src/shared/viewport-layout.js'
  );
  let height;
  const app = {
    querySelector: () => ({
      getBoundingClientRect: () => ({ top: 120 }),
      style: {
        setProperty: (_, value) => {
          height = value;
        },
      },
    }),
    ownerDocument: {},
  };
  const listeners = new Map(),
    visualListeners = new Map(),
    frames = new Map();
  let id = 0;
  const viewport = {
    innerHeight: 800,
    scrollY: 0,
    visualViewport: {
      height: 400,
      offsetTop: 20,
      addEventListener: (event, callback) => visualListeners.set(event, callback),
      removeEventListener: (event) => visualListeners.delete(event),
    },
    getComputedStyle: () => ({ marginBottom: '8px', paddingBottom: '12px' }),
    addEventListener: (event, callback) => listeners.set(event, callback),
    removeEventListener: (event) => listeners.delete(event),
    requestAnimationFrame: (callback) => {
      frames.set(++id, callback);
      return id;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
  };
  fitViewportPanel(app, '.panel', '--height', viewport);
  assert.equal(height, '280px', 'Keyboard height, visual offset, and app spacing are respected');
  viewport.visualViewport.height = 80;
  fitViewportPanel(app, '.panel', '--height', viewport);
  assert.equal(height, '0px', 'Short windows do not force a 240px overflowing panel');
  let calls = 0;
  const dispose = observeViewportLayout(app, () => calls++, viewport);
  listeners.get('resize')();
  visualListeners.get('resize')();
  visualListeners.get('scroll')();
  assert.equal(frames.size, 1, 'A burst of viewport events schedules one layout');
  const [frameId, callback] = [...frames][0];
  frames.delete(frameId);
  callback();
  assert.equal(calls, 1);
  listeners.get('resize')();
  dispose();
  assert.equal(frames.size, 0);
  assert.equal(listeners.size + visualListeners.size, 0, 'Departure cleans up all listeners');
  console.log(
    'PASS: visual viewport sizing, short screens, frame coalescing, and listener cleanup.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
