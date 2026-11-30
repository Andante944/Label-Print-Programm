'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));
const dist = path.join(root, 'dist');
const version = pkg.version;
const fileName = 'StickerPrint-Setup-' + version + '.exe';
const installer = path.join(dist, fileName);

if (!fs.existsSync(installer)) {
  console.error('Не найден установщик: ' + installer);
  console.error('Сначала выполните: npm run dist');
  process.exit(1);
}

const outDir = path.join(dist, 'updates');
fs.mkdirSync(outDir, { recursive: true });

const buffer = fs.readFileSync(installer);
const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
const notesFile = path.join(outDir, 'notes.txt');
const notes = fs.existsSync(notesFile) ? fs.readFileSync(notesFile, 'utf8').trim() : '';

const manifest = {
  version: version,
  file: fileName,
  sha256: sha256,
  size: buffer.length,
  notes: notes,
  publishedAt: new Date().toISOString()
};

fs.writeFileSync(path.join(outDir, 'updates.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
fs.copyFileSync(installer, path.join(outDir, fileName));

console.log('Каталог обновления готов: ' + outDir);
console.log('  версия: ' + version);
console.log('  файл:   ' + fileName + ' (' + (buffer.length / 1024 / 1024).toFixed(1) + ' МБ)');
console.log('  sha256: ' + sha256);
console.log('');
console.log('Скопируйте updates.json и ' + fileName + ' в сетевую папку или на HTTP-сервер,');
console.log('затем укажите этот источник в StickerPrint → версия → Обновления.');
