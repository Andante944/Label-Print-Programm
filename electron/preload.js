'use strict';

const { contextBridge, ipcRenderer, webUtils } = require('electron');

let dragDepth = 0;

function hasFiles(event) {
  const types = event.dataTransfer && event.dataTransfer.types;
  if (!types) return false;
  return Array.prototype.indexOf.call(types, 'Files') >= 0;
}

window.addEventListener('dragenter', (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  dragDepth++;
  if (document.body) document.body.classList.add('is-file-drag');
});

window.addEventListener('dragover', (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
});

window.addEventListener('dragleave', (event) => {
  if (!hasFiles(event)) return;
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth && document.body) document.body.classList.remove('is-file-drag');
});

window.addEventListener('drop', (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  dragDepth = 0;
  if (document.body) document.body.classList.remove('is-file-drag');
  const files = Array.prototype.slice.call(event.dataTransfer.files || []);
  const paths = files.map((file) => {
    try { return webUtils.getPathForFile(file); } catch { return ''; }
  }).filter(Boolean);
  if (paths.length) ipcRenderer.send('files:dropped', paths);
});

contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  loadState: () => ipcRenderer.invoke('state:load'),
  saveTemplates: (payload) => ipcRenderer.invoke('templates:save', payload),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  listPrinters: () => ipcRenderer.invoke('printers:list'),
  printJob: (job) => ipcRenderer.invoke('print:job', job),
  exportPdf: (job) => ipcRenderer.invoke('pdf:job', job),
  importTemplate: () => ipcRenderer.invoke('template:import'),
  exportTemplate: (payload) => ipcRenderer.invoke('template:export', payload),
  openDataFolder: () => ipcRenderer.invoke('app:open-data-folder'),
  openPrinterProperties: (name) => ipcRenderer.invoke('printer:open-properties', name),
  openPrinterSettings: () => ipcRenderer.invoke('app:open-printer-settings'),
  openTemplateDialog: () => ipcRenderer.invoke('template:open-dialog'),
  openTemplatePath: (filePath) => ipcRenderer.invoke('template:open-path', filePath),
  saveTemplateFile: (payload, name) => ipcRenderer.invoke('template:save-as', { payload, name }),
  saveTextFile: (text, name) => ipcRenderer.invoke('text:save', { text, name }),
  showItemInFolder: (filePath) => ipcRenderer.invoke('shell:show-item', filePath),
  readBinaryFile: (filePath) => ipcRenderer.invoke('file:read-binary', filePath),
  onAddFile: (callback) => {
    ipcRenderer.on('app:add-file', (event, filePath) => callback(filePath));
  },
  takeOpenFile: () => ipcRenderer.invoke('app:take-open-file'),
  onOpenFile: (callback) => {
    ipcRenderer.on('app:open-file', (event, filePath) => callback(filePath));
  },
  onOpenError: (callback) => {
    ipcRenderer.on('app:open-error', (event, message) => callback(message));
  },
  getUpdateSettings: () => ipcRenderer.invoke('update:get-settings'),
  setUpdateSettings: (payload) => ipcRenderer.invoke('update:set-settings', payload),
  checkUpdates: (source) => ipcRenderer.invoke('update:check', source),
  downloadUpdate: () => ipcRenderer.invoke('update:download'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  pickInstaller: () => ipcRenderer.invoke('update:pick-installer'),
  installUpdateFile: (filePath) => ipcRenderer.invoke('update:install-file', filePath),
  onUpdateProgress: (callback) => {
    ipcRenderer.on('update:progress', (event, payload) => callback(payload));
  },
  onUpdateAvailable: (callback) => {
    ipcRenderer.on('update:available', (event, info) => callback(info));
  },
  appInfo: () => ipcRenderer.invoke('app:info')
});
