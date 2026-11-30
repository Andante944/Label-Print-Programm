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
  appInfo: () => ipcRenderer.invoke('app:info')
});
