/**
 * Main Electron Process
 * Handles window creation, IPC communication, and background tasks
 */

// Load environment variables from .env file
require('dotenv').config();

const { app, BrowserWindow, ipcMain, Notification } = require('electron');
const path = require('path');
const fs = require('fs');

// Load config.json to override .env variables
const configPath = path.join(__dirname, 'data', 'config.json');
try {
  if (fs.existsSync(configPath)) {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    if (config.groqApiKey) process.env.GROQ_API_KEY = config.groqApiKey;
    if (config.elevenlabsApiKey) process.env.ELEVENLABS_API_KEY = config.elevenlabsApiKey;
    if (config.elevenlabsVoiceId) process.env.ELEVENLABS_VOICE_ID = config.elevenlabsVoiceId;
    console.log('✓ Config loaded from config.json');
  }
} catch (err) {
  console.log('No config.json found, using .env values');
}

// Import modules
const CacheManager = require('./src/cache');
const AIService = require('./src/aiService');
const WorklogManager = require('./src/worklog');
const TTSService = require('./src/ttsService');
const ReminderService = require('./src/reminderService');

let mainWindow;
let overlayWindow;
let waterReminderInterval;

// Initialize services
const cache = new CacheManager();
const aiService = new AIService(cache);
const worklog = new WorklogManager();
const ttsService = new TTSService();
const reminderService = new ReminderService(ttsService);

/**
 * Create the main application window
 */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'assets', 'icon.png')
  });

  mainWindow.loadFile('index.html');
  
  // Open DevTools in development mode
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

/**
 * Create a transparent overlay window for holographic reminders
 */
function createOverlayWindow() {
  const { screen } = require('electron');
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  overlayWindow = new BrowserWindow({
    width: 400,
    height: 400,
    x: width - 420,
    y: height - 420,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // Don't ignore mouse events so user can click to close
  // overlayWindow.setIgnoreMouseEvents(true);
  overlayWindow.loadFile('overlay.html');
  
  // Hide overlay by default - only show when reminder is active
  overlayWindow.hide();

  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });
}

/**
 * Water Reminder System
 * Sends periodic notifications to remind user to drink water
 */
function startWaterReminders() {
  // Default to 30 minutes (1800000 ms)
  const intervalMinutes = process.env.WATER_REMINDER_INTERVAL || 30;
  const intervalMs = intervalMinutes * 60 * 1000;

  waterReminderInterval = setInterval(() => {
    if (Notification.isSupported()) {
      const notification = new Notification({
        title: '💧 Water Reminder',
        body: 'Time to drink some water! Stay hydrated.',
        silent: false
      });
      notification.show();
    }
  }, intervalMs);
}

function stopWaterReminders() {
  if (waterReminderInterval) {
    clearInterval(waterReminderInterval);
    waterReminderInterval = null;
  }
}

/**
 * IPC Handlers for Renderer Process Communication
 */

// Handle AI query with caching
ipcMain.handle('ai-query', async (event, query) => {
  try {
    const response = await aiService.query(query);
    return { success: true, data: response };
  } catch (error) {
    console.error('AI query error:', error);
    return { success: false, error: error.message };
  }
});

// Handle text-to-speech
ipcMain.handle('text-to-speech', async (event, text) => {
  try {
    const audioBuffer = await ttsService.synthesize(text);
    return { success: true, data: audioBuffer };
  } catch (error) {
    console.error('TTS error:', error);
    return { success: false, error: error.message };
  }
});

