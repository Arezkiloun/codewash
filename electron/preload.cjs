const { contextBridge, ipcRenderer } = require('electron');

// Seule porte entre le jeu et Electron : on n'expose que le strict nécessaire.
contextBridge.exposeInMainWorld('gameApp', {
    platform: process.platform,
    captureScreenshot: () => ipcRenderer.invoke('bug-report:screenshot'),
});
