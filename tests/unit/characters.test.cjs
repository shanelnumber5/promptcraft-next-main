const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const { characterArt } = await import('../../src/shared/character-art.js');
  const { discussionOpening } = await import('../../src/features/opening/content.js');
  let count = 0;
  for (const [identity, poses] of Object.entries(characterArt)) {
    for (const [pose, file] of Object.entries(poses)) {
      assert(
        file.startsWith(`assets/characters/${identity}/${identity}_`),
        'Character identities stay in their own catalogs',
      );
      const optimized = fs.readFileSync(path.resolve(__dirname, '../..', file));
      assert(file.endsWith('.webp'), 'Browser uses optimized portraits');
      assert.equal(optimized.toString('ascii', 0, 4), 'RIFF');
      assert.equal(optimized.toString('ascii', 8, 16), 'WEBPVP8X');
      assert(optimized[20] & 0x10, 'Optimized portrait keeps transparency');
      assert.equal(optimized.readUIntLE(24, 3) + 1, 832);
      assert.equal(optimized.readUIntLE(27, 3) + 1, 1177);
      count++;
    }
  }
  assert.equal(count, 20, 'All twenty inspected poses are declared available');
  for (const scene of discussionOpening.scenes) {
    for (const [identity, file] of Object.entries(scene.portraits || {}))
      assert(
        Object.values(characterArt[identity]).includes(file),
        'Scene portraits belong to the intended character',
      );
  }
  console.log(
    'PASS: distinct realistic character catalogs, twenty 832×1177 WebP portraits, alpha headers and scene ownership. Pixel transparency is checked in Chrome.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
