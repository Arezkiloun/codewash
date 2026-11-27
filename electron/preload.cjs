const { contextBridge, ipcRenderer } = require('electron');

// The only bridge between the game and Electron: expose the minimum needed.
contextBridge.exposeInMainWorld('gameApp', {
    platform: process.platform,
    captureScreenshot: () => ipcRenderer.invoke('bug-report:screenshot'),
});
