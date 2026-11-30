import fs from 'node:fs/promises';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createAppServer } from '../server/index.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const template = await fs.readFile(new URL('../index.html', import.meta.url), 'utf8');
const fixture = await fs.readFile(new URL('./review-fixture.js', import.meta.url), 'utf8');
const html = template.replace(
  /<script type="module" src="src\/app\/entry\.js[^>]*><\/script>/,
  `<script type="module">${fixture.replaceAll('</script', '<\\/script')}</script>`,
);
const staticHandler = createAppServer({ root }).listeners('request')[0];
const server = http.createServer((req, res) => {
  if (new URL(req.url, 'http://localhost').pathname === '/review.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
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
