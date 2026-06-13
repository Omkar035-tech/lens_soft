const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // File operations
  openVRMFile: () => ipcRenderer.invoke('open-vrm-file'),

  // Window controls
  toggleTransparency: () => ipcRenderer.invoke('toggle-transparency'),
  toggleAlwaysOnTop: () => ipcRenderer.invoke('toggle-always-on-top'),
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  closeWindow: () => ipcRenderer.send('window-close'),

  // Settings
  saveSettings: (data) => ipcRenderer.invoke('save-settings', data),
  loadSettings: () => ipcRenderer.invoke('load-settings'),

  // Mode indicators
  onTransparencyChanged: (cb) => ipcRenderer.on('transparency-changed', (_, val) => cb(val)),
  onAlwaysOnTopChanged: (cb) => ipcRenderer.on('always-on-top-changed', (_, val) => cb(val)),
  onOpenSettings: (cb) => ipcRenderer.on('open-settings', () => cb()),

  // Detect if running in Electron
  isElectron: true
});
