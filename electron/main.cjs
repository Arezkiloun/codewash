const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow;

// Capture de la fenêtre du jeu, en PNG encodé en base64, pour le rapport de bug
ipcMain.handle('bug-report:screenshot', async () => {
    if (!mainWindow) return null;
    const image = await mainWindow.webContents.capturePage();
    return image.toPNG().toString('base64');
});

function createWindow() {
    // Create the browser window with appropriate size for the game
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 720,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
        },
        // Remove menu bar for cleaner experience
        autoHideMenuBar: true,
    });

    // The game never leaves its own page, and never opens new windows
    mainWindow.webContents.on('will-navigate', (event) => event.preventDefault());
    mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

    // Load the built game
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));

    // Prevent opening developer tools in production for a cleaner experience
    if (app.isPackaged) {
        mainWindow.webContents.on('before-input-event', (event, input) => {
            // Block F12 and common devtools shortcuts
            if (
                input.key === 'F12' ||
                (input.control && input.shift && input.key === 'I') ||
                (input.control && input.shift && input.key === 'C')
            ) {
                event.preventDefault();
            }
        });
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// Create window when Electron is ready
app.whenReady().then(createWindow);

// Quit when all windows are closed (Windows & Linux behavior)
app.on('window-all-closed', () => {
    // On macOS, apps typically stay active until user quits explicitly
    // But for a game meant for children, it's better to quit immediately
    app.quit();
});

app.on('activate', () => {
    // On macOS, re-create window when dock icon is clicked and no windows exist
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});
