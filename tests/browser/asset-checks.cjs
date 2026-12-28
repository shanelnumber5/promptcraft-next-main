const assert = require('node:assert/strict');
const path = require('node:path');
const { filesIn } = require('../helpers/source-files.cjs');

module.exports = async (evaluate) => {
  const root = path.resolve(__dirname, '../..');
  const images = filesIn(path.join(root, 'assets'))
    .filter((file) => /\.(webp|png|svg)$/.test(file))
    .map((file) => path.relative(root, file).split(path.sep).join('/'));
  const result = await evaluate(`(async () => {
    const bounds = [];
    for (const file of ${JSON.stringify(images)}) {
      const image = new Image();
      image.src = '/' + file;
      await image.decode();
      if (!file.includes('/characters/')) continue;
      if (image.naturalWidth !== 832 || image.naturalHeight !== 1177) throw Error(file + ': portrait dimensions');
      const canvas = document.createElement('canvas');
      canvas.width = 832;
      canvas.height = 1177;
      const context = canvas.getContext('2d', {willReadFrequently: true});
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, 832, 1177).data;
      let top = 1177, bottom = 0, visible = 0;
      for (let y = 0; y < 1177; y++) for (let x = 0; x < 832; x++) {
        const alpha = pixels[(y * 832 + x) * 4 + 3];
        if ((x === 0 || x === 831 || y === 0 || y === 1176) && alpha) throw Error(file + ': opaque edge');
        if (alpha >= 128) { visible++; top = Math.min(top, y); bottom = Math.max(bottom, y); }
      }
      if (visible <= 832 * 1177 * .1) throw Error(file + ': missing character');
      bounds.push({top, bottom});
    }
    const fonts = await Promise.all(['Fraunces', 'Manrope'].map(async family => {
      const faces = await document.fonts.load('700 24px ' + family);
      return faces.length > 0 && faces.every(face => face.status === 'loaded');
    }));
    return {bounds, fonts};
  })()`);
  assert.equal(result.bounds.length, 20);
  for (const edge of ['top', 'bottom']) {
    const values = result.bounds.map((bounds) => bounds[edge]);
    assert(Math.max(...values) - Math.min(...values) <= 20, 'Consistent portrait ' + edge);
  }
  assert.deepEqual(result.fonts, [true, true], 'Both variable WOFF2 fonts load');
  console.log(
    'PASS: every active image decodes, twenty portraits keep transparent edges and placement, and both WOFF2 fonts load.',
  );
};
