'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell, Menu, screen } = require('electron');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const IS_SMOKE = process.env.STICKER_SMOKE === '1';
const APP_ROOT = path.join(__dirname, '..');
const RENDERER = path.join(APP_ROOT, 'app', 'index.html');
const PRINT_PAGE = path.join(APP_ROOT, 'app', 'print.html');

let mainWindow = null;
let boundsTimer = null;

if (IS_SMOKE) {
  const smokeData = path.join(APP_ROOT, 'smoke', 'user-data');
  fs.rmSync(smokeData, { recursive: true, force: true });
  fs.mkdirSync(smokeData, { recursive: true });
  app.setPath('userData', smokeData);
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
}

function safeFileName(name) {
  return String(name).replace(/[\\/:*?"<>|]+/g, '-').trim().slice(0, 80) || 'sticker';
}

/* ------------------------------------------------------------------ */
/* Smoke test (npm run smoke style)                                    */
/* ------------------------------------------------------------------ */

async function smokePrint(payload, outDir, baseName) {
  if (!payload) return { ok: false, error: 'no payload' };
  const printWin = await renderPrintJob(payload);
  try {
    const domInfo = await printWin.webContents.executeJavaScript(
      '(() => { const p = document.querySelectorAll(".print-page"); const f = p[0]; const q = (s) => document.querySelectorAll(s).length; const r = f ? f.getBoundingClientRect() : null; return { pages: p.length, width: f ? f.style.width : "", height: f ? f.style.height : "", texts: q(".sp-el-text"), barcodes: q(".sp-el-barcode svg"), qrs: q(".sp-el-qr svg"), images: q(".sp-el-image img"), rects: q(".sp-el-rect"), ellipses: q(".sp-el-ellipse"), lines: q(".sp-el-line"), renderedWidth: r ? Math.round(r.width) : 0, renderedHeight: r ? Math.round(r.height) : 0 }; })()'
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
        lines: domInfo.lines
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
  try {
    await win.webContents.executeJavaScript(
      '(() => { const t = SP.store.templates().find((x) => x.printMode === "thermal"); if (t) SP.store.setActive(t.id); SP.store.setTab("design"); SP.designer.render(); return true; })()'
    );
    await delay(600);
    mouse = await runMouseSmoke(win);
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

  const summary = {
    renderer: report,
    thermal,
    sheet,
    allElements,
    mouse,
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
    mouse.ok &&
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
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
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
