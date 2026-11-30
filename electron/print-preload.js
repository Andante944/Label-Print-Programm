'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('printBridge', {
  onJob: (cb) => {
    ipcRenderer.on('print:job', (event, job) => cb(job));
  },
  ready: (jobId) => ipcRenderer.send('print:ready', jobId)
});
