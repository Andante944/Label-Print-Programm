'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell, Menu, screen, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const https = require('https');
const http = require('http');
const crypto = require('crypto');

const IS_SMOKE = process.env.STICKER_SMOKE === '1';
const APP_ROOT = path.join(__dirname, '..');
const RENDERER = path.join(APP_ROOT, 'app', 'index.html');
const PRINT_PAGE = path.join(APP_ROOT, 'app', 'print.html');

let mainWindow = null;
let boundsTimer = null;
let pendingOpenPath = findLaunchFile(process.argv);

function findLaunchFile(argv) {
  for (const arg of argv || []) {
    if (!arg || typeof arg !== 'string') continue;
    if (!/\.(sticker|json|btw)$/i.test(arg)) continue;
    try {
      if (fs.existsSync(arg) && fs.statSync(arg).isFile()) return path.resolve(arg);
    } catch { /* ignore */ }
  }
  return null;
}

if (IS_SMOKE) {
  const smokeData = path.join(APP_ROOT, 'smoke', 'user-data');
  fs.rmSync(smokeData, { recursive: true, force: true });
  fs.mkdirSync(smokeData, { recursive: true });
  app.setPath('userData', smokeData);
}

/* Development/testing: run against an isolated data folder. */
if (process.env.STICKER_USER_DATA) {
  const customData = path.resolve(process.env.STICKER_USER_DATA);
  fs.mkdirSync(customData, { recursive: true });
  app.setPath('userData', customData);
}

/* ------------------------------------------------------------------ */
/* JSON storage                                                        */
/* ------------------------------------------------------------------ */

function dataPath(name) {
  return path.join(app.getPath('userData'), name);
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  try {
    if (fs.existsSync(file)) fs.copyFileSync(file, file + '.bak');
  } catch { /* backup is best-effort */ }
  fs.renameSync(tmp, file);
}

/* ------------------------------------------------------------------ */
/* Window                                                              */
/* ------------------------------------------------------------------ */

function loadWindowState() {
  return readJson(dataPath('window.json'), { width: 1480, height: 940 });
}

function saveWindowState(win) {
  if (!win || win.isDestroyed() || win.isMinimized() || win.isMaximized()) return;
  const b = win.getBounds();
  writeJsonAtomic(dataPath('window.json'), b);
}

function createMainWindow() {
  const state = loadWindowState();

  const windowOptions = {
    width: state.width || 1480,
    height: state.height || 940,
    minWidth: 1120,
    minHeight: 720,
    show: false,
    backgroundColor: '#f2f3f5',
    title: 'StickerPrint',
    icon: path.join(APP_ROOT, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      backgroundThrottling: false
    }
  };

  if (typeof state.x === 'number' && typeof state.y === 'number') {
    const visible = screen.getAllDisplays().some((display) => {
      const area = display.workArea;
      return state.x + 160 > area.x && state.x < area.x + area.width - 160 &&
        state.y + 80 > area.y && state.y < area.y + area.height - 80;
    });
    if (visible) {
      windowOptions.x = state.x;
      windowOptions.y = state.y;
    }
  }

  mainWindow = new BrowserWindow(windowOptions);

  Menu.setApplicationMenu(null);
  mainWindow.loadFile(RENDERER);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    if (IS_SMOKE) runSmoke(mainWindow).catch((err) => {
      console.error('SMOKE FAILED:', err);
      app.exit(1);
    });
    else setTimeout(() => { autoCheckUpdates().catch(() => {}); }, 3000);
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url !== mainWindow.webContents.getURL()) event.preventDefault();
  });

  if (!app.isPackaged) {
    mainWindow.webContents.on('before-input-event', (event, input) => {
      if (input.key === 'F12' && input.type === 'keyDown') {
        mainWindow.webContents.toggleDevTools();
        event.preventDefault();
      }
    });
  }

  mainWindow.on('resize', () => {
    clearTimeout(boundsTimer);
    boundsTimer = setTimeout(() => saveWindowState(mainWindow), 400);
  });
  mainWindow.on('move', () => {
    clearTimeout(boundsTimer);
    boundsTimer = setTimeout(() => saveWindowState(mainWindow), 400);
  });

  let closing = false;
  mainWindow.on('close', (event) => {
    saveWindowState(mainWindow);
    if (closing) return;
    event.preventDefault();
    closing = true;
    const win = mainWindow;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (win && !win.isDestroyed()) win.destroy();
    };
    const timer = setTimeout(finish, 1500);
    win.webContents.executeJavaScript('window.SP && SP.store && SP.store.flush ? SP.store.flush().then(function(){return true;}) : true')
      .catch(() => {})
      .then(() => {
        clearTimeout(timer);
        setTimeout(finish, 60);
      });
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

/* ------------------------------------------------------------------ */
/* Printing                                                            */
/* ------------------------------------------------------------------ */

function mmToMicrons(mm) {
  return Math.max(1000, Math.round(Number(mm) * 1000));
}

function pageSizeOf(job) {
  const source = job.pageSizeMm || {
    width: job.template && job.template.widthMm,
    height: job.template && job.template.heightMm
  };
  const width = Number(source.width);
  const height = Number(source.height);
  if (!width || !height) return null;
  return { width: mmToMicrons(width), height: mmToMicrons(height) };
}

/* printToPDF expects page sizes in inches (unlike webContents.print). */
function pageSizeInchesOf(job) {
  const source = job.pageSizeMm || {
    width: job.template && job.template.widthMm,
    height: job.template && job.template.heightMm
  };
  return {
    width: Number(source.width) / 25.4,
    height: Number(source.height) / 25.4
  };
}

function createPrintWindow() {
  return new BrowserWindow({
    show: false,
    width: 900,
    height: 900,
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'print-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      backgroundThrottling: false
    }
  });
}

function waitForReady(win, jobId, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ipcMain.removeListener('print:ready', onReady);
      reject(new Error('Печатное окно не ответило'));
    }, timeoutMs || 25000);

    function onReady(event, id) {
      if (event.sender !== win.webContents || id !== jobId) return;
      clearTimeout(timer);
      ipcMain.removeListener('print:ready', onReady);
      resolve();
    }

    ipcMain.on('print:ready', onReady);
  });
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function renderPrintJob(job) {
  const win = createPrintWindow();
  try {
    await win.loadFile(PRINT_PAGE);
    const jobId = 'job-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    const ready = waitForReady(win, jobId);
    win.webContents.send('print:job', Object.assign({}, job, { jobId }));
    await ready;
    await win.webContents.executeJavaScript('document.fonts.ready.then(() => true)').catch(() => {});
    await delay(120);
    return win;
  } catch (err) {
    win.destroy();
    throw err;
  }
}

function printWebContents(wc, options) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ success: false, failureReason: 'Таймаут печати (120 с)' });
    }, 120000);

    wc.print(options, (success, failureReason) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ success, failureReason: failureReason || '' });
    });
  });
}

async function runPrintJob(job) {
  if (!job || !job.template) throw new Error('Нет данных для печати');

  const printer = job.printer && job.printer.deviceName;
  if (!printer) throw new Error('Не выбран принтер');

  const size = pageSizeOf(job);
  const base = {
    silent: true,
    printBackground: true,
    deviceName: printer,
    copies: 1,
    scaleFactor: 100,
    margins: { marginType: 'none' }
  };

  const win = await renderPrintJob(job);
  try {
    let result = await printWebContents(win.webContents, Object.assign({}, base, { pageSize: size }));
    let warning = '';

    if (!result.success && job.mode === 'sheet') {
      result = await printWebContents(win.webContents, Object.assign({}, base, { pageSize: 'A4' }));
      if (result.success) warning = 'Принтер не принял точный размер листа, использован формат A4 из драйвера.';
    }

    if (!result.success) {
      result = await printWebContents(win.webContents, base);
      if (result.success) {
        warning = 'Принтер не принял размер страницы, использован размер из драйвера. Проверьте формат бумаги в драйвере принтера.';
      }
    }

    if (!result.success) {
      return {
        ok: false,
        error: result.failureReason || 'Принтер отклонил задание. Проверьте драйвер и формат бумаги.'
      };
    }
    return { ok: true, warning };
  } finally {
    if (!win.isDestroyed()) win.destroy();
  }
}

async function runPdfJob(job) {
  const win = await renderPrintJob(job);
  try {
    const size = pageSizeInchesOf(job);
    const pdf = await win.webContents.printToPDF({
      printBackground: true,
      pageSize: size,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      preferCSSPageSize: true
    });

    const stamp = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const name = 'Стикеры-' + stamp.getFullYear() + pad(stamp.getMonth() + 1) + pad(stamp.getDate()) +
      '-' + pad(stamp.getHours()) + pad(stamp.getMinutes()) + '.pdf';

    const picked = await dialog.showSaveDialog(mainWindow, {
      title: 'Сохранить PDF',
      defaultPath: path.join(app.getPath('documents'), name),
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    });
    if (picked.canceled || !picked.filePath) return { ok: false, canceled: true };

    fs.writeFileSync(picked.filePath, pdf);
    return { ok: true, path: picked.filePath };
  } finally {
    if (!win.isDestroyed()) win.destroy();
  }
}

