/**
 * Preload Script
 * Exposes safe IPC methods to the renderer process
 */

const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // AI Service
  aiQuery: (query) => ipcRenderer.invoke('ai-query', query),
  
  // Text-to-Speech
  textToSpeech: (text) => ipcRenderer.invoke('text-to-speech', text),
  
  // Worklog
  worklogAdd: (entry) => ipcRenderer.invoke('worklog-add', entry),
  worklogGet: (filters) => ipcRenderer.invoke('worklog-get', filters),
  worklogDelete: (id) => ipcRenderer.invoke('worklog-delete', id),
  
  // Cache Management
  cacheStats: () => ipcRenderer.invoke('cache-stats'),
  cacheClear: () => ipcRenderer.invoke('cache-clear'),
  
  // Water Reminders
  waterReminderStart: () => ipcRenderer.invoke('water-reminder-start'),
  waterReminderStop: () => ipcRenderer.invoke('water-reminder-stop'),
  
  // Reminders
  reminderAdd: (reminder) => ipcRenderer.invoke('reminder-add', reminder),
  reminderUpdate: (id, updates) => ipcRenderer.invoke('reminder-update', { id, updates }),
  reminderDelete: (id) => ipcRenderer.invoke('reminder-delete', id),
  reminderGetAll: () => ipcRenderer.invoke('reminder-get-all'),
  reminderGetMedia: (reminderId) => ipcRenderer.invoke('reminder-get-media', reminderId),
  reminderPreview: (data) => ipcRenderer.invoke('reminder-preview', data),
  closeOverlay: () => ipcRenderer.invoke('close-overlay'),
  
  // Listener for reminder notifications
  onReminderShow: (callback) => {
    ipcRenderer.on('show-reminder', (event, data) => callback(data));
  },
  onHideReminder: (callback) => {
    ipcRenderer.on('hide-reminder', () => callback());
  },
  onOverlayClosed: (callback) => {
    ipcRenderer.on('overlay-closed', () => callback());
  },
  
  // Character Management
  characterGetAll: () => ipcRenderer.invoke('character-get-all'),
  characterAdd: (character) => ipcRenderer.invoke('character-add', character),
  characterUpdate: (id, updates) => ipcRenderer.invoke('character-update', id, updates),
  characterDelete: (id) => ipcRenderer.invoke('character-delete', id),
  
  // Video Upload
  uploadVideo: (buffer, filename) => ipcRenderer.invoke('upload-video', buffer, filename),
  
  // Configuration Management
  configGet: () => ipcRenderer.invoke('config-get'),
  configSave: (config) => ipcRenderer.invoke('config-save', config)
});
