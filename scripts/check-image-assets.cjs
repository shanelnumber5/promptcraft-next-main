// Optional decoder check: node scripts/check-image-assets.cjs /path/to/dwebp
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'promptcraft-image-check-'));
let bytes = 0,
  count = 0;
try {
  for (const directory of ['characters/maya', 'characters/pixel', 'backgrounds', 'people']) {
    for (const name of fs.readdirSync(path.join(root, 'assets', directory))) {
      if (!name.endsWith('.webp')) continue;
      const file = path.join(root, 'assets', directory, name);
      const image = fs.readFileSync(file);
      if (
        image.toString('ascii', 0, 4) !== 'RIFF' ||
        image.toString('ascii', 8, 12) !== 'WEBP' ||
        image.readUInt32LE(4) + 8 !== image.length
      )
        throw Error('Invalid WebP container: ' + file);
      bytes += image.length;
      count++;
      if (process.argv[2])
        execFileSync(process.argv[2], ['-quiet', file, '-o', path.join(temp, 'decoded.png')]);
    }
  }
  const logo = fs.readFileSync(path.join(root, 'assets/brand/babbage-mark-small.svg'), 'utf8');
  const embedded = Buffer.from(logo.match(/data:image\/webp;base64,([^"']+)/)[1], 'base64');
  const logoFile = path.join(temp, 'logo.webp');
  fs.writeFileSync(logoFile, embedded);
  if (process.argv[2])
    execFileSync(process.argv[2], ['-quiet', logoFile, '-o', path.join(temp, 'logo.png')]);
  bytes += Buffer.byteLength(logo);
  console.log(
    `${count + 1} optimized assets: ${bytes} bytes. ${process.argv[2] ? 'All decoded successfully.' : 'Pass a dwebp executable to check decoding.'}`,
  );
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