/* ------------------------------------------------------------------ */
/* IPC                                                                 */
/* ------------------------------------------------------------------ */

function registerIpc() {
  ipcMain.handle('state:load', () => ({
    templates: readJson(dataPath('templates.json'), null),
    settings: readJson(dataPath('settings.json'), {}),
    meta: { dataDir: app.getPath('userData') }
  }));

  ipcMain.handle('templates:save', (event, payload) => {
    writeJsonAtomic(dataPath('templates.json'), {
      version: 1,
      savedAt: new Date().toISOString(),
      templates: payload && payload.templates ? payload.templates : []
    });
    return { ok: true };
  });

  ipcMain.handle('settings:save', (event, settings) => {
    writeJsonAtomic(dataPath('settings.json'), settings || {});
    return { ok: true };
  });

  ipcMain.handle('printers:list', async () => {
    try {
      const printers = await mainWindow.webContents.getPrintersAsync();
      return printers.map((p) => ({
        name: p.name,
        displayName: p.displayName || p.name,
        description: p.description,
        status: p.status,
        isDefault: p.isDefault
      }));
    } catch (err) {
      return [];
    }
  });

  ipcMain.handle('print:job', async (event, job) => {
    try {
      return await runPrintJob(job);
    } catch (err) {
      return { ok: false, error: err.message || String(err) };
    }
  });

  ipcMain.handle('pdf:job', async (event, job) => {
    try {
      return await runPdfJob(job);
    } catch (err) {
      return { ok: false, error: err.message || String(err) };
    }
  });

  ipcMain.handle('template:export', async (event, payload) => {
    const picked = await dialog.showSaveDialog(mainWindow, {
      title: 'Экспорт шаблона',
      defaultPath: path.join(app.getPath('documents'), safeFileName(payload.name || 'sticker') + '.json'),
      filters: [{ name: 'Шаблон стикера', extensions: ['json'] }]
    });
    if (picked.canceled || !picked.filePath) return { ok: false, canceled: true };
    fs.writeFileSync(picked.filePath, JSON.stringify(payload, null, 2), 'utf8');
    return { ok: true, path: picked.filePath };
  });

  ipcMain.handle('template:import', async () => {
    const picked = await dialog.showOpenDialog(mainWindow, {
      title: 'Импорт шаблона',
      properties: ['openFile'],
      filters: [{ name: 'Шаблон стикера', extensions: ['json'] }]
    });
    if (picked.canceled || !picked.filePaths.length) return { ok: false, canceled: true };
    try {
      const raw = JSON.parse(fs.readFileSync(picked.filePaths[0], 'utf8'));
      return { ok: true, data: raw };
    } catch (err) {
      return { ok: false, error: 'Не удалось прочитать файл шаблона: ' + err.message };
    }
  });

  ipcMain.handle('app:open-data-folder', async () => {
    await shell.openPath(app.getPath('userData'));
    return { ok: true };
  });

  ipcMain.handle('printer:open-properties', async (event, name) => {
    if (process.platform !== 'win32') {
      return { ok: false, error: 'Свойства принтера открываются в Windows.' };
    }
    const printer = String(name || '').trim();
    if (!printer) return { ok: false, error: 'Принтер не выбран.' };
    try {
      const child = spawn('rundll32.exe', ['printui.dll,PrintUIEntry', '/e', '/n', printer], {
        detached: true,
        stdio: 'ignore'
      });
      child.unref();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('app:open-printer-settings', async () => {
    try {
      if (process.platform === 'win32') await shell.openExternal('ms-settings:printers');
      else if (process.platform === 'darwin') await shell.openExternal('x-apple.systempreferences:com.apple.Print-Scan-Settings.extension');
      else return { ok: false, error: 'Откройте настройки принтера в системе.' };
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('app:info', () => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    platform: process.platform,
    dataDir: app.getPath('userData')
  }));

  registerTemplateFileIpc();
  registerUpdateIpc();
}

function safeFileName(name) {
  return String(name).replace(/[\\/:*?"<>|]+/g, '-').trim().slice(0, 80) || 'sticker';
}

/* ------------------------------------------------------------------ */
/* Открытие шаблонов и разбор .btw                                     */
/* ------------------------------------------------------------------ */

function extractPngBuffers(buffer) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const result = [];
  let searchFrom = 0;
  while (searchFrom < buffer.length - 8 && result.length < 4) {
    const start = buffer.indexOf(signature, searchFrom);
    if (start < 0) break;
    let pos = start + 8;
    let end = -1;
    while (pos + 12 <= buffer.length) {
      const length = buffer.readUInt32BE(pos);
      if (length > buffer.length - pos - 12) break;
      const type = buffer.toString('ascii', pos + 4, pos + 8);
      pos += 12 + length;
      if (type === 'IEND') { end = pos; break; }
    }
    if (end > start && end - start < 30 * 1024 * 1024) result.push(buffer.subarray(start, end));
    searchFrom = start + 8;
  }
  return result;
}

function extractJpegBuffers(buffer) {
  const result = [];
  let searchFrom = 0;
  while (searchFrom < buffer.length - 4 && result.length < 2) {
    const start = buffer.indexOf(Buffer.from([0xff, 0xd8, 0xff]), searchFrom);
    if (start < 0) break;
    const end = buffer.indexOf(Buffer.from([0xff, 0xd9]), start + 3);
    if (end < 0) break;
    if (end - start < 30 * 1024 * 1024) result.push(buffer.subarray(start, end + 2));
    searchFrom = end + 2;
  }
  return result;
}

function extractBtwStrings(buffer) {
  const result = [];
  const seen = {};
  const maxStrings = 200;

  function push(text, strict) {
    if (!text || result.length >= maxStrings) return;
    text = String(text).replace(/\s+/g, ' ').trim();
    if (!text || text.length < 2 || text.length > 120) return;
    if (seen[text]) return;
    const printable = text.replace(/[^\x20-\x7e\u00a0-\u024f\u0400-\u04ff\u2116]/g, '').length;
    if (printable / text.length < 0.85) return;
    const letters = text.replace(/[^A-Za-z\u00a0-\u024f\u0400-\u04ff]/g, '').length;
    if (!letters) return;
    if (/^(IHDR|IDAT|IEND|PLTE|tEXt|zTXt|iTXt|pHYs|sRGB|gAMA|tIME|bKGD|sBIT|hIST|tRNS|sPLT)$/i.test(text)) return;
    if (/^[A-Za-z0-9+/=]{24,}$/.test(text)) return;
    if (strict) {
      if (text.length < 5) return;
      if (letters < 4) return;
      if (letters / text.length < 0.7) return;
    }
    seen[text] = true;
    result.push(text);
  }

  // Строки с маркером, который использует контейнер BarTender.
  for (let i = 0; i < buffer.length - 6; i++) {
    if (buffer[i] !== 0xff || buffer[i + 1] !== 0xfe || buffer[i + 2] !== 0xff) continue;
    let length;
    let start;
    if (buffer[i + 3] === 0xff) {
      length = buffer.readUInt16LE(i + 4);
      start = i + 6;
    } else {
      length = buffer[i + 3];
      start = i + 4;
    }
    if (length < 2 || length > 120) continue;
    const end = start + length * 2;
    if (end > buffer.length) continue;
    push(buffer.toString('utf16le', start, end).replace(/\u0000+$/g, ''));
  }

  // Резервный проход: обычные ASCII-строки и UTF-16LE.
  function scanAscii() {
    let run = '';
    for (let i = 0; i < buffer.length; i++) {
      const code = buffer[i];
      if (code >= 0x20 && code <= 0x7e) {
        run += String.fromCharCode(code);
      } else {
        if (run.length >= 4) push(run, true);
        run = '';
      }
    }
    if (run.length >= 4) push(run, true);
  }

  function scanUtf16(offset) {
    let run = '';
    for (let i = offset; i + 1 < buffer.length; i += 2) {
      const code = buffer.readUInt16LE(i);
      const printable = (code >= 0x20 && code <= 0x7e) ||
        (code >= 0x00a0 && code <= 0x024f) ||
        (code >= 0x0400 && code <= 0x04ff) ||
        code === 0x2116;
      if (printable) {
        run += String.fromCharCode(code);
      } else {
        if (run.length >= 3) push(run, true);
        run = '';
      }
    }
    if (run.length >= 3) push(run, true);
  }

  if (result.length === 0) {
    scanAscii();
    if (result.length === 0) {
      scanUtf16(0);
      scanUtf16(1);
    }
  }

  return result;
}

function readBtwFile(filePath, buffer) {
  const pngs = extractPngBuffers(buffer);
  const jpegs = pngs.length ? [] : extractJpegBuffers(buffer);
  const previews = [];

  for (const raw of pngs.concat(jpegs)) {
    try {
      const image = nativeImage.createFromBuffer(raw);
      const size = image.getSize();
      if (!size.width || !size.height) continue;
      previews.push({
        dataUrl: 'data:image/' + (raw[0] === 0x89 ? 'png' : 'jpeg') + ';base64,' + raw.toString('base64'),
        width: size.width,
        height: size.height,
        bytes: raw.length
      });
    } catch { /* битый фрагмент */ }
  }

  previews.sort((a, b) => b.width * b.height - a.width * a.height);

  return {
    ok: true,
    kind: 'btw',
    filePath,
    fileName: path.basename(filePath),
    preview: previews[0] || null,
    previews: previews.slice(0, 3),
    texts: extractBtwStrings(buffer),
    size: buffer.length
  };
}

function readTemplateFile(filePath) {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      return { ok: false, error: 'Файл не найден: ' + (filePath || '') };
    }
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return { ok: false, error: 'Это не файл.' };
    if (stat.size > 60 * 1024 * 1024) return { ok: false, error: 'Файл больше 60 МБ.' };

    const ext = path.extname(filePath).toLowerCase();
    const buffer = fs.readFileSync(filePath);

    if (ext === '.btw') return readBtwFile(filePath, buffer);

    const text = buffer.toString('utf8').replace(/^\uFEFF/, '');
    let data;
    try {
      data = JSON.parse(text);
    } catch (err) {
      return { ok: false, error: 'Это не файл StickerPrint и не JSON: ' + err.message };
    }
    if (data && data.format === 'stickerprint' && data.template) {
      return { ok: true, kind: 'template', filePath, fileName: path.basename(filePath), data: data.template };
    }
    if (data && (data.template || data.templates || data.elements)) {
      return { ok: true, kind: 'template', filePath, fileName: path.basename(filePath), data };
    }
    return { ok: false, error: 'Файл не похож на шаблон StickerPrint.' };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/* ------------------------------------------------------------------ */
/* Обновления                                                          */
/* ------------------------------------------------------------------ */

let lastManifest = null;
let pendingInstallerPath = '';
let pendingInstallerVersion = '';

function updateSettingsPath() {
  return path.join(app.getPath('userData'), 'update-settings.json');
}

const DEFAULT_UPDATE_SOURCE = 'https://github.com/Andante944/Label-Print-Programm/releases/latest/download/updates.json';

function detectDefaultUpdateSource() {
  const candidates = [
    path.join(path.dirname(process.execPath), 'updates', 'updates.json'),
    path.join(process.env.ProgramData || 'C:\\ProgramData', 'StickerPrint', 'updates', 'updates.json'),
    path.join(app.getPath('userData'), 'updates', 'updates.json')
  ];
  if (!app.isPackaged) candidates.push(path.join(APP_ROOT, 'dist', 'updates', 'updates.json'));
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch { /* ignore */ }
  }
  return DEFAULT_UPDATE_SOURCE;
}

function loadUpdateSettings() {
  const raw = readJson(updateSettingsPath(), null) || {};
  const source = typeof raw.source === 'string' ? raw.source : '';
  return {
    source: source || detectDefaultUpdateSource(),
    autoCheck: raw.autoCheck !== false,
    lastCheckAt: raw.lastCheckAt || null
  };
}

function saveUpdateSettings(settings) {
  writeJsonAtomic(updateSettingsPath(), {
    source: settings.source || '',
    autoCheck: settings.autoCheck !== false,
    lastCheckAt: settings.lastCheckAt || null
  });
}

function compareVersions(a, b) {
  const pa = String(a).split(/[.+-]/).map((x) => parseInt(x, 10) || 0);
  const pb = String(b).split(/[.+-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

function sendUpdateProgress(payload) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('update:progress', payload);
}

function httpGetText(url, redirects) {
  return new Promise((resolve, reject) => {
    const lib = /^https:/i.test(url) ? https : http;
    const request = lib.get(url, {
      headers: { 'User-Agent': 'StickerPrint/' + app.getVersion() }
    }, (response) => {
      if ([301, 302, 303, 307, 308].indexOf(response.statusCode) >= 0 && response.headers.location && (redirects || 0) < 4) {
        response.resume();
        const next = new URL(response.headers.location, url).toString();
        resolve(httpGetText(next, (redirects || 0) + 1));
        return;
      }
      if (response.statusCode !== 200) {
        response.resume();
        reject(new Error('Источник ответил HTTP ' + response.statusCode));
        return;
      }
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        body += chunk;
        if (body.length > 2 * 1024 * 1024) {
          request.destroy(new Error('Файл обновлений слишком большой'));
        }
      });
      response.on('end', () => resolve(body));
      response.on('error', reject);
    });
    request.setTimeout(20000, () => request.destroy(new Error('Таймаут сети')));
    request.on('error', reject);
  });
}

function streamToFile(readable, destination, total) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    let size = 0;
    let lastSent = 0;
    const output = fs.createWriteStream(destination);

    readable.on('data', (chunk) => {
      size += chunk.length;
      hash.update(chunk);
      const now = Date.now();
      if (now - lastSent > 150) {
        lastSent = now;
        sendUpdateProgress({
          phase: 'download',
          percent: total ? Math.min(99, Math.round(size / total * 100)) : 0,
          downloaded: size,
          total: total || 0
        });
      }
    });
    readable.on('error', (err) => {
      output.destroy();
      reject(err);
    });
    output.on('error', reject);
    output.on('finish', () => {
      sendUpdateProgress({ phase: 'download', percent: 100, downloaded: size, total: total || size });
      resolve({ sha256: hash.digest('hex'), size: size });
    });
    readable.pipe(output);
  });
}

function downloadHttpFile(url, destination, redirects) {
  return new Promise((resolve, reject) => {
    const lib = /^https:/i.test(url) ? https : http;
    const request = lib.get(url, {
      headers: { 'User-Agent': 'StickerPrint/' + app.getVersion() }
    }, (response) => {
      if ([301, 302, 303, 307, 308].indexOf(response.statusCode) >= 0 && response.headers.location && (redirects || 0) < 4) {
        response.resume();
        const next = new URL(response.headers.location, url).toString();
        resolve(downloadHttpFile(next, destination, (redirects || 0) + 1));
        return;
      }
      if (response.statusCode !== 200) {
        response.resume();
        reject(new Error('Сервер ответил HTTP ' + response.statusCode));
        return;
      }
      const total = Number(response.headers['content-length'] || 0);
      streamToFile(response, destination, total).then(resolve, reject);
    });
    request.setTimeout(30000, () => request.destroy(new Error('Таймаут сети')));
    request.on('error', reject);
  });
}

function copyLocalFileWithProgress(source, destination) {
  return new Promise((resolve, reject) => {
    let total = 0;
    try {
      total = fs.statSync(source).size;
    } catch (err) {
      reject(err);
      return;
    }
    const readable = fs.createReadStream(source);
    streamToFile(readable, destination, total).then(resolve, reject);
  });
}

async function loadUpdateManifest(sourceValue) {
  const source = String(sourceValue || '').trim();
  if (!source) throw new Error('Не указан источник обновлений (папка или URL к updates.json).');

  let manifest;
  let base;
  let isUrl = /^https?:\/\//i.test(source);

  if (isUrl) {
    const manifestUrl = /\.json(\?|#|$)/i.test(source)
      ? source
      : source.replace(/\/+$/, '') + '/updates.json';
    const text = await httpGetText(manifestUrl, 0);
    try {
      manifest = JSON.parse(text);
    } catch (err) {
      throw new Error('Источник вернул не JSON: ' + err.message);
    }
    base = manifestUrl.replace(/[^/]*$/, '');
  } else {
    let manifestPath = source;
    if (/^file:\/\//i.test(manifestPath)) {
      manifestPath = decodeURIComponent(manifestPath.replace(/^file:\/\//i, ''));
    }
    if (fs.existsSync(manifestPath) && fs.statSync(manifestPath).isDirectory()) {
      manifestPath = path.join(manifestPath, 'updates.json');
    }
    if (!fs.existsSync(manifestPath)) {
      throw new Error('Файл updates.json не найден: ' + manifestPath);
    }
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8').replace(/^\uFEFF/, ''));
    } catch (err) {
      throw new Error('Не удалось прочитать updates.json: ' + err.message);
    }
    base = path.dirname(manifestPath);
  }

  const version = String(manifest.version || '').trim();
  if (!/^\d+\.\d+\.\d+/.test(version)) throw new Error('В updates.json неверная версия.');
  const sha256 = String(manifest.sha256 || '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(sha256)) throw new Error('В updates.json нет корректного sha256.');

  const fileRef = manifest.file || manifest.url || '';
  if (!fileRef) throw new Error('В updates.json нет поля file.');

  let fileUrl = '';
  let filePath = '';
  if (/^https?:\/\//i.test(fileRef)) {
    fileUrl = fileRef;
  } else if (isUrl) {
    fileUrl = new URL(fileRef, base).toString();
  } else {
    filePath = path.resolve(base, fileRef);
  }

  return {
    version: version,
    notes: String(manifest.notes || ''),
    mandatory: !!manifest.mandatory,
    sha256: sha256,
    size: Number(manifest.size) || 0,
    fileUrl: fileUrl,
    filePath: filePath,
    source: source
  };
}

async function checkForUpdates(source) {
  const manifest = await loadUpdateManifest(source);
  lastManifest = manifest;
  const current = app.getVersion();
  const hasUpdate = compareVersions(manifest.version, current) > 0;
  return {
    ok: true,
    current: current,
    latest: manifest.version,
    hasUpdate: hasUpdate,
    mandatory: manifest.mandatory,
    notes: manifest.notes,
    size: manifest.size || null,
    sha256: manifest.sha256,
    source: manifest.source,
    checkedAt: new Date().toISOString()
  };
}

async function downloadUpdateFile() {
  let manifest = lastManifest;
  if (!manifest) {
    const settings = loadUpdateSettings();
    if (!settings.source) throw new Error('Сначала укажите источник обновлений.');
    manifest = await loadUpdateManifest(settings.source);
    lastManifest = manifest;
  }

  const destination = path.join(app.getPath('temp'), 'StickerPrint-Update-' + manifest.version + '.exe');
  let result;
  if (manifest.fileUrl) {
    result = await downloadHttpFile(manifest.fileUrl, destination, 0);
  } else {
    result = await copyLocalFileWithProgress(manifest.filePath, destination);
  }

  if (!result.size || result.size < 1024 * 1024) {
    try { fs.unlinkSync(destination); } catch { /* ignore */ }
    throw new Error('Скачанный файл слишком маленький.');
  }

  const fd = fs.openSync(destination, 'r');
  const signature = Buffer.alloc(2);
  fs.readSync(fd, signature, 0, 2, 0);
  fs.closeSync(fd);
  if (signature.toString('ascii') !== 'MZ') {
    try { fs.unlinkSync(destination); } catch { /* ignore */ }
    throw new Error('Скачанный файл не является .exe.');
  }

  if (result.sha256.toLowerCase() !== manifest.sha256.toLowerCase()) {
    try { fs.unlinkSync(destination); } catch { /* ignore */ }
    throw new Error('Контрольная сумма не совпала — обновление отменено.');
  }

  pendingInstallerPath = destination;
  pendingInstallerVersion = manifest.version;
  return { ok: true, version: manifest.version, path: destination, size: result.size };
}

function psQuote(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function installPendingUpdate() {
  if (!pendingInstallerPath || !fs.existsSync(pendingInstallerPath)) {
    throw new Error('Установщик не скачан.');
  }
  if (process.env.PORTABLE_EXECUTABLE_FILE) {
    throw new Error('Портативная версия не может обновить себя. Скачайте новый установщик и установите вручную.');
  }

  const scriptPath = path.join(app.getPath('temp'), 'StickerPrint-update-' + Date.now() + '.ps1');
  const appExe = process.execPath;
  const lines = [
    '$ErrorActionPreference = "Continue"',
    'Start-Sleep -Seconds 3',
    '$p = Start-Process -FilePath ' + psQuote(pendingInstallerPath) + ' -ArgumentList "/S" -Wait -PassThru',
    'Start-Sleep -Seconds 2',
    'Remove-Item -LiteralPath ' + psQuote(pendingInstallerPath) + ' -Force -ErrorAction SilentlyContinue',
    'Start-Process -FilePath ' + psQuote(appExe),
    'Start-Sleep -Seconds 2',
    'Remove-Item -LiteralPath ' + psQuote(scriptPath) + ' -Force -ErrorAction SilentlyContinue'
  ];
  fs.writeFileSync(scriptPath, '\uFEFF' + lines.join('\r\n'), 'utf8');

  const child = spawn('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy', 'Bypass',
    '-File', scriptPath
  ], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true
  });
  child.unref();

  setTimeout(() => app.exit(0), 700);
  return { ok: true, version: pendingInstallerVersion || '' };
}

async function autoCheckUpdates() {
  if (IS_SMOKE) return;
  const settings = loadUpdateSettings();
  if (!settings.autoCheck || !settings.source) return;
  try {
    const result = await checkForUpdates(settings.source);
    saveUpdateSettings({ source: settings.source, autoCheck: settings.autoCheck, lastCheckAt: result.checkedAt });
    if (result.hasUpdate && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('update:available', result);
    }
  } catch (err) {
    console.error('update check failed:', err.message);
  }
}

function registerUpdateIpc() {
  ipcMain.handle('update:get-settings', () => {
    const settings = loadUpdateSettings();
    return { ok: true, settings: settings, currentVersion: app.getVersion() };
  });

  ipcMain.handle('update:set-settings', (event, payload) => {
    const current = loadUpdateSettings();
    const source = payload && typeof payload.source === 'string' ? payload.source.trim() : current.source;
    const autoCheck = payload && typeof payload.autoCheck === 'boolean' ? payload.autoCheck : current.autoCheck;
    saveUpdateSettings({ source: source, autoCheck: autoCheck, lastCheckAt: current.lastCheckAt });
    return { ok: true };
  });

  ipcMain.handle('update:check', async (event, source) => {
    try {
      const current = loadUpdateSettings();
      const useSource = typeof source === 'string' && source.trim() ? source.trim() : current.source;
      if (!useSource) return { ok: false, error: 'Укажите папку или URL с updates.json.' };
      saveUpdateSettings({ source: useSource, autoCheck: current.autoCheck, lastCheckAt: current.lastCheckAt });
      const result = await checkForUpdates(useSource);
      saveUpdateSettings({ source: useSource, autoCheck: current.autoCheck, lastCheckAt: result.checkedAt });
      return result;
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('update:download', async () => {
    try {
      return await downloadUpdateFile();
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('update:install', async () => {
    try {
      return installPendingUpdate();
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('update:pick-installer', async () => {
    const picked = await dialog.showOpenDialog(mainWindow, {
      title: 'Выбрать установщик обновления',
      properties: ['openFile'],
      filters: [{ name: 'Установщик StickerPrint', extensions: ['exe'] }]
    });
    if (picked.canceled || !picked.filePaths.length) return { ok: false, canceled: true };
    return { ok: true, path: picked.filePaths[0], fileName: path.basename(picked.filePaths[0]) };
  });

  ipcMain.handle('update:install-file', async (event, filePath) => {
    try {
      const target = String(filePath || '');
      if (!target || !fs.existsSync(target) || !/\.exe$/i.test(target)) {
        return { ok: false, error: 'Выберите файл установщика .exe.' };
      }
      if (fs.statSync(target).size < 1024 * 1024) {
        return { ok: false, error: 'Файл установщика слишком маленький.' };
      }
      pendingInstallerPath = target;
      pendingInstallerVersion = '';
      return installPendingUpdate();
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });
}

function registerTemplateFileIpc() {  ipcMain.handle('template:open-dialog', async () => {
    const picked = await dialog.showOpenDialog(mainWindow, {
      title: 'Открыть шаблон',
      properties: ['openFile'],
      filters: [
        { name: 'Шаблоны StickerPrint', extensions: ['sticker', 'json'] },
        { name: 'BarTender', extensions: ['btw'] },
        { name: 'Все файлы', extensions: ['*'] }
      ]
    });
    if (picked.canceled || !picked.filePaths.length) return { ok: false, canceled: true };
    return readTemplateFile(picked.filePaths[0]);
  });

  ipcMain.handle('template:open-path', (event, filePath) => readTemplateFile(filePath));

  ipcMain.handle('template:save-as', async (event, payload) => {
    const data = payload && payload.payload ? payload.payload : payload;
    const name = payload && payload.name ? payload.name : (data && data.template && data.template.name) || 'label';
    const picked = await dialog.showSaveDialog(mainWindow, {
      title: 'Сохранить шаблон',
      defaultPath: path.join(app.getPath('documents'), safeFileName(name) + '.sticker'),
      filters: [{ name: 'Шаблон StickerPrint', extensions: ['sticker'] }]
    });
    if (picked.canceled || !picked.filePath) return { ok: false, canceled: true };
    fs.writeFileSync(picked.filePath, JSON.stringify(data, null, 2), 'utf8');
    return { ok: true, path: picked.filePath };
  });

  ipcMain.handle('text:save', async (event, payload) => {
    const text = payload && typeof payload.text === 'string' ? payload.text : '';
    const name = payload && payload.name ? payload.name : 'label-text.txt';
    const picked = await dialog.showSaveDialog(mainWindow, {
      title: 'Сохранить текст',
      defaultPath: path.join(app.getPath('documents'), safeFileName(name)),
      filters: [{ name: 'Текст', extensions: ['txt'] }]
    });
    if (picked.canceled || !picked.filePath) return { ok: false, canceled: true };
    fs.writeFileSync(picked.filePath, text, 'utf8');
    return { ok: true, path: picked.filePath };
  });

  ipcMain.handle('shell:show-item', (event, filePath) => {
    if (filePath && fs.existsSync(filePath)) {
      shell.showItemInFolder(filePath);
      return { ok: true };
    }
    return { ok: false, error: 'Файл не найден.' };
  });

  ipcMain.handle('app:take-open-file', () => {
    const value = pendingOpenPath;
    pendingOpenPath = null;
    return value;
  });

  ipcMain.handle('file:read-binary', async (event, filePath) => {
    try {
      const buffer = await fs.promises.readFile(filePath);
      return {
        ok: true,
        name: path.basename(filePath),
        ext: path.extname(filePath).slice(1).toLowerCase(),
        data: buffer.toString('base64')
      };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.on('files:dropped', (event, paths) => {
    if (!Array.isArray(paths) || !mainWindow || mainWindow.isDestroyed()) return;
    const list = paths.filter(function (value) { return typeof value === 'string'; });
    const templateFile = list.find(function (value) { return /\.(sticker|json|btw)$/i.test(value); });
    if (templateFile) {
      mainWindow.webContents.send('app:open-file', templateFile);
      return;
    }
    const mediaFile = list.find(function (value) { return /\.(jpe?g|png|webp|gif|bmp|svg|pdf)$/i.test(value); });
    if (mediaFile) {
      mainWindow.webContents.send('app:add-file', mediaFile);
      return;
    }
    mainWindow.webContents.send('app:open-error', 'Поддерживаются .sticker, .json, .btw, изображения (JPG, PNG, WebP, SVG) и PDF');
  });
}

/* ------------------------------------------------------------------ */
/* Smoke test (npm run smoke style)                                    */
/* ------------------------------------------------------------------ */

async function smokePrint(payload, outDir, baseName) {
  if (!payload) return { ok: false, error: 'no payload' };
  const printWin = await renderPrintJob(payload);
  try {
    const domInfo = await printWin.webContents.executeJavaScript(
      '(() => { const p = document.querySelectorAll(".print-page"); const f = p[0]; const q = (s) => document.querySelectorAll(s).length; const r = f ? f.getBoundingClientRect() : null; return { pages: p.length, width: f ? f.style.width : "", height: f ? f.style.height : "", texts: q(".sp-el-text"), barcodes: q(".sp-el-barcode svg"), qrs: q(".sp-el-qr svg"), images: q(".sp-el-image img"), rects: q(".sp-el-rect"), ellipses: q(".sp-el-ellipse"), lines: q(".sp-el-line"), tables: q(".sp-el-table"), tableCells: q(".sp-el-table > div"), richBold: q(".sp-el-text b, .sp-el-text strong"), richColor: q(".sp-el-text span[style*=color]"), renderedWidth: r ? Math.round(r.width) : 0, renderedHeight: r ? Math.round(r.height) : 0 }; })()'
    );
    const size = pageSizeInchesOf(payload);
    const pdf = await printWin.webContents.printToPDF({
      printBackground: true,
      pageSize: size,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      preferCSSPageSize: true
    });
    fs.writeFileSync(path.join(outDir, baseName + '.pdf'), pdf);
    const pdfPages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    return {
      ok: domInfo.pages === (payload.expectedPages || payload.values.length),
      domPages: domInfo.pages,
      expectedPages: payload.expectedPages || payload.values.length,
      pageSize: domInfo.width + ' × ' + domInfo.height,
      renderedSize: domInfo.renderedWidth + ' × ' + domInfo.renderedHeight + ' px',
      counts: {
        texts: domInfo.texts,
        barcodes: domInfo.barcodes,
        qrs: domInfo.qrs,
        images: domInfo.images,
        rects: domInfo.rects,
        ellipses: domInfo.ellipses,
        lines: domInfo.lines,
        tables: domInfo.tables,
        tableCells: domInfo.tableCells,
        richBold: domInfo.richBold,
        richColor: domInfo.richColor
      },
      pdfBytes: pdf.length,
      pdfPages: pdfPages
    };
  } finally {
    if (!printWin.isDestroyed()) printWin.destroy();
  }
}

async function smokeDrag(win, from, to) {
  win.webContents.sendInputEvent({ type: 'mouseMove', x: Math.round(from.x), y: Math.round(from.y) });
  await delay(40);
  win.webContents.sendInputEvent({ type: 'mouseDown', x: Math.round(from.x), y: Math.round(from.y), button: 'left', clickCount: 1 });
  await delay(40);
  const steps = 6;
  for (let i = 1; i <= steps; i++) {
    win.webContents.sendInputEvent({
      type: 'mouseMove',
      x: Math.round(from.x + (to.x - from.x) * i / steps),
      y: Math.round(from.y + (to.y - from.y) * i / steps)
    });
    await delay(25);
  }
  win.webContents.sendInputEvent({ type: 'mouseUp', x: Math.round(to.x), y: Math.round(to.y), button: 'left', clickCount: 1 });
  await delay(180);
}

async function runMouseSmoke(win) {
  const start = await win.webContents.executeJavaScript(`(() => {
    const t = SP.store.active();
    const el = t.elements.find((e) => e.type === 'text');
    if (!el) return null;
    SP.store.selectElement(el.id);
    SP.designer.render();
    const node = document.querySelector('[data-el-id="' + el.id + '"]');
    if (!node) return null;
    const r = node.getBoundingClientRect();
    return { id: el.id, x: r.x + r.width / 2, y: r.y + r.height / 2, ex: el.x, ey: el.y, ew: el.w, eh: el.h, scale: SP.designer.getScale() };
  })()`);
  if (!start) return { ok: false, error: 'no text element' };

  await smokeDrag(win, { x: start.x, y: start.y }, { x: start.x + 30, y: start.y + 12 });
  const afterMove = await win.webContents.executeJavaScript(
    '(() => { const el = SP.store.selectedElement(); return el ? { x: el.x, y: el.y, w: el.w, h: el.h } : null; })()'
  );

  const expectedMm = 30 / (96 / 25.4 * start.scale);
  const moved = !!afterMove && Math.abs(afterMove.x - (start.ex + expectedMm)) < 0.8 && afterMove.y > start.ey;

  await win.webContents.executeJavaScript('SP.store.undo(); SP.designer.render();');
  await delay(120);
  const afterUndo = await win.webContents.executeJavaScript(
    '(() => { const el = SP.store.selectedElement(); return el ? { x: el.x, y: el.y, w: el.w, h: el.h } : null; })()'
  );
  const undoOk = !!afterUndo && Math.abs(afterUndo.x - start.ex) < 0.01 && Math.abs(afterUndo.y - start.ey) < 0.01;

  const handle = await win.webContents.executeJavaScript(`(() => {
    const box = document.querySelector('.sel-handle[data-handle="se"]');
    const el = SP.store.selectedElement();
    if (!box || !el) return null;
    const r = box.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: el.w, h: el.h };
  })()`);

  let resized = false;
  let resizeUndoOk = false;
  if (handle) {
    await smokeDrag(win, { x: handle.x, y: handle.y }, { x: handle.x + 40, y: handle.y + 24 });
    const afterResize = await win.webContents.executeJavaScript(
      '(() => { const el = SP.store.selectedElement(); return el ? { w: el.w, h: el.h } : null; })()'
    );
    resized = !!afterResize && afterResize.w > handle.w + 1 && afterResize.h > handle.h + 0.5;
    await win.webContents.executeJavaScript('SP.store.undo(); SP.designer.render();');
    await delay(120);
    const resizeUndo = await win.webContents.executeJavaScript(
      '(() => { const el = SP.store.selectedElement(); return el ? { w: el.w, h: el.h } : null; })()'
    );
    resizeUndoOk = !!resizeUndo && Math.abs(resizeUndo.w - handle.w) < 0.01 && Math.abs(resizeUndo.h - handle.h) < 0.01;
  }

  const clickCenter = await win.webContents.executeJavaScript(`(() => {
    const el = SP.store.selectedElement();
    if (!el) return null;
    const node = document.querySelector('[data-el-id="' + el.id + '"]');
    if (!node) return null;
    const r = node.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);

  let canvasFocusOk = false;
  let arrowOk = false;
  if (clickCenter) {
    await smokeDrag(win, clickCenter, clickCenter);
    const focusInfo = await win.webContents.executeJavaScript(`(() => {
      const el = SP.store.selectedElement();
      return { active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : '', x: el ? el.x : null };
    })()`);
    canvasFocusOk = focusInfo.active === 'canvas-stage';
    const arrowResult = await win.webContents.executeJavaScript(`(() => {
      const el = SP.store.selectedElement();
      if (!el) return null;
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', bubbles: true, cancelable: true }));
      return { x: el.x };
    })()`);
    arrowOk = !!arrowResult && focusInfo.x != null && arrowResult.x > focusInfo.x + 0.2;
    await win.webContents.executeJavaScript('SP.store.undo(); SP.designer.render();');
    await delay(100);
  }

  const elementsBeforeKey = await win.webContents.executeJavaScript('SP.store.active().elements.length');
  await win.webContents.executeJavaScript('SP.store.addElement("text"); SP.store.setTab("design"); SP.designer.focusCanvas();');
  await delay(80);
  win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Z', modifiers: ['control'] });
  win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Z', modifiers: ['control'] });
  await delay(220);
  const elementsAfterKey = await win.webContents.executeJavaScript('SP.store.active().elements.length');
  const ctrlZOk = elementsAfterKey === elementsBeforeKey;

  const tabBeforeKey = await win.webContents.executeJavaScript('SP.store.state.tab');
  win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'P', modifiers: ['control'] });
  win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'P', modifiers: ['control'] });
  await delay(250);
  const tabAfterKey = await win.webContents.executeJavaScript('SP.store.state.tab');
  const ctrlPOk = tabAfterKey === 'print';
  await win.webContents.executeJavaScript('SP.store.setTab(' + JSON.stringify(tabBeforeKey) + ');');

  return {
    ok: moved && undoOk && resized && resizeUndoOk && canvasFocusOk && arrowOk && ctrlZOk && ctrlPOk,
    moved,
    moveUndo: undoOk,
    resized,
    resizeUndo: resizeUndoOk,
    canvasFocus: canvasFocusOk,
    arrowNudge: arrowOk,
    ctrlZ: ctrlZOk,
    ctrlP: ctrlPOk,
    afterMove,
    start: { x: start.ex, y: start.ey, w: start.ew, h: start.eh }
  };
}

async function runBarcodeDragSmoke(win, outDir) {
  const start = await win.webContents.executeJavaScript(`(() => {
    const t = SP.store.active();
    const el = t.elements.find((e) => e.type === 'barcode');
    if (!el) return null;
    SP.store.selectElement(el.id);
    SP.designer.render();
    const node = document.querySelector('#canvas-label [data-el-id="' + el.id + '"]');
    if (!node) return null;
    const svg = node.querySelector('svg');
    const nr = node.getBoundingClientRect();
    const sr = svg ? svg.getBoundingClientRect() : null;
    return {
      id: el.id, x: el.x, y: el.y,
      center: { x: nr.x + nr.width / 2, y: nr.y + nr.height / 2 },
      node: { x: nr.x, y: nr.y, w: nr.width, h: nr.height },
      svg: sr ? { x: sr.x, y: sr.y, w: sr.width, h: sr.height } : null
    };
  })()`);
  if (!start) return { ok: false, error: 'no barcode element' };

  const readRects = `(() => {
    const el = SP.store.selectedElement();
    if (!el) return null;
    const node = document.querySelector('#canvas-label [data-el-id="' + el.id + '"]');
    if (!node) return null;
    const svg = node.querySelector('svg');
    const nr = node.getBoundingClientRect();
    const sr = svg ? svg.getBoundingClientRect() : null;
    const box = document.querySelector('.sel-box');
    const br = box ? box.getBoundingClientRect() : null;
    return {
      ex: el.x, ey: el.y,
      node: { x: nr.x, y: nr.y, w: nr.width, h: nr.height },
      svg: sr ? { x: sr.x, y: sr.y, w: sr.width, h: sr.height } : null,
      box: br ? { x: br.x, y: br.y, w: br.width, h: br.height } : null
    };
  })()`;

  const from = start.center;
  const to = { x: from.x + 60, y: from.y + 30 };
  win.webContents.sendInputEvent({ type: 'mouseMove', x: Math.round(from.x), y: Math.round(from.y) });
  await delay(120);
  win.webContents.sendInputEvent({ type: 'mouseDown', x: Math.round(from.x), y: Math.round(from.y), button: 'left', clickCount: 1 });
  await delay(200);
  for (let i = 1; i <= 3; i++) {
    win.webContents.sendInputEvent({
      type: 'mouseMove',
      x: Math.round(from.x + i * 10),
      y: Math.round(from.y + i * 5)
    });
    await delay(70);
  }
  await delay(150);
  const mid = await win.webContents.executeJavaScript(readRects);
  const midShot = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, 'barcode-mid.png'), midShot.toPNG());
  win.webContents.sendInputEvent({ type: 'mouseMove', x: Math.round(to.x), y: Math.round(to.y) });
  await delay(100);
  win.webContents.sendInputEvent({ type: 'mouseUp', x: Math.round(to.x), y: Math.round(to.y), button: 'left', clickCount: 1 });
  await delay(220);
  const end = await win.webContents.executeJavaScript(readRects);
  const endShot = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, 'barcode-after.png'), endShot.toPNG());

  await win.webContents.executeJavaScript('SP.store.undo(); SP.designer.render();');
  await delay(100);

  const endDx = end ? end.ex - start.x : 0;
  const endDy = end ? end.ey - start.y : 0;
  const endNodeDx = end ? end.node.x - start.node.x : 0;
  const endSvgDx = end && end.svg ? end.svg.x - start.svg.x : 0;
  const endBoxDx = end && end.box ? end.box.x - end.node.x : 0;
  return {
    ok: !!end && Math.abs(endDx) > 1 && Math.abs(endDy) > 0.5 &&
      Math.abs(endSvgDx - endNodeDx) < 1.5 &&
      Math.abs(endBoxDx) < 1.5,
    start,
    mid,
    end,
    delta: { node: endNodeDx, svg: endSvgDx, box: endBoxDx, modelX: endDx, modelY: endDy }
  };
}

async function runFileFormatSmoke(win, outDir) {
  const png = fs.readFileSync(path.join(outDir, 'app.png'));
  const markerText = 'ТЕСТ BTW 123';
  const chars = Buffer.from(markerText, 'utf16le');
  const marker = Buffer.concat([Buffer.from([0xff, 0xfe, 0xff, chars.length / 2]), chars]);
  const header = Buffer.concat([
    Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
    Buffer.alloc(48, 0x11)
  ]);
  const btwPath = path.join(outDir, 'sample.btw');
  fs.writeFileSync(btwPath, Buffer.concat([header, marker, png, Buffer.alloc(32, 0x22)]));
  const btw = readTemplateFile(btwPath);

  const template = await win.webContents.executeJavaScript(
    'SP.store.exportTemplate(SP.store.active().id)'
  );
  const stickerPath = path.join(outDir, 'sample.sticker');
  fs.writeFileSync(stickerPath, JSON.stringify({
    format: 'stickerprint',
    formatVersion: 1,
    app: 'StickerPrint',
    savedAt: new Date().toISOString(),
    template: template
  }, null, 2), 'utf8');
  const sticker = readTemplateFile(stickerPath);

  return {
    ok: btw.ok && btw.kind === 'btw' && !!btw.preview &&
      btw.texts.indexOf(markerText) >= 0 &&
      sticker.ok && sticker.kind === 'template' && sticker.data.name === template.name,
    btw: {
      ok: btw.ok,
      kind: btw.kind,
      preview: btw.preview ? { width: btw.preview.width, height: btw.preview.height, bytes: btw.preview.bytes } : null,
      texts: btw.texts ? btw.texts.slice(0, 5) : []
    },
    sticker: {
      ok: sticker.ok,
      kind: sticker.kind,
      name: sticker.data ? sticker.data.name : null
    }
  };
}

async function runUpdateSmoke(outDir) {
  const dir = path.join(outDir, 'update-src');
  fs.mkdirSync(dir, { recursive: true });
  const fileName = 'StickerPrint-Setup-99.0.0.exe';
  const dummy = Buffer.alloc(1200 * 1024, 0);
  dummy[0] = 0x4d;
  dummy[1] = 0x5a;
  const exePath = path.join(dir, fileName);
  fs.writeFileSync(exePath, dummy);
  const sha256 = crypto.createHash('sha256').update(dummy).digest('hex');
  fs.writeFileSync(path.join(dir, 'updates.json'), JSON.stringify({
    version: '99.0.0',
    file: fileName,
    sha256: sha256,
    size: dummy.length,
    notes: 'Автотест обновления'
  }, null, 2), 'utf8');

  const checked = await checkForUpdates(dir);
  const download = await downloadUpdateFile();
  let hashOk = false;
  if (download.ok && fs.existsSync(download.path)) {
    hashOk = crypto.createHash('sha256').update(fs.readFileSync(download.path)).digest('hex') === sha256;
    fs.unlinkSync(download.path);
  }
  pendingInstallerPath = '';
  pendingInstallerVersion = '';

  return {
    ok: checked.ok && checked.hasUpdate && checked.latest === '99.0.0' && download.ok && hashOk,
    checked: {
      current: checked.current,
      latest: checked.latest,
      hasUpdate: checked.hasUpdate,
      notes: checked.notes
    },
    download: { ok: download.ok, size: download.size || 0, hashOk: hashOk }
  };
}

async function runRichTextSmoke(win, outDir) {
  const setup = await win.webContents.executeJavaScript(`(() => {
    try {
      SP.store.setTab('design');
      const t = SP.store.active();
      const el = t.elements.find((e) => e.type === 'text');
      if (!el) return { ok: false, error: 'no text element' };
      SP.store.selectElement(el.id);
      SP.inspector.render();
      SP.designer.render();
      const editor = document.querySelector('[data-rich-editor]');
      if (!editor) return { ok: false, error: 'no rich editor' };
      editor.innerHTML = 'Обычный жирный текст';
      editor.focus();
      const node = editor.firstChild;
      const range = document.createRange();
      range.setStart(node, 8);
      range.setEnd(node, 14);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
      document.querySelector('[data-rich-cmd="bold"]').click();
      return { ok: true, id: el.id, html: SP.store.selectedElement().html };
    } catch (err) {
      return { ok: false, error: err && (err.stack || err.message) };
    }
  })()`);

  await delay(200);

  const afterColor = await win.webContents.executeJavaScript(`(() => {
    try {
      const editor = document.querySelector('[data-rich-editor]');
      if (!editor) return { ok: false, error: 'no editor' };
      editor.focus();
      const range = document.createRange();
      range.selectNodeContents(editor);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
      const color = document.querySelector('[data-rich-color]');
      color.value = '#c0392b';
      color.dispatchEvent(new Event('input', { bubbles: true }));
      const element = SP.store.selectedElement();
      return { ok: true, html: element.html, editorHtml: editor.innerHTML };
    } catch (err) {
      return { ok: false, error: err && (err.stack || err.message) };
    }
  })()`);

  await delay(200);
  const shot = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, 'app-rich.png'), shot.toPNG());

  await win.webContents.executeJavaScript(`(() => {
    for (let i = 0; i < 4; i++) {
      const el = SP.store.selectedElement();
      if (!el || !el.html) break;
      SP.store.undo();
    }
    SP.inspector.render();
    SP.designer.render();
    return true;
  })()`);

  const html = (afterColor && afterColor.html) || (setup && setup.html) || '';
  const bold = /<b/i.test(html) || /font-weight/i.test(html);
  const color = /color\s*:/i.test(html);
  return {
    ok: !!(setup && setup.ok && afterColor && afterColor.ok && bold && color),
    bold: bold,
    color: color,
    html: html.slice(0, 300)
  };
}

async function runPageSetupSmoke(win) {
  const opened = await win.webContents.executeJavaScript(`(() => {
    try {
      const t = SP.store.templates().find((x) => x.printMode === 'sheet');
      if (t) SP.store.setActive(t.id);
      SP.pageSetup.open();
      return true;
    } catch (err) { return false; }
  })()`);
  if (!opened) return { ok: false, error: 'open failed' };
  await delay(350);

  const applied = await win.webContents.executeJavaScript(`(() => {
    try {
      const set = (path, value) => {
        const input = document.querySelector('[data-ps="' + path + '"]');
        if (!input) return false;
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      };
      const fieldsOk = set('sheet.cols', '2') && set('sheet.rows', '3') &&
        set('sheet.marginLeft', '10') && set('sheet.marginRight', '10') &&
        set('sheet.marginTop', '10') && set('sheet.marginBottom', '10');
      if (!fieldsOk) return { ok: false, error: 'fields missing' };
      const apply = Array.prototype.find.call(
        document.querySelectorAll('.modal-foot .btn'),
        (btn) => btn.textContent.indexOf('Применить') >= 0
      );
      if (!apply) return { ok: false, error: 'apply button missing' };
      apply.click();
      return { ok: true };
    } catch (err) { return { ok: false, error: err && (err.stack || err.message) }; }
  })()`);
  await delay(250);

  const state = await win.webContents.executeJavaScript(`(() => {
    const t = SP.store.active();
    if (!t) return null;
    const grid = SP.layout.grid(t, t.sheet);
    return {
      cols: t.sheet.cols, rows: t.sheet.rows,
      marginLeft: t.sheet.marginLeft, marginRight: t.sheet.marginRight,
      marginTop: t.sheet.marginTop, marginBottom: t.sheet.marginBottom,
      perPage: grid.perPage,
      positions: grid.positions.length
    };
  })()`);

  await win.webContents.executeJavaScript('SP.store.undo(); SP.inspector.render(); SP.designer.render();');
  await delay(120);

  return {
    ok: !!(applied.ok && state && state.cols === 2 && state.rows === 3 &&
      state.marginLeft === 10 && state.marginRight === 10 &&
      state.marginTop === 10 && state.marginBottom === 10 &&
      state.perPage === 6 && state.positions === 6),
    applied,
    state
  };
}

async function runRotationSmoke(win, outDir) {
  await win.webContents.executeJavaScript('SP.store.setTab("design"); SP.store.setView({ rotation: 0 }); SP.designer.render();');
  await delay(250);

  const start = await win.webContents.executeJavaScript(`(() => {
    try {
      const t = SP.store.active();
      const el = t.elements.find((e) => e.type === 'text');
      if (!el) return { ok: false, error: 'no text element' };
      SP.store.selectElement(el.id);
      SP.store.setView({ rotation: 90 });
      SP.designer.render();
      const stage = document.getElementById('canvas-stage');
      const rotor = document.getElementById('canvas-rotor');
      const node = document.querySelector('#canvas-label [data-el-id="' + el.id + '"]');
      const rect = node.getBoundingClientRect();
      const scale = SP.designer.getScale();
      return {
        ok: true,
        id: el.id,
        x: el.x,
        y: el.y,
        center: { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 },
        stageW: stage.offsetWidth,
        stageH: stage.offsetHeight,
        rotorW: rotor.offsetWidth,
        rotorH: rotor.offsetHeight,
        transform: getComputedStyle(stage).transform,
        expectedRotatedW: t.heightMm * (96 / 25.4) * scale,
        expectedRotatedH: t.widthMm * (96 / 25.4) * scale,
        info: document.getElementById('canvas-info').textContent
      };
    } catch (err) { return { ok: false, error: err && (err.stack || err.message) }; }
  })()`);
  if (!start.ok) return start;

  await delay(200);
  const shot = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, 'app-rotated.png'), shot.toPNG());

  await smokeDrag(win, start.center, { x: start.center.x + 40, y: start.center.y });
  await delay(150);

  const moved = await win.webContents.executeJavaScript(`(() => {
    const el = SP.store.selectedElement();
    return el ? { x: el.x, y: el.y } : null;
  })()`);

  await win.webContents.executeJavaScript('SP.store.undo(); SP.store.setView({ rotation: 0 }); SP.designer.render();');
  await delay(200);

  const dx = moved ? moved.x - start.x : 0;
  const dy = moved ? moved.y - start.y : 0;
  const dimensionsOk = Math.abs(start.rotorW - start.expectedRotatedW) < 2 &&
    Math.abs(start.rotorH - start.expectedRotatedH) < 2;
  const transformOk = /matrix/.test(start.transform) && !/^none$/.test(start.transform);
  const movedOk = Math.abs(dx) < 1.2 && dy < -1.5;

  return {
    ok: dimensionsOk && transformOk && movedOk,
    dimensionsOk: dimensionsOk,
    transformOk: transformOk,
    movedOk: movedOk,
    dx: dx,
    dy: dy,
    info: start.info,
    rotor: { w: start.rotorW, h: start.rotorH },
    expected: { w: start.expectedRotatedW, h: start.expectedRotatedH }
  };
}

async function runSmoke(win) {
  const outDir = path.join(APP_ROOT, 'smoke');
  fs.mkdirSync(outDir, { recursive: true });
  const errors = [];

  win.webContents.on('console-message', (event, details) => {
    if (!details) return;
    if (details.level === 'error' || details.level === 3 || details.source === 'security') {
      errors.push('[' + details.source + '] ' + details.message);
    }
  });

  await delay(1600);

  const report = await win.webContents.executeJavaScript(
    'window.__SP_TEST__ ? window.__SP_TEST__() : { ok: false, error: "SP_TEST not found" }'
  );
  console.log('SMOKE REPORT:', JSON.stringify(report));

  const image = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, 'app.png'), image.toPNG());

  const thermalPayload = await win.webContents.executeJavaScript(
    'window.__SP_SMOKE_JOB__ ? window.__SP_SMOKE_JOB__() : null'
  );

  await win.webContents.executeJavaScript(
    '(() => { const t = SP.store.templates().find(x => x.printMode === "sheet"); if (t) { SP.store.setActive(t.id); SP.designer.render(); } return true; })()'
  );
  await delay(500);
  const sheetDesign = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, 'app-sheet.png'), sheetDesign.toPNG());

  let thermal = { ok: false };
  let sheet = { ok: false };
  let allElements = { ok: false };
  let fileFormats = { ok: false };
  let updates = { ok: false };
  try {
    thermal = await smokePrint(thermalPayload, outDir, 'thermal');

    const sheetPayload = await win.webContents.executeJavaScript(
      'window.__SP_SMOKE_SHEET_JOB__ ? window.__SP_SMOKE_SHEET_JOB__() : null'
    );
    sheet = await smokePrint(sheetPayload, outDir, 'sheet');

    const allPayload = await win.webContents.executeJavaScript(
      'window.__SP_SMOKE_ALL_JOB__ ? window.__SP_SMOKE_ALL_JOB__() : null'
    );
    allElements = await smokePrint(allPayload, outDir, 'all-elements');
    fileFormats = await runFileFormatSmoke(win, outDir);
    updates = await runUpdateSmoke(outDir);
  } catch (err) {
    errors.push('print: ' + err.message);
  }

  await win.webContents.executeJavaScript(
    'window.__SP_SMOKE_PREPARE_PRINT_SCREEN__ ? window.__SP_SMOKE_PREPARE_PRINT_SCREEN__() : null'
  );
  await delay(900);
  const printScreen = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, 'app-print.png'), printScreen.toPNG());

  let mouse = { ok: false };
  let barcodeDrag = { ok: false };
  let rotation = { ok: false };
  try {
    await win.webContents.executeJavaScript(
      '(() => { const t = SP.store.templates().find((x) => x.printMode === "thermal"); if (t) SP.store.setActive(t.id); SP.store.setTab("design"); SP.designer.render(); return true; })()'
    );
    await delay(600);
    mouse = await runMouseSmoke(win);
    barcodeDrag = await runBarcodeDragSmoke(win, outDir);
    rotation = await runRotationSmoke(win, outDir);
  } catch (err) {
    errors.push('mouse: ' + err.message);
  }

  try {
    await win.webContents.executeJavaScript('document.getElementById("btn-import-csv").click();');
    await delay(350);
    const csvShot = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, 'app-csv.png'), csvShot.toPNG());
    await win.webContents.executeJavaScript('(() => { const b = document.querySelector(".modal-close"); if (b) b.click(); return true; })()');
    await delay(150);
  } catch (err) {
    errors.push('csv-modal: ' + err.message);
  }

  try {
    await win.webContents.executeJavaScript('SP.store.setTab("print");');
    await delay(400);
    await win.webContents.executeJavaScript('(() => { const b = document.querySelector("[data-action=\\"print-check\\"]"); if (b) b.click(); return true; })()');
    await delay(400);
    const checkShot = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, 'app-check.png'), checkShot.toPNG());
    await win.webContents.executeJavaScript('(() => { const b = document.querySelector(".modal-close"); if (b) b.click(); return true; })()');
    await delay(150);
  } catch (err) {
    errors.push('print-check-modal: ' + err.message);
  }

  try {
    const btwResult = readTemplateFile(path.join(outDir, 'sample.btw'));
    const btwOutcome = await win.webContents.executeJavaScript(
      '(() => { try { SP.templatesUI.handleOpenResult(' + JSON.stringify(btwResult) + '); return "ok"; } catch (err) { return "ERR: " + (err && (err.stack || err.message) || err); } })()'
    );
    if (btwOutcome !== 'ok') errors.push('btw-modal: ' + btwOutcome);
    await delay(450);
    const btwShot = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, 'app-btw.png'), btwShot.toPNG());
    await win.webContents.executeJavaScript('(() => { const b = document.querySelector(".modal-close"); if (b) b.click(); return true; })()');
    await delay(150);
  } catch (err) {
    errors.push('btw-modal: ' + err.message);
  }

  try {
    await win.webContents.executeJavaScript('SP.updates.open();');
    await delay(500);
    const updateShot = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, 'app-updates.png'), updateShot.toPNG());
    await win.webContents.executeJavaScript('(() => { const b = document.querySelector(".modal-close"); if (b) b.click(); return true; })()');
    await delay(150);
  } catch (err) {
    errors.push('updates-modal: ' + err.message);
  }

  try {
    await win.webContents.executeJavaScript('(() => { const t = SP.store.templates().find((x) => x.printMode === "sheet"); if (t) SP.store.setActive(t.id); SP.pageSetup.open(); return true; })()');
    await delay(600);
    const setupShot = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, 'app-page-setup.png'), setupShot.toPNG());
    await win.webContents.executeJavaScript('(() => { const b = document.querySelector(".modal-close"); if (b) b.click(); return true; })()');
    await delay(250);
  } catch (err) {
    errors.push('page-setup-modal: ' + err.message);
  }

  let pageSetup = { ok: false };
  try {
    pageSetup = await runPageSetupSmoke(win);
  } catch (err) {
    errors.push('page-setup: ' + err.message);
  }

  let richFormat = { ok: false };
  try {
    richFormat = await runRichTextSmoke(win, outDir);
  } catch (err) {
    errors.push('rich-text: ' + err.message);
  }

  let tableLayout = null;
  try {
    const tableOutcome = await win.webContents.executeJavaScript(`(() => {
      try {
        SP.store.setTab('design');
        SP.store.addElement('table');
        SP.inspector.render();
        SP.designer.render();
        const button = document.querySelector('[data-action="edit-table"]');
        if (!button) return 'ERR: no edit-table button';
        button.click();
        return 'ok';
      } catch (err) {
        return 'ERR: ' + (err && (err.stack || err.message) || err);
      }
    })()`);
    if (tableOutcome !== 'ok') errors.push('table-editor: ' + tableOutcome);
    await delay(450);
    const tableShot = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, 'app-table.png'), tableShot.toPNG());
    tableLayout = await win.webContents.executeJavaScript(`(() => {
      const el = SP.store.selectedElement();
      SP.store.updateElement(el.id, { colWidths: [0.7, 0.3], rowHeights: [0.2, 0.5, 0.3] });
      SP.designer.render();
      const node = document.querySelector('.sp-el-table');
      const header = node ? node.querySelector('div') : null;
      return {
        grid: node ? node.style.gridTemplateColumns : '',
        rows: node ? node.style.gridTemplateRows : '',
        header: header ? getComputedStyle(header).backgroundColor : '',
        grips: document.querySelectorAll('.table-grip').length
      };
    })()`);
    if (!/0\.7fr/.test(tableLayout.grid) || !/0\.3fr/.test(tableLayout.grid) ||
      !/0\.5fr/.test(tableLayout.rows) || tableLayout.grips < 2 ||
      !/rgba\(0, 0, 0, 0\)|transparent/.test(tableLayout.header)) {
      errors.push('table-layout: ' + JSON.stringify(tableLayout));
    }
    await win.webContents.executeJavaScript('(() => { const b = document.querySelector(".modal-close"); if (b) b.click(); SP.store.undo(); SP.inspector.render(); SP.designer.render(); return true; })()');
    await delay(150);
  } catch (err) {
    errors.push('table-editor: ' + err.message);
  }

  let fileImport = null;
  try {
    const iconPath = path.join(APP_ROOT, 'build', 'icon.png');
    const pdfPath = path.join(outDir, 'thermal.pdf');
    const before = await win.webContents.executeJavaScript("document.querySelectorAll('.sp-el-image').length");
    await win.webContents.executeJavaScript(`SP.fileImport.addFromPath(${JSON.stringify(iconPath)})`);
    await delay(400);
    const afterIcon = await win.webContents.executeJavaScript("document.querySelectorAll('.sp-el-image').length");
    await win.webContents.executeJavaScript(`SP.fileImport.addFromPath(${JSON.stringify(pdfPath)})`);
    await delay(900);
    const data = await win.webContents.executeJavaScript(`(() => {
      const els = SP.store.active().elements.filter((e) => e.type === 'image');
      return {
        count: els.length,
        ratios: els.map((e) => Math.round((e.w / e.h) * 100) / 100),
        png: els.map((e) => e.src.slice(0, 15))
      };
    })()`);
    fileImport = {
      before,
      afterIcon,
      count: data.count,
      ratios: data.ratios,
      png: data.png,
      ok: afterIcon >= before + 1 && data.count >= 2 && data.ratios.some(function (r) { return r > 1.2; })
    };
    if (!fileImport.ok) errors.push('file-import: ' + JSON.stringify(fileImport));
  } catch (err) {
    errors.push('file-import: ' + err.message);
  }

  const summary = {
    renderer: report,
    thermal,
    sheet,
    allElements,
    fileFormats,
    updates,
    richFormat,
    tableLayout,
    fileImport,
    pageSetup,
    mouse,
    barcodeDrag,
    rotation,
    consoleErrors: errors
  };
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(summary, null, 2));
  console.log('SMOKE SUMMARY:', JSON.stringify(summary));

  const passed = !!report && report.ok === true &&
    thermal.ok && thermal.domPages === 2 &&
    sheet.ok && sheet.domPages === 2 &&
    allElements.ok &&
    allElements.counts.qrs >= 1 &&
    allElements.counts.images >= 1 &&
    allElements.counts.barcodes >= 1 &&
    allElements.counts.tables >= 1 &&
    allElements.counts.tableCells >= 6 &&
    allElements.counts.richBold >= 1 &&
    allElements.counts.richColor >= 1 &&
    mouse.ok &&
    barcodeDrag.ok &&
    fileFormats.ok &&
    updates.ok &&
    richFormat.ok &&
    tableLayout && /0\.7fr/.test(tableLayout.grid) && tableLayout.grips >= 2 &&
    fileImport && fileImport.ok &&
    pageSetup.ok &&
    rotation.ok &&
    errors.length === 0;
  app.exit(passed ? 0 : 1);
}

/* ------------------------------------------------------------------ */
/* App lifecycle                                                       */
/* ------------------------------------------------------------------ */

const gotLock = IS_SMOKE || app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (event, argv) => {
    const file = findLaunchFile(argv);
    if (file) {
      pendingOpenPath = file;
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('app:open-file', file);
    }
    if (!mainWindow || mainWindow.isDestroyed()) {
      createMainWindow();
      return;
    }
    if (!mainWindow.isVisible()) mainWindow.show();
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('eu.etichete.stickerprint');
    registerIpc();
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
