# LensPro Desktop

A desktop version of the face tracker application, built with Electron.

## Installation

1. Install dependencies:
   ```bash
   npm install
   ```

## Development

Run the app in development mode:
```bash
npm start
```

## Building

### Windows
```bash
npm run build:win
```

### macOS
```bash
npm run build:mac
```

### Linux
```bash
npm run build:linux
```

## Features

- **Real-time tracking**: Continuously tracks face, hands, and pose even when window is not in focus
- **OBS Mode**: Transparent window for seamless integration with OBS Studio
- **System Tray**: Quick access to controls from the system tray
- **Native File Dialogs**: Load VRM files using native file pickers
- **Settings Persistence**: Remembers window size, position, and preferences

## Keyboard Shortcuts

- `Ctrl+Shift+T`: Toggle OBS (transparent) mode
- `Ctrl+Shift+A`: Toggle always on top

## OBS Setup

1. Open LensPro and press `Ctrl+Shift+T` to enable OBS mode
2. In OBS, add a new "Window Capture" source
3. Select "LensPro" from the window list
4. Check "Allow Transparency" in the source settings

## Icon Replacement

Please replace the placeholder icons in the `build/` directory with your actual icons:
- `icon.png` - 512x512 PNG
- `icon.ico` - Windows ICO (multi-size)
- `icon.icns` - macOS ICNS
- `tray-icon.png` - 16x16 or 32x32 PNG

## Notes

- Mediapipe libraries are loaded from CDN, so an internet connection is required for the first launch
- Web security is disabled to allow loading local VRM files
