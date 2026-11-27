const { contextBridge } = require('electron');

// The only bridge between the game and Electron: expose the minimum needed.
contextBridge.exposeInMainWorld('gameApp', {
    platform: process.platform,
});
