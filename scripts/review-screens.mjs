import fs from 'node:fs/promises';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createAppServer } from '../server/index.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const staticHandler = createAppServer({ root }).listeners('request')[0];
const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (['/review.html', '/audit.html', '/audit-catalog.js'].includes(pathname)) {
    const filename = pathname === '/audit.html' ? './audit.html' : './audit-catalog.js';
    let html;
    if (pathname === '/review.html') {
      const template = await fs.readFile(new URL('../studio.html', import.meta.url), 'utf8');
      const fixture = await fs.readFile(new URL('./review-fixture.js', import.meta.url), 'utf8');
      html = template
        .replace('<head>', '<head><base href="/index.html">')
        .replace(
          /<script type="module" src="src\/app\/entry\.js[^>]*><\/script>/,
          `<script type="module">${fixture.replaceAll('</script', '<\\/script')}</script>`,
        );
    } else html = await fs.readFile(new URL(filename, import.meta.url), 'utf8');
    res.writeHead(200, {
      'Content-Type': pathname.endsWith('.js')
        ? 'text/javascript; charset=utf-8'
        : 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(html);
  } else staticHandler(req, res);
});
const port = Number(process.env.PORT || 3081);
server.listen(port, '127.0.0.1', () =>
  console.log(
    'Local sample-data review: http://127.0.0.1:' +
      port +
      '/review.html?screen=loading\nScreens: loading, suggested, rubric, final, offline, empty-review, board-plan, board-wrong, board-last, guide. No AI requests are made.',
  ),
);
