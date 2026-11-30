'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const problems = [];

function listJs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((name) => name.endsWith('.js'))
    .map((name) => path.join(dir, name));
}

const files = listJs(path.join(root, 'app', 'js')).concat(listJs(path.join(root, 'electron')));
files.push(path.join(root, 'scripts', 'check.js'));

files.forEach((file) => {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    problems.push('Синтаксис: ' + path.relative(root, file) + '\n' + (result.stderr || result.stdout));
  }
});

const htmlFiles = [path.join(root, 'app', 'index.html'), path.join(root, 'app', 'print.html')];
htmlFiles.forEach((file) => {
  const html = fs.readFileSync(file, 'utf8');
  const refs = [];
  const re = /(?:src|href)="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    if (/^(https?:|data:|#)/.test(m[1])) continue;
    refs.push(m[1]);
  }
  refs.forEach((ref) => {
    const target = path.join(path.dirname(file), ref);
    if (!fs.existsSync(target)) {
      problems.push('Нет файла ' + ref + ' (ссылка из ' + path.basename(file) + ')');
    }
  });
});

// Грубая проверка парности фигурных скобок в CSS
['app/css/app.css', 'app/css/print.css'].forEach((rel) => {
  const file = path.join(root, rel);
  const css = fs.readFileSync(file, 'utf8');
  let depth = 0;
  for (const ch of css) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    if (depth < 0) break;
  }
  if (depth !== 0) problems.push('CSS: несбалансированные скобки в ' + rel + ' (' + depth + ')');
});

if (problems.length) {
  console.error('Проверка не пройдена:\n\n' + problems.join('\n\n'));
  process.exit(1);
}

console.log('OK: ' + files.length + ' JS-файлов, ' + htmlFiles.length + ' HTML, CSS в порядке.');
