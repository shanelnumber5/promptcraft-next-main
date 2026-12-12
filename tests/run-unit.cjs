const { spawnSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const tests = [
  'json-request',
  'chatmt-worker',
  'chatmt-profile',
  'design',
  'babbage',
  'maya',
  'characters',
  'dialogue-portrait',
  'idea-lab',
  'creative',
  'exploration-controller',
  'repository',
  'workspace-review',
  'rubric',
  'workspace-project',
  'workspace-workflow',
  'babbage-cameo',
  'shared-controller',
  'ai-waiting',
  'feedback-conversation',
  'conversation-revision',
  'architecture',
  'scenario-studio',
  'opening-route',
  'narration',
  'viewport-layout',
  'round-two',
  'educator-work-protection',
  'story-flow.test.mjs',
  'reading-controls',
  'screen-flow.test.mjs',
];
for (const name of tests) {
  const result = spawnSync(
    process.execPath,
    [
      '--require',
      path.join(__dirname, 'helpers/offline-fetch.cjs'),
      path.join(__dirname, 'unit', name.endsWith('.mjs') ? name : name + '.test.cjs'),
    ],
    { cwd: root, stdio: 'inherit', timeout: 120000 },
  );
  if (result.error || result.status !== 0) {
    if (result.error) console.error(result.error.message);
    process.exit(result.status || 1);
  }
}
console.log(`PASS: ${tests.length} offline unit suites. No browser or live AI verification.`);
