import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsers } from 'prettier/plugins/babel';

const root = fileURLToPath(new URL('../', import.meta.url));
function filesIn(directory) {
  return fs
    .readdirSync(directory, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
}
const sources = ['src', 'server', 'netlify', 'scripts', 'tests']
  .flatMap((directory) => filesIn(path.join(root, directory)))
  .filter((file) => /\.(?:[cm]?js|html)$/.test(file))
  .map((file) => ({ file, text: fs.readFileSync(file, 'utf8') }));

// Conservative by design: shadowed names can hide unused bindings. Fixture strings
// count as external references because browser tests import modules inside them.
function referencesIn(node, references = new Set(), parent = null, key = '') {
  if (!node || typeof node !== 'object') return references;
  if (
    node.type === 'Identifier' &&
    !parent?.type.startsWith('Import') &&
    !(['id', 'key', 'label'].includes(key) && !parent.computed) &&
    !(key === 'property' && !parent.computed)
  )
    references.add(node.name);
  for (const [childKey, value] of Object.entries(node)) {
    if (['loc', 'comments', 'tokens'].includes(childKey)) continue;
    if (Array.isArray(value))
      value.forEach((child) => referencesIn(child, references, node, childKey));
    else if (value && typeof value === 'object') referencesIn(value, references, node, childKey);
  }
  return references;
}

const issues = [];
const modules = sources.filter(
  ({ file }) => file.startsWith(path.join(root, 'src') + path.sep) && file.endsWith('.js'),
);
for (const { file, text } of modules) {
  const ast = parsers.babel.parse(text);
  const references = referencesIn(ast.program);
  const report = (node, message) =>
    issues.push(`${path.relative(root, file)}:${node.loc.start.line}: ${message}`);
  for (const statement of ast.program.body) {
    if (statement.type === 'ImportDeclaration') {
      for (const specifier of statement.specifiers)
        if (!references.has(specifier.local.name))
          report(specifier, `Unused import: ${specifier.local.name}`);
      continue;
    }
    const exported = statement.type === 'ExportNamedDeclaration';
    const declaration = exported ? statement.declaration : statement;
    const names =
      declaration?.type === 'FunctionDeclaration' || declaration?.type === 'ClassDeclaration'
        ? [declaration.id]
        : declaration?.type === 'VariableDeclaration'
          ? declaration.declarations.map(({ id }) => id).filter(({ type }) => type === 'Identifier')
          : [];
    for (const name of names) {
      if (references.has(name.name)) continue;
      if (
        exported &&
        sources.some(
          (other) => other.file !== file && new RegExp(`\\b${name.name}\\b`).test(other.text),
        )
      )
        continue;
      report(name, `Unreferenced ${exported ? 'export' : 'declaration'}: ${name.name}`);
    }
  }
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else
  console.log(
    `PASS: source usage audit for ${modules.length} browser modules (imports and top-level declarations).`,
  );
