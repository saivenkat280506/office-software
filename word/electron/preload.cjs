const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isDesktop: true,
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),
  forceClose: () => ipcRenderer.send('window-force-close'),
  onRequestClose: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('app-close-requested', listener);
    return () => ipcRenderer.removeListener('app-close-requested', listener);
  },
  isMaximized: () => ipcRenderer.invoke('window-is-maximized'),
  saveFile: (payload) => ipcRenderer.invoke('save-file', payload),
  getOpenedFile: () => ipcRenderer.invoke('get-opened-file'),
  onFileOpened: (callback) => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('file-opened', listener);
    return () => ipcRenderer.removeListener('file-opened', listener);
  },
  convertPdfToDocx: (payload) => ipcRenderer.invoke('convert-pdf-to-docx', payload),
  convertRtfToDocx: (payload) => ipcRenderer.invoke('convert-rtf-to-docx', payload)
});

