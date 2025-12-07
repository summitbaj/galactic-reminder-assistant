# Packaging the Application

## Quick Start

### 1. Install electron-builder
```powershell
npm install --save-dev electron-builder
```

### 2. Build for Windows
```powershell
npm run build:win
```

This will create:
- **Installer**: `dist/AI Assistant Setup 1.0.0.exe` (NSIS installer)
- **Portable**: `dist/AI Assistant 1.0.0.exe` (standalone executable)

### 3. Build for Other Platforms

**macOS:**
```powershell
npm run build:mac
```

**Linux:**
```powershell
npm run build:linux
```

**All platforms:**
```powershell
npm run build
```

---

## Output Files

After running `npm run build:win`, you'll find in the `dist/` folder:

- `AI Assistant Setup 1.0.0.exe` - **Installer** (recommended for distribution)
- `AI Assistant 1.0.0.exe` - **Portable** version (no installation needed)
- `win-unpacked/` - Unpacked application files

---

## Distribution

### For End Users (Recommended):
Share the **NSIS installer**: `AI Assistant Setup 1.0.0.exe`
- Users double-click to install
- Creates Start Menu shortcuts
- Uninstaller included

### For Portable Use:
Share the **portable executable**: `AI Assistant 1.0.0.exe`
- No installation required
- Can run from USB drive
- Larger file size

---

## Configuration Files

### Data Persistence
The application stores data in:
- **Windows**: `%APPDATA%/ai-assistant-desktop/`
- **macOS**: `~/Library/Application Support/ai-assistant-desktop/`
- **Linux**: `~/.config/ai-assistant-desktop/`

Files stored:
- `config.json` - API keys and settings
- `characters.json` - Character data
- `reminders.json` - Reminder settings
- `cache/` - Cached responses and media
- `videos/` - Uploaded video files

### First Run Setup
Users will need to configure:
1. Groq API Key (for AI chat)
2. ElevenLabs API Key (for TTS)
3. ElevenLabs Voice ID (optional)

These can be set in the app's Settings or via `config.json`.

---

## Advanced Configuration

### Customize Build

Edit `package.json` under the `"build"` section:

```json
{
  "build": {
    "appId": "com.yourcompany.aiassistant",
    "productName": "Your AI Assistant",
    "win": {
      "target": ["nsis", "portable"],
      "icon": "assets/icon.png"
    }
  }
}
```

### Icon Requirements

**Windows (icon.ico):**
- 256x256 pixels recommended
- Place in `assets/icon.ico`

**macOS (icon.icns):**
- Multiple sizes (16x16 to 1024x1024)
- Place in `assets/icon.icns`

**Linux (icon.png):**
- 512x512 pixels recommended
- Place in `assets/icon.png`

---

## Troubleshooting

### Build Fails
```powershell
# Clear cache and rebuild
Remove-Item -Recurse -Force dist, node_modules
npm install
npm run build:win
```

### Large File Size
The packaged app includes:
- Electron runtime (~150MB)
- Node.js modules
- Chromium engine

To reduce size:
- Remove unused dependencies
- Use `asar` packaging (enabled by default)
- Exclude development files

### Signing (Optional)

**Windows Code Signing:**
```json
{
  "build": {
    "win": {
      "certificateFile": "path/to/certificate.pfx",
      "certificatePassword": "password"
    }
  }
}
```

**macOS Code Signing:**
Requires Apple Developer account and certificate.

---

## Release Checklist

- [ ] Update version in `package.json`
- [ ] Test the application thoroughly
- [ ] Build for target platform
- [ ] Test the built executable
- [ ] Create release notes
- [ ] Upload to distribution platform
- [ ] Provide user documentation

---

## Auto-Update (Optional)

To enable auto-updates, integrate with:
- **electron-updater** (GitHub releases)
- **Squirrel.Windows** (Windows)
- **Sparkle** (macOS)

Example:
```powershell
npm install electron-updater
```

Then configure in `main.js`:
```javascript
const { autoUpdater } = require('electron-updater');

app.on('ready', () => {
  autoUpdater.checkForUpdatesAndNotify();
});
```

---

## Support & Resources

- [Electron Builder Documentation](https://www.electron.build/)
- [Electron Documentation](https://www.electronjs.org/docs)
- [Code Signing Guide](https://www.electron.build/code-signing)
