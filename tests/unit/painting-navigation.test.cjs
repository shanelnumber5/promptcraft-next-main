const assert = require('node:assert/strict');
(async () => {
  const originalLocation = global.location;
  const originalDocument = global.document;
  const destinations = [];
  global.location = {
    href: 'https://example.test/studio.html?view=workspace',
    origin: 'https://example.test',
    search: '?view=workspace',
    assign: (url) => destinations.push(url),
  };
  const { paintingReturnURL, mountPaintingNavigation } = await import(
    '../../src/shared/painting-navigation.js'
  );
  assert.equal(
    paintingReturnURL().href,
    'https://example.test/index.html?returnToPainting=workspace#workspace',
  );
  for (const view of ['scenario', 'play'])
    assert.equal(
      paintingReturnURL(new URLSearchParams({ view })).searchParams.get('returnToPainting'),
      'scenario',
    );
  for (const view of ['lab', 'guide']) {
    const url = paintingReturnURL(new URLSearchParams({ view }));
    assert.equal(url.hash, '#' + view);
    assert.equal(
      url.searchParams.has('returnToPainting'),
      false,
      'Secondary pages skip the circuit journey',
    );
  }
  assert.equal(
    paintingReturnURL(
      new URLSearchParams({ view: 'workspace', paintingSection: 'https://evil.test' }),
    ).origin,
    'https://example.test',
  );
  assert.equal(
    paintingReturnURL(new URLSearchParams({ view: 'workspace' })).searchParams.has('mockBabbage'),
    false,
    'Normal navigation never forces simulated AI',
  );
  assert.equal(
    paintingReturnURL(
      new URLSearchParams({ view: 'workspace', mockBabbage: '1' }),
    ).searchParams.get('mockBabbage'),
    '1',
  );
  let click;
  global.document = {
    addEventListener(type, listener) {
      assert.equal(type, 'click');
      click = listener;
    },
  };
  mountPaintingNavigation();
  const link = {
    href: 'https://example.test/studio.html?view=home',
    target: '',
    hasAttribute: () => false,
  };
  const event = (extra) => ({
    target: { closest: () => link },
    button: 0,
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    ...extra,
  });
  click(event({ defaultPrevented: true }));
  assert.equal(destinations.length, 0, 'A failed-save navigation guard must block leaving');
  click(event({ ctrlKey: true }));
  assert.equal(destinations.length, 0, 'Modified clicks keep normal browser behavior');
  const successful = event();
  click(successful);
  assert.equal(destinations.length, 1);
  assert.equal(successful.defaultPrevented, true);
  assert.equal(
    destinations[0],
    'https://example.test/index.html?returnToPainting=workspace#workspace',
  );
  link.href = 'https://other.test/?view=home';
  click(event());
  assert.equal(destinations.length, 1, 'External destinations are never intercepted');
  global.location = originalLocation;
  global.document = originalDocument;
  console.log(
    'PASS: painting returns, main-branch journeys, secondary direct routes, explicit simulation and failed-save navigation protection.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
