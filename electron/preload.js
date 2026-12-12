const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('khayatDesktop', {
  isDesktop: true,
  platform: process.platform,
  getVersion: () =,
  printTicket: () =,
});
