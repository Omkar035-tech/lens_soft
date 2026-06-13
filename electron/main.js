const { app, BrowserWindow, session, ipcMain, dialog, Menu, Tray, globalShortcut, powerSaveBlocker } = require('electron');
const path = require('path');
const fs = require('fs');

// Initialize settings storage using local file
let storeData = {};
const storePath = path.join(__dirname, 'settings.json');

// Load settings from file
try {
  if (fs.existsSync(storePath)) {
    storeData = JSON.parse(fs.readFileSync(storePath, 'utf8'));
  }
} catch (err) {
  console.error('Failed to load settings:', err);
}

// Simple store implementation
const store = {
  get: (key, defaultValue) => {
    return storeData.hasOwnProperty(key) ? storeData[key] : defaultValue;
  },
  set: (key, value) => {
    storeData[key] = value;
    try {
      fs.writeFileSync(storePath, JSON.stringify(storeData, null, 2));
    } catch (err) {
      console.error('Failed to save settings:', err);
    }
  }
};

// Keep a global reference of the window object to prevent garbage collection
let mainWindow;
let tray;
let isTransparent = false;
let isAlwaysOnTop = false;

// Chromium flags for better WebRTC and performance
app.commandLine.appendSwitch('enable-features', 'WebRTCPipeWireCapturer,SharedArrayBuffer');
app.commandLine.appendSwitch('use-fake-ui-for-media-stream');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// ── Fix 1: Disable background throttling ─────────────────────────────────
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-background-media-suspend');
app.commandLine.appendSwitch('force-high-performance-gpu');
app.commandLine.appendSwitch('ignore-gpu-blacklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');

function createWindow(options = {}) {
  // Get saved window state or use defaults
  const savedBounds = store.get('windowBounds', {
    width: 1280,
    height: 720,
    x: undefined,
    y: undefined
  });
  isTransparent = store.get('isTransparent', false);
  isAlwaysOnTop = store.get('isAlwaysOnTop', false);

  const windowOptions = {
    width: savedBounds.width,
    height: savedBounds.height,
    x: savedBounds.x,
    y: savedBounds.y,
    minWidth: 800,
    minHeight: 600,
    transparent: isTransparent,
    frame: !isTransparent,
    backgroundColor: isTransparent ? '#00000000' : '#1a1a2e',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: false, // Needed for loading local VRM files
      backgroundThrottling: false, // Fix 1: Disable background throttling in webPreferences
    },
    alwaysOnTop: isAlwaysOnTop,
    backgroundThrottling: false, // Fix 1: Disable background throttling at window level
  };

  // Create the browser window
  mainWindow = new BrowserWindow(windowOptions);

  // Load the app
  mainWindow.loadFile(path.join(__dirname, '../docs/index.html'));

  // Save window state when closing
  mainWindow.on('close', () => {
    const bounds = mainWindow.getBounds();
    store.set('windowBounds', bounds);
    store.set('isTransparent', isTransparent);
    store.set('isAlwaysOnTop', isAlwaysOnTop);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Fix 1: Keep app active when hidden/blurred
  mainWindow.on('hide', () => {
    mainWindow.webContents.setBackgroundThrottling(false);
  });
  mainWindow.on('blur', () => {
    mainWindow.webContents.setBackgroundThrottling(false);
  });
}

// Toggle transparent mode
function toggleTransparent() {
  isTransparent = !isTransparent;
  const bounds = mainWindow.getBounds();
  mainWindow.close();
  createWindow();
  mainWindow.setBounds(bounds);
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.send('transparency-changed', isTransparent);
  });
}

// Toggle always on top
function toggleAlwaysOnTop() {
  isAlwaysOnTop = !isAlwaysOnTop;
  mainWindow.setAlwaysOnTop(isAlwaysOnTop, 'screen-saver');
  mainWindow.webContents.send('always-on-top-changed', isAlwaysOnTop);
}

// Create system tray
function createTray() {
  // Create tray icon - we'll just use a data URL since we don't have an icon file
  // This creates a simple 16x16 transparent PNG as data URL
  const tinyTransparentPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAAwSURBVDhPYxAFQwMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTAwMAF51wS9w4cB0wAAAABJRU5ErkJggg==';
  tray = new Tray(tinyTransparentPng);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show / Hide Window',
      click: () => {
        if (mainWindow.isVisible()) {
          mainWindow.hide();
        } else {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    { type: 'separator' },
    {
      label: 'OBS Mode (Transparent)',
      type: 'checkbox',
      checked: isTransparent,
      click: toggleTransparent
    },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: isAlwaysOnTop,
      click: toggleAlwaysOnTop
    },
    { type: 'separator' },
    {
      label: 'Open Settings',
      click: () => {
        mainWindow.webContents.send('open-settings');
        mainWindow.show();
        mainWindow.focus();
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.quit();
      }
    }
  ]);

  tray.setToolTip('LensPro');
  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

// App lifecycle
app.whenReady().then(() => {
  // Auto-grant media permissions
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const allowedPermissions = ['media', 'camera', 'microphone', 'display-capture'];
    callback(allowedPermissions.includes(permission));
  });

  // Fix 6: Prevent OS from suspending the app
  const powerSaveId = powerSaveBlocker.start('prevent-app-suspension');
  app.on('before-quit', () => {
    powerSaveBlocker.stop(powerSaveId);
  });
  
  createWindow();
  createTray();

  // Register global shortcuts
  globalShortcut.register('CommandOrControl+Shift+T', toggleTransparent);
  globalShortcut.register('CommandOrControl+Shift+A', toggleAlwaysOnTop);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

// Ensure single instance lock
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

// IPC Handlers
ipcMain.handle('open-vrm-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    filters: [
      { name: 'VRM Files', extensions: ['vrm'] }
    ],
    properties: ['openFile']
  });

  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('toggle-transparency', toggleTransparent);
ipcMain.handle('toggle-always-on-top', toggleAlwaysOnTop);

ipcMain.on('window-minimize', () => {
  if (mainWindow) {
    mainWindow.minimize();
  }
});

ipcMain.on('window-close', () => {
  if (mainWindow) {
    mainWindow.close();
  }
});

ipcMain.handle('save-settings', async (event, data) => {
  store.set('appSettings', data);
  return true;
});

ipcMain.handle('load-settings', async () => {
  return store.get('appSettings', {});
});
