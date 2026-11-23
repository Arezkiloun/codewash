// Capture de la fenêtre du jeu, en PNG base64. Renvoie null hors Electron (navigateur, tests).
export const captureScreenshot = () => window.gameApp?.captureScreenshot?.() ?? Promise.resolve(null);
