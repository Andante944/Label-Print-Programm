'use strict';

const { contextBridge, ipcRenderer } = require('electron');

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
  showItemInFolder: (filePath) => ipcRenderer.invoke('shell:show-item', filePath),
  takeOpenFile: () => ipcRenderer.invoke('app:take-open-file'),
  onOpenFile: (callback) => {
    ipcRenderer.on('app:open-file', (event, filePath) => callback(filePath));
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