// Worklog management
ipcMain.handle('worklog-add', async (event, entry) => {
  try {
    const result = worklog.addEntry(entry);
    return { success: true, data: result };
  } catch (error) {
    console.error('Worklog add error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('worklog-get', async (event, filters) => {
  try {
    const entries = worklog.getEntries(filters);
    return { success: true, data: entries };
  } catch (error) {
    console.error('Worklog get error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('worklog-delete', async (event, id) => {
  try {
    worklog.deleteEntry(id);
    return { success: true };
  } catch (error) {
    console.error('Worklog delete error:', error);
    return { success: false, error: error.message };
  }
});

// Character management
const charactersPath = path.join(__dirname, 'data', 'characters.json');

function readCharacters() {
  try {
    const data = fs.readFileSync(charactersPath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function writeCharacters(characters) {
  fs.writeFileSync(charactersPath, JSON.stringify(characters, null, 2), 'utf8');
}

ipcMain.handle('character-get-all', async () => {
  try {
    const characters = readCharacters();
    return { success: true, data: characters };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('character-add', async (event, character) => {
  try {
    const characters = readCharacters();
    character.id = 'char-' + Date.now();
    characters.push(character);
    writeCharacters(characters);
    return { success: true, data: character };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('character-delete', async (event, id) => {
  try {
    let characters = readCharacters();
    characters = characters.filter(c => c.id !== id);
    writeCharacters(characters);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('character-update', async (event, id, updatedData) => {
  try {
    let characters = readCharacters();
    const index = characters.findIndex(c => c.id === id);
    if (index === -1) {
      return { success: false, error: 'Character not found' };
    }
    characters[index] = { ...characters[index], ...updatedData };
    writeCharacters(characters);
    return { success: true, data: characters[index] };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('upload-video', async (event, buffer, filename) => {
  try {
    const videosDir = path.join(__dirname, 'data', 'videos');
    if (!fs.existsSync(videosDir)) {
      fs.mkdirSync(videosDir, { recursive: true });
    }
    const timestamp = Date.now();
    const ext = path.extname(filename);
    const newFilename = `${timestamp}${ext}`;
    const filepath = path.join(videosDir, newFilename);
    fs.writeFileSync(filepath, Buffer.from(buffer));
    return { success: true, path: filepath, filename: newFilename };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// API Key Management
// configPath already declared at top of file

function readConfig() {
  try {
    const data = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return {};
  }
}

function writeConfig(config) {
  const dir = path.dirname(configPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
}

ipcMain.handle('config-get', async () => {
  try {
    const config = readConfig();
    return { success: true, data: config };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('config-save', async (event, config) => {
  try {
    writeConfig(config);
    // Update environment variables for current session
    if (config.groqApiKey) process.env.GROQ_API_KEY = config.groqApiKey;
    if (config.elevenlabsApiKey) process.env.ELEVENLABS_API_KEY = config.elevenlabsApiKey;
    if (config.elevenlabsVoiceId) process.env.ELEVENLABS_VOICE_ID = config.elevenlabsVoiceId;
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Cache management
ipcMain.handle('cache-stats', async () => {
  try {
    const stats = cache.getStats();
    return { success: true, data: stats };
  } catch (error) {
    console.error('Cache stats error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('cache-clear', async () => {
  try {
    cache.clear();
    return { success: true };
  } catch (error) {
    console.error('Cache clear error:', error);
    return { success: false, error: error.message };
  }
});

// Water reminder controls
ipcMain.handle('water-reminder-start', async () => {
  startWaterReminders();
  return { success: true };
});

ipcMain.handle('water-reminder-stop', async () => {
  stopWaterReminders();
  return { success: true };
});

// Reminder management
ipcMain.handle('reminder-add', async (event, reminder) => {
  try {
    const result = await reminderService.addReminder(reminder);
    return { success: true, data: result };
  } catch (error) {
    console.error('Reminder add error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('reminder-update', async (event, { id, updates }) => {
  try {
    const result = await reminderService.updateReminder(id, updates);
    return { success: true, data: result };
  } catch (error) {
    console.error('Reminder update error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('reminder-delete', async (event, id) => {
  try {
    reminderService.deleteReminder(id);
    return { success: true };
  } catch (error) {
    console.error('Reminder delete error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('reminder-get-all', async () => {
  try {
    const reminders = reminderService.getReminders();
    return { success: true, data: reminders };
  } catch (error) {
    console.error('Reminder get error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('reminder-get-media', async (event, reminderId) => {
  try {
    const reminders = reminderService.getReminders();
    const reminder = reminders.find(r => r.id === reminderId);
    
    const audioPath = reminderService.getReminderAudioPath(reminderId);
    // If using video audio, get the source video path (with audio intact)
    const videoPath = reminder && reminder.useVideoAudio 
      ? reminderService.getReminderVideoPath(reminderId, true)
      : reminderService.getReminderVideoPath(reminderId);
    
    return {
      success: true,
      data: {
        audioPath,
        videoPath,
        audioExists: fs.existsSync(audioPath),
        videoExists: fs.existsSync(videoPath)
      }
    };
  } catch (error) {
    console.error('Reminder media error:', error);
    return { success: false, error: error.message };
  }
});

// Show reminder preview on overlay
ipcMain.handle('reminder-preview', async (event, data) => {
  try {
    console.log('Preview requested:', data);
    if (overlayWindow) {
      console.log('Sending preview to overlay...');
      overlayWindow.show(); // Show overlay when preview starts
      overlayWindow.webContents.send('show-reminder', data);
      return { success: true };
    } else {
      console.error('Overlay window not available!');
      return { success: false, error: 'Overlay window not available' };
    }
  } catch (error) {
    console.error('Preview error:', error);
    return { success: false, error: error.message };
  }
});

// Close overlay window
ipcMain.handle('close-overlay', async (event) => {
  try {
    if (overlayWindow) {
      overlayWindow.webContents.send('hide-reminder');
      overlayWindow.hide(); // Hide the overlay window
    }
    // Notify main window that overlay was closed
    if (mainWindow) {
      mainWindow.webContents.send('overlay-closed');
    }
    return { success: true };
  } catch (error) {
    console.error('Close overlay error:', error);
    return { success: false, error: error.message };
  }
});

/**
 * App Lifecycle Events
 */

app.whenReady().then(async () => {
  createWindow();
  createOverlayWindow();
  
  // Pre-generate all reminder media
  await reminderService.pregenerateAllMedia();
  
  // Start all enabled reminders
  reminderService.startAll();
  
  // Setup reminder trigger callback
  setInterval(async () => {
    for (const reminder of reminderService.getReminders()) {
      if (!reminder.enabled) continue;
      
      const now = Date.now();
      const lastTriggered = reminder.lastTriggered || 0;
      const intervalMs = reminder.frequency * 60 * 1000;
      
      if (now - lastTriggered >= intervalMs) {
        const data = await reminderService.triggerReminder(reminder);
        
        // Skip if outside active time/days
        if (!data) continue;
        
        console.log('Triggering reminder:', reminder.message);
        console.log('Video path:', data.videoPath);
        console.log('Audio path:', data.audioPath);
        
        // Send to overlay window
        if (overlayWindow) {
          console.log('Sending to overlay window...');
          overlayWindow.show(); // Show overlay when reminder triggers
          overlayWindow.webContents.send('show-reminder', data);
        } else {
          console.error('Overlay window not available!');
        }
      }
    }
  }, 1000); // Check every second

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  reminderService.stopAll();
  stopWaterReminders();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  reminderService.stopAll();
  stopWaterReminders();
});
