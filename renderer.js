/**
 * Renderer Process
 * Handles UI interactions and communication with main process
 */

// State
let currentView = 'chat';
let lastAIResponse = '';
let lastAudioData = null; // Cache the last generated audio
let isListening = false;
let recognition = null;
let audioCache = new Map(); // Cache for all AI responses

/**
 * Initialize Speech Recognition (Web Speech API)
 * Feature: Speech-to-Text for voice input
 */
function initSpeechRecognition() {
  // Check if browser supports speech recognition
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  if (!SpeechRecognition) {
    console.warn('Speech recognition not supported in this browser');
    document.getElementById('voiceBtn').disabled = true;
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = 'en-US';

  recognition.onstart = () => {
    isListening = true;
    document.getElementById('voiceBtn').textContent = '🔴';
    document.getElementById('voiceBtn').title = 'Listening...';
  };

  recognition.onend = () => {
    isListening = false;
    document.getElementById('voiceBtn').textContent = '🎤';
    document.getElementById('voiceBtn').title = 'Voice Input';
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    document.getElementById('queryInput').value = transcript;
    console.log('Transcribed:', transcript);
    
    // Automatically send the query
    sendQuery(transcript);
  };

  recognition.onerror = (event) => {
    console.error('Speech recognition error:', event.error);
    isListening = false;
    document.getElementById('voiceBtn').textContent = '🎤';
  };
}

/**
 * Handle voice input button click
 */
function startVoiceInput() {
  if (!recognition) {
    alert('Speech recognition is not available in your browser.');
    return;
  }

  if (isListening) {
    recognition.stop();
  } else {
    recognition.start();
  }
}

/**
 * Send query to AI with caching
 */
async function sendQuery(query) {
  if (!query || query.trim() === '') return;

  const messagesDiv = document.getElementById('messages');
  const sendBtn = document.getElementById('sendBtn');
  const queryInput = document.getElementById('queryInput');

  // Add user message to chat
  const userMsg = document.createElement('div');
  userMsg.className = 'message user';
  userMsg.textContent = query;
  messagesDiv.appendChild(userMsg);

  // Add loading message
  const loadingMsg = document.createElement('div');
  loadingMsg.className = 'message ai';
  loadingMsg.innerHTML = '<em>Thinking...</em>';
  messagesDiv.appendChild(loadingMsg);

  // Scroll to bottom
  messagesDiv.scrollTop = messagesDiv.scrollHeight;

  // Disable input
  sendBtn.disabled = true;
  queryInput.disabled = true;

  try {
    // Call AI service (with automatic caching)
    const result = await window.electronAPI.aiQuery(query);

    if (result.success) {
      lastAIResponse = result.data;
      lastAudioData = null; // Clear cached audio for new response
      
      // Remove loading message
      messagesDiv.removeChild(loadingMsg);

      // Add AI response with replay button
      const aiMsg = document.createElement('div');
      aiMsg.className = 'message ai';
      
      const textSpan = document.createElement('span');
      textSpan.textContent = result.data;
      aiMsg.appendChild(textSpan);
      
      // Add message controls
      const controls = document.createElement('div');
      controls.className = 'message-controls';
      
      const replayBtn = document.createElement('button');
      replayBtn.className = 'message-btn';
      replayBtn.textContent = '🔊 Play';
      replayBtn.onclick = () => speakText(result.data, replayBtn);
      
      controls.appendChild(replayBtn);
      aiMsg.appendChild(controls);
      
      messagesDiv.appendChild(aiMsg);

      // Enable speak button
      document.getElementById('speakBtn').disabled = false;

      // Update cache info
      updateCacheInfo();
    } else {
      loadingMsg.innerHTML = `<em style="color: #e53e3e;">Error: ${result.error}</em>`;
    }
  } catch (error) {
    loadingMsg.innerHTML = `<em style="color: #e53e3e;">Error: ${error.message}</em>`;
  } finally {
    // Re-enable input
    sendBtn.disabled = false;
    queryInput.disabled = false;
    queryInput.value = '';
    queryInput.focus();

    // Scroll to bottom
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }
}

/**
 * Speak specific text (called from replay buttons)
 * @param {string} text - Text to speak
 * @param {HTMLElement} button - The button that triggered this
 */
async function speakText(text, button) {
  if (!text) return;

  // Check if we have cached audio for this text
  if (audioCache.has(text)) {
    console.log('Playing from cache...');
    playAudioFromCache(text, button);
    return;
  }

  // Generate new audio
  button.disabled = true;
  button.textContent = '⏳ Step 1/4...';

  // Simulate progress updates
  const progressSteps = [
    '⏳ Loading model...',
    '⏳ Analyzing voice...',
    '⏳ Generating (15-30s)...',
    '⏳ Finalizing...'
  ];
  
  let currentStep = 0;
  const progressInterval = setInterval(() => {
    if (currentStep < progressSteps.length) {
      button.textContent = progressSteps[currentStep];
      currentStep++;
    }
  }, 3000);

  try {
    const result = await window.electronAPI.textToSpeech(text);

    clearInterval(progressInterval);

    if (result.success) {
      // Cache the audio data
      audioCache.set(text, result.data);
      
      button.textContent = '✅ Ready!';
      setTimeout(() => {
        // Play the audio
        playAudioFromButton(result.data, button);
      }, 500);
    } else {
      clearInterval(progressInterval);
      alert('TTS Error: ' + result.error);
      button.disabled = false;
      button.textContent = '🔊 Play';
    }
  } catch (error) {
    clearInterval(progressInterval);
    alert('TTS Error: ' + error.message);
    button.disabled = false;
    button.textContent = '🔊 Play';
  }
}

/**
 * Play cached audio
 */
function playAudioFromCache(text, button) {
  const audioData = audioCache.get(text);
  playAudioFromButton(audioData, button);
}

/**
 * Play audio from button click
 */
function playAudioFromButton(base64Data, button) {
  button.disabled = true;
  button.textContent = '⏸️ Playing...';
  
  const audio = new Audio('data:audio/mpeg;base64,' + base64Data);
  
  audio.onended = () => {
    button.disabled = false;
    button.textContent = '🔊 Replay';
  };

  audio.onerror = () => {
    button.disabled = false;
    button.textContent = '🔊 Play';
    alert('Error playing audio');
  };

  audio.play();
}

/**
 * Speak the last AI response using TTS (from main speak button)
 * Uses cached audio if available for instant replay
 */
async function speakResponse() {
  if (!lastAIResponse) return;

  const speakBtn = document.getElementById('speakBtn');
  
  // If we have cached audio, replay it instantly
  if (lastAudioData) {
    console.log('Replaying cached audio...');
    playAudio(lastAudioData);
    return;
  }

  // Generate new audio
  speakBtn.disabled = true;
  speakBtn.textContent = '⏳';

  try {
    const result = await window.electronAPI.textToSpeech(lastAIResponse);

    if (result.success) {
      // Cache the audio data for instant replay
      lastAudioData = result.data;
      
      // Play the audio
      playAudio(result.data);
    } else {
      alert('TTS Error: ' + result.error);
      speakBtn.disabled = false;
      speakBtn.textContent = '🔊';
    }
  } catch (error) {
    alert('TTS Error: ' + error.message);
    speakBtn.disabled = false;
    speakBtn.textContent = '🔊';
  }
}

/**
 * Play audio from base64 data
 * @param {string} base64Data - Audio data in base64 format
 */
function playAudio(base64Data) {
  const speakBtn = document.getElementById('speakBtn');
  
  const audio = new Audio('data:audio/mpeg;base64,' + base64Data);
  
  audio.onended = () => {
    speakBtn.disabled = false;
    speakBtn.textContent = '🔊';
  };

  audio.onerror = () => {
    speakBtn.disabled = false;
    speakBtn.textContent = '🔊';
    alert('Error playing audio');
  };

  audio.play();
  speakBtn.textContent = '⏸️'; // Show playing state
}

/**
 * Navigation between views
 */
function switchView(viewName) {
  // Update nav buttons
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  document.querySelector(`[data-view="${viewName}"]`).classList.add('active');

  // Update content views
  document.querySelectorAll('[data-view-content]').forEach(view => {
    view.classList.remove('active');
    view.style.display = 'none';
  });
  const targetView = document.querySelector(`[data-view-content="${viewName}"]`);
  if (targetView) {
    targetView.classList.add('active');
    targetView.style.display = 'flex';
  }

  // Update header
  const titles = {
    chat: 'AI Chat Assistant',
    reminders: 'Reminders',
    characters: 'Character Management'
  };
  document.getElementById('headerTitle').textContent = titles[viewName];

  currentView = viewName;

  // Load data for specific views
  if (viewName === 'reminders') {
    loadReminders();
    loadCharacterDropdown();
  } else if (viewName === 'characters') {
    loadCharacters();
  }
}

/**
 * Worklog Management
 */
async function addWorklogEntry() {
  const task = document.getElementById('worklogTask').value;
  const notes = document.getElementById('worklogNotes').value;
  const category = document.getElementById('worklogCategory').value;

  if (!task) {
    alert('Please enter a task title');
    return;
  }

  const result = await window.electronAPI.worklogAdd({ task, notes, category });

  if (result.success) {
    document.getElementById('worklogTask').value = '';
    document.getElementById('worklogNotes').value = '';
    loadWorklog();
  } else {
    alert('Error adding worklog entry: ' + result.error);
  }
}

async function loadWorklog() {
  const result = await window.electronAPI.worklogGet({});
  
  if (result.success) {
    const entriesDiv = document.getElementById('worklogEntries');
    entriesDiv.innerHTML = '';

    if (result.data.length === 0) {
      entriesDiv.innerHTML = '<p style="color: #718096; text-align: center;">No worklog entries yet</p>';
      return;
    }

    result.data.forEach(entry => {
      const entryDiv = document.createElement('div');
      entryDiv.className = 'worklog-entry' + (entry.completed ? ' completed' : '');
      
      const date = new Date(entry.timestamp).toLocaleString();
      
      entryDiv.innerHTML = `
        <div class="worklog-entry-content">
          <h3>${entry.task}</h3>
          <p>${entry.notes}</p>
          <small>${entry.category} • ${date}</small>
        </div>
        <button class="btn btn-danger" onclick="deleteWorklog('${entry.id}')">Delete</button>
      `;
      
      entriesDiv.appendChild(entryDiv);
    });
  }
}

async function deleteWorklog(id) {
  if (!confirm('Delete this worklog entry?')) return;
  
  await window.electronAPI.worklogDelete(id);
  loadWorklog();
}

/**
 * Cache Management
 */
async function updateCacheInfo() {
  const result = await window.electronAPI.cacheStats();
  
  if (result.success) {
    document.getElementById('cacheInfo').textContent = 
      `Cache: ${result.data.totalEntries} entries`;
  }
}

async function loadCacheStats() {
  const result = await window.electronAPI.cacheStats();
  
  if (result.success) {
    const stats = result.data;
    const statsDiv = document.getElementById('cacheStats');
    
    statsDiv.innerHTML = `
      <p><strong>Total Entries:</strong> ${stats.totalEntries}</p>
      <p><strong>Total Cache Hits:</strong> ${stats.totalHits}</p>
      <p><strong>Cache Size:</strong> ${(stats.cacheSize / 1024).toFixed(2)} KB</p>
    `;
  }
}

async function clearCache() {
  if (!confirm('Clear all cached AI responses?')) return;
  
  await window.electronAPI.cacheClear();
  updateCacheInfo();
  loadCacheStats();
  alert('Cache cleared successfully');
}

/**
 * Water Reminder Toggle
 */
function toggleWaterReminder() {
  const toggle = document.getElementById('waterReminderToggle');
  const isActive = toggle.classList.contains('active');
  
  if (isActive) {
    window.electronAPI.waterReminderStop();
    toggle.classList.remove('active');
  } else {
    window.electronAPI.waterReminderStart();
    toggle.classList.add('active');
  }
}

/**
 * API Key Management
 */
async function loadApiKeys() {
  const result = await window.electronAPI.configGet();
  if (result.success && result.data) {
    document.getElementById('groqApiKey').value = result.data.groqApiKey || '';
    document.getElementById('elevenlabsApiKey').value = result.data.elevenlabsApiKey || '';
    document.getElementById('elevenlabsVoiceId').value = result.data.elevenlabsVoiceId || '';
  }
}

async function saveApiKeys() {
  const groqApiKey = document.getElementById('groqApiKey').value.trim();
  const elevenlabsApiKey = document.getElementById('elevenlabsApiKey').value.trim();
  const elevenlabsVoiceId = document.getElementById('elevenlabsVoiceId').value.trim();
  
  const result = await window.electronAPI.configSave({
    groqApiKey,
    elevenlabsApiKey,
    elevenlabsVoiceId
  });
  
  if (result.success) {
    alert('API keys saved successfully! Restart the app to apply changes.');
  } else {
    alert('Failed to save API keys: ' + result.error);
  }
}

/**
 * Event Listeners
 */
document.addEventListener('DOMContentLoaded', () => {
  // Initialize speech recognition
  initSpeechRecognition();

  // Navigation
  document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      switchView(e.target.dataset.view);
    });
  });

  // Chat controls
  document.getElementById('sendBtn').addEventListener('click', () => {
    const query = document.getElementById('queryInput').value;
    sendQuery(query);
  });

  document.getElementById('queryInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const query = e.target.value;
      sendQuery(query);
    }
  });

  document.getElementById('voiceBtn').addEventListener('click', startVoiceInput);
  document.getElementById('speakBtn').addEventListener('click', speakResponse);

  // Settings & Cache
  const waterToggle = document.getElementById('waterReminderToggle');
  if (waterToggle) waterToggle.addEventListener('click', toggleWaterReminder);
  document.getElementById('clearCacheBtn').addEventListener('click', clearCache);
  const saveApiBtn = document.getElementById('saveApiKeysBtn');
  if (saveApiBtn) saveApiBtn.addEventListener('click', saveApiKeys);
  
  // Add Reminder Modal
  const openReminderModalBtn = document.getElementById('openAddReminderModal');
  const cancelReminderBtn = document.getElementById('cancelReminderBtn');
  const reminderModal = document.getElementById('addReminderModal');
  const reminderForm = document.getElementById('reminderForm');
  
  if (openReminderModalBtn) {
    openReminderModalBtn.addEventListener('click', () => {
      reminderModal.classList.add('show');
      loadCharacterDropdown();
    });
  }
  
  if (cancelReminderBtn) {
    cancelReminderBtn.addEventListener('click', () => {
      reminderModal.classList.remove('show');
      reminderForm.reset();
    });
  }
  
  if (reminderForm) {
    reminderForm.addEventListener('submit', addReminder);
  }
  
  // Reminder video file upload
  const reminderVideoFile = document.getElementById('reminderVideoFile');
  const reminderVideoBtn = document.getElementById('reminderVideoBtn');
  const reminderVideoName = document.getElementById('reminderVideoName');
  
  if (reminderVideoFile) {
    reminderVideoFile.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        reminderVideoName.textContent = '📹 ' + e.target.files[0].name;
        reminderVideoBtn.textContent = '✅ ' + e.target.files[0].name;
        // Disable character selection and clear it when custom video is uploaded
        const characterSelect = document.getElementById('reminderCharacter');
        characterSelect.value = '';
        characterSelect.disabled = true;
      } else {
        reminderVideoName.textContent = '';
        reminderVideoBtn.textContent = '📹 Upload Video File';
        document.getElementById('reminderCharacter').disabled = false;
      }
    });
  }
  
  // Edit Reminder Modal
  const cancelEditReminderBtn = document.getElementById('cancelEditReminderBtn');
  const editReminderModal = document.getElementById('editReminderModal');
  const editReminderForm = document.getElementById('editReminderForm');
  
  if (cancelEditReminderBtn) {
    cancelEditReminderBtn.addEventListener('click', () => {
      editReminderModal.classList.remove('show');
    });
  }
  
  if (editReminderForm) {
    editReminderForm.addEventListener('submit', updateReminder);
  }
  
  // Edit reminder video file upload
  const editReminderVideoFile = document.getElementById('editReminderVideoFile');
  const editReminderVideoBtn = document.getElementById('editReminderVideoBtn');
  const editReminderVideoName = document.getElementById('editReminderVideoName');
  
  if (editReminderVideoFile) {
    editReminderVideoFile.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        editReminderVideoName.textContent = '📹 ' + e.target.files[0].name;
        editReminderVideoBtn.textContent = '✅ ' + e.target.files[0].name;
        // Disable character selection and clear it when custom video is uploaded
        const characterSelect = document.getElementById('editReminderCharacter');
        characterSelect.value = '';
        characterSelect.disabled = true;
      } else {
        editReminderVideoName.textContent = '';
        editReminderVideoBtn.textContent = '📹 Upload Video File';
        document.getElementById('editReminderCharacter').disabled = false;
      }
    });
  }
  
  // Character Modal
  const openCharacterModalBtn = document.getElementById('openAddCharacterModal');
  const cancelCharacterBtn = document.getElementById('cancelCharacterBtn');
  const characterModal = document.getElementById('characterModal');
  const characterForm = document.getElementById('characterForm');
  
  if (openCharacterModalBtn) {
    openCharacterModalBtn.addEventListener('click', () => {
      // Reset to add mode
      document.getElementById('editCharacterId').value = '';
      document.getElementById('characterModalTitle').textContent = '⚡ ADD CHARACTER';
      document.getElementById('submitCharacterBtn').textContent = 'ADD CHARACTER';
      characterForm.reset();
      document.getElementById('characterVideoName').textContent = '';
      characterModal.classList.add('show');
    });
  }
  
  if (cancelCharacterBtn) {
    cancelCharacterBtn.addEventListener('click', () => {
      characterModal.classList.remove('show');
      characterForm.reset();
    });
  }
  
  if (characterForm) {
    characterForm.addEventListener('submit', addCharacter);
  }
  
  // Character video file upload
  const characterVideoFile = document.getElementById('characterVideoFile');
  const characterVideoBtn = document.getElementById('characterVideoBtn');
  const characterVideoName = document.getElementById('characterVideoName');
  
  if (characterVideoFile) {
    characterVideoFile.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        characterVideoName.textContent = '📹 ' + e.target.files[0].name;
        characterVideoBtn.textContent = '✅ ' + e.target.files[0].name;
      } else {
        characterVideoName.textContent = '';
        characterVideoBtn.textContent = '📹 Upload Video File';
      }
    });
  }
  
  // Close modals when clicking outside
  [reminderModal, editReminderModal, characterModal].forEach(modal => {
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('show');
        }
      });
    }
  });

  // Load initial cache info
  updateCacheInfo();
  
  // Listen for reminder notifications
  window.electronAPI.onReminderShow((data) => {
    showHolographicReminder(data);
  });
});

/**
 * Character Management UI Logic
 */
async function loadCharacters() {
  const result = await window.electronAPI.characterGetAll();
  const list = document.getElementById('charactersList');
  list.innerHTML = '';
  
  if (!result.success || result.data.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🧑‍🚀</div>
        <div class="empty-state-title">NO CHARACTERS YET</div>
        <div class="empty-state-text">Add your first character using the button above</div>
      </div>
    `;
    return;
  }
  
  result.data.forEach(char => {
    const card = document.createElement('div');
    card.className = 'character-card';
    card.innerHTML = `
      <video class="character-video-preview" src="${char.video}" muted loop></video>
      <div class="character-card-content">
        <div class="character-card-title">${char.name}</div>
        <div class="character-card-info">📹 ${char.video.split('/').pop()}</div>
        ${char.voiceId ? `<div class="character-card-info">🎤 ${char.voiceId}</div>` : '<div class="character-card-info" style="color:rgba(224,230,255,0.4);">🎤 No voice ID</div>'}
        <div class="character-card-actions">
          <button class="btn btn-secondary" onclick="editCharacter('${char.id}')">✏️ EDIT</button>
          <button class="btn btn-danger" onclick="deleteCharacter('${char.id}')">🗑️ DELETE</button>
        </div>
      </div>
    `;
    
    // Play video preview on hover
    const video = card.querySelector('video');
    card.addEventListener('mouseenter', () => video.play());
    card.addEventListener('mouseleave', () => {
      video.pause();
      video.currentTime = 0;
    });
    
    list.appendChild(card);
  });
}

async function editCharacter(id) {
  const result = await window.electronAPI.characterGetAll();
  if (!result.success) return;
  
  const char = result.data.find(c => c.id === id);
  if (!char) return;
  
  // Set form to edit mode
  document.getElementById('editCharacterId').value = char.id;
  document.getElementById('characterName').value = char.name;
  document.getElementById('characterVoiceId').value = char.voiceId || '';
  document.getElementById('characterVideoName').textContent = char.video.split('/').pop();
  document.getElementById('characterModalTitle').textContent = '⚡ EDIT CHARACTER';
  document.getElementById('submitCharacterBtn').textContent = 'UPDATE CHARACTER';
  
  // Show modal
  document.getElementById('characterModal').classList.add('show');
}

async function addCharacter(event) {
  event.preventDefault();
  
  const editId = document.getElementById('editCharacterId').value;
  const name = document.getElementById('characterName').value.trim();
  const voiceId = document.getElementById('characterVoiceId').value.trim();
  const videoFile = document.getElementById('characterVideoFile').files[0];
  
  if (!name) {
    alert('Please enter a character name.');
    return;
  }
  
  let videoPath;
  
  // If editing and no new file, keep existing path
  if (editId && !videoFile) {
    const result = await window.electronAPI.characterGetAll();
    const existing = result.data.find(c => c.id === editId);
    videoPath = existing.video;
  } else if (videoFile) {
    // Upload new video
    const arrayBuffer = await videoFile.arrayBuffer();
    const uploadResult = await window.electronAPI.uploadVideo(arrayBuffer, videoFile.name);
    if (!uploadResult.success) {
      alert('Failed to upload video: ' + uploadResult.error);
      return;
    }
    videoPath = uploadResult.path;
  } else {
    alert('Please select a video file.');
    return;
  }
  
  let result;
  if (editId) {
    // Update existing
    result = await window.electronAPI.characterUpdate(editId, { name, video: videoPath, voiceId });
  } else {
    // Add new
    result = await window.electronAPI.characterAdd({ name, video: videoPath, voiceId });
  }
  
  if (result.success) {
    document.getElementById('characterModal').classList.remove('show');
    document.getElementById('characterForm').reset();
    document.getElementById('editCharacterId').value = '';
    document.getElementById('characterVideoName').textContent = '';
    loadCharacters();
  } else {
    alert('Failed to save character: ' + result.error);
  }
}

async function deleteCharacter(id) {
  if (!confirm('Delete this character?')) return;
  const result = await window.electronAPI.characterDelete(id);
  if (result.success) {
    loadCharacters();
  } else {
    alert('Failed to delete character: ' + result.error);
  }
}

/**
 * Load characters into reminder form dropdown
 */
async function loadCharacterDropdown() {
  const result = await window.electronAPI.characterGetAll();
  const selects = [
    document.getElementById('reminderCharacter'),
    document.getElementById('editReminderCharacter')
  ];
  
  selects.forEach(select => {
    if (!select) return;
    
    select.innerHTML = '<option value="">Select character (optional)</option>';
    
    if (result.success && result.data.length > 0) {
      result.data.forEach(char => {
        const option = document.createElement('option');
        option.value = char.id;
        option.textContent = char.name;
        select.appendChild(option);
      });
    }
  });
}

/**
 * Load and display all reminders
 */
async function loadReminders() {
  const result = await window.electronAPI.reminderGetAll();
  
  if (!result.success) {
    console.error('Failed to load reminders:', result.error);
    return;
  }
  
  const remindersList = document.getElementById('remindersList');
  remindersList.innerHTML = '';
  
  if (result.data.length === 0) {
    remindersList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔔</div>
        <div class="empty-state-title">NO REMINDERS SET</div>
        <div class="empty-state-text">Click "ADD REMINDER" to create your first reminder</div>
      </div>
    `;
    return;
  }
  
  result.data.forEach(reminder => {
    const reminderCard = document.createElement('div');
    reminderCard.style.cssText = 'background:linear-gradient(135deg, rgba(15, 20, 50, 0.8), rgba(20, 30, 60, 0.6)); border:2px solid rgba(0, 212, 255, 0.3); padding:24px; transition:all 0.3s; clip-path:polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px)); backdrop-filter:blur(10px); overflow:visible;';
    reminderCard.onmouseenter = () => {
      reminderCard.style.borderColor = '#00d4ff';
      reminderCard.style.boxShadow = '0 0 25px rgba(0, 212, 255, 0.4)';
      reminderCard.style.transform = 'translateY(-2px)';
    };
    reminderCard.onmouseleave = () => {
      reminderCard.style.borderColor = 'rgba(0, 212, 255, 0.3)';
      reminderCard.style.boxShadow = 'none';
      reminderCard.style.transform = 'translateY(0)';
    };
    
    // Format days
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const daysText = reminder.days && reminder.days.length > 0 
      ? reminder.days.map(d => dayNames[d]).join(', ')
      : 'All days';
    
    // Format time range
    const timeText = reminder.startTime || reminder.endTime
      ? `${reminder.startTime || '00:00'} - ${reminder.endTime || '23:59'}`
      : 'All day';
    
    reminderCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:20px;">
        <div style="flex:1; min-width:0;">
          <div style="font-family:'Orbitron', sans-serif; font-size:18px; font-weight:700; color:#00d4ff; margin-bottom:12px; text-shadow:0 0 10px rgba(0,212,255,0.5);">${reminder.message}</div>
          <div style="display:flex; flex-wrap:wrap; gap:10px; font-size:13px; font-family:'Rajdhani', sans-serif; color:rgba(224,230,255,0.8);">
            <span style="background:rgba(0,212,255,0.1); padding:6px 12px; border:1px solid rgba(0,212,255,0.3); clip-path:polygon(0 0, calc(100% - 4px) 0, 100% 4px, 100% 100%, 4px 100%, 0 calc(100% - 4px));">⏱️ Every ${reminder.frequency}m</span>
            <span style="background:rgba(0,212,255,0.1); padding:6px 12px; border:1px solid rgba(0,212,255,0.3); clip-path:polygon(0 0, calc(100% - 4px) 0, 100% 4px, 100% 100%, 4px 100%, 0 calc(100% - 4px));">📅 ${daysText}</span>
            <span style="background:rgba(0,212,255,0.1); padding:6px 12px; border:1px solid rgba(0,212,255,0.3); clip-path:polygon(0 0, calc(100% - 4px) 0, 100% 4px, 100% 100%, 4px 100%, 0 calc(100% - 4px));">🕐 ${timeText}</span>
            ${reminder.lastTriggered ? '<span style="background:rgba(0,212,255,0.1); padding:6px 12px; border:1px solid rgba(0,212,255,0.3); clip-path:polygon(0 0, calc(100% - 4px) 0, 100% 4px, 100% 100%, 4px 100%, 0 calc(100% - 4px));">Last: ' + new Date(reminder.lastTriggered).toLocaleTimeString() + '</span>' : ''}
          </div>
        </div>
        <div style="display:flex; gap:10px; align-items:center; flex-shrink:0; margin-right:-16px; position:relative; z-index:10;">
          <button class="btn btn-secondary btn-edit-reminder" data-reminder-id="${reminder.id}" style="padding:8px 16px; font-size:12px; position:relative; z-index:10;">✏️ EDIT</button>
          <button class="btn btn-secondary btn-preview-reminder" data-reminder-id="${reminder.id}" style="padding:8px 16px; font-size:12px; position:relative; z-index:10;">👁️ PREVIEW</button>
          <button class="btn btn-danger btn-delete-reminder" data-reminder-id="${reminder.id}" style="padding:8px 16px; font-size:12px; position:relative; z-index:10;">🗑️</button>
        </div>
      </div>
    `;
    
    // Store reminder data in the card for later retrieval
    reminderCard.dataset.reminderId = reminder.id;
    reminderCard.dataset.reminderMessage = reminder.message;
    
    remindersList.appendChild(reminderCard);
  });
  
  // Use event delegation for all reminder buttons
  remindersList.removeEventListener('click', handleReminderButtonClick);
  remindersList.addEventListener('click', handleReminderButtonClick);
}

/**
 * Handle reminder button clicks using event delegation
 */
function handleReminderButtonClick(event) {
  const target = event.target.closest('button');
  if (!target) return;
  
  // Get the reminder card to access stored data
  const card = target.closest('[data-reminder-id]');
  if (!card) return;
  
  const id = card.dataset.reminderId;
  const message = card.dataset.reminderMessage;
  
  if (target.classList.contains('btn-edit-reminder')) {
    editReminder(id);
  } else if (target.classList.contains('btn-preview-reminder')) {
    previewReminder(id, message);
  } else if (target.classList.contains('btn-delete-reminder')) {
    deleteReminder(id);
  }
}

/**
 * Add a new reminder
 */
async function addReminder(event) {
  event.preventDefault();
  
  const message = document.getElementById('reminderMessage').value.trim();
  const frequency = parseInt(document.getElementById('reminderFrequency').value);
  const characterId = document.getElementById('reminderCharacter').value;
  const startTime = document.getElementById('reminderStartTime').value;
  const endTime = document.getElementById('reminderEndTime').value;
  const videoFile = document.getElementById('reminderVideoFile').files[0];
  const useVideoAudio = document.getElementById('reminderUseVideoAudio').checked;
  
  // Get selected days
  const days = Array.from(document.querySelectorAll('.reminder-day:checked')).map(cb => parseInt(cb.value));
  
  if (!message) {
    alert('Please enter a reminder message');
    return;
  }
  
  if (!frequency || frequency < 1) {
    alert('Please enter a valid frequency (minimum 1 minute)');
    return;
  }
  
  if (days.length === 0) {
    alert('Please select at least one day');
    return;
  }
  
  let customVideo = '';
  
  // Upload video if provided
  if (videoFile) {
    const arrayBuffer = await videoFile.arrayBuffer();
    const uploadResult = await window.electronAPI.uploadVideo(arrayBuffer, videoFile.name);
    if (!uploadResult.success) {
      alert('Failed to upload video: ' + uploadResult.error);
      return;
    }
    customVideo = uploadResult.path;
  }
  
  const result = await window.electronAPI.reminderAdd({
    message,
    frequency,
    characterId: customVideo ? '' : characterId, // Clear characterId if custom video is provided
    startTime,
    endTime,
    days,
    customVideo,
    useVideoAudio
  });
  
  if (result.success) {
    // Close modal
    document.getElementById('addReminderModal').classList.remove('show');
    
    // Clear form
    document.getElementById('reminderForm').reset();
    document.getElementById('reminderVideoName').textContent = '';
    document.getElementById('reminderCharacter').disabled = false;
    
    // Immediately refresh the list
    await loadReminders();
  } else {
    alert('Failed to add reminder: ' + result.error);
  }
}

async function editReminder(id) {
  const result = await window.electronAPI.reminderGetAll();
  if (!result.success) return;
  
  const reminder = result.data.find(r => r.id === id);
  if (!reminder) return;
  
  // Populate edit form
  document.getElementById('editReminderId').value = reminder.id;
  document.getElementById('editReminderMessage').value = reminder.message;
  document.getElementById('editReminderFrequency').value = reminder.frequency;
  document.getElementById('editReminderCharacter').value = reminder.characterId || '';
  document.getElementById('editReminderStartTime').value = reminder.startTime || '';
  document.getElementById('editReminderEndTime').value = reminder.endTime || '';
  document.getElementById('editReminderUseVideoAudio').checked = reminder.useVideoAudio || false;
  
  // Show existing custom video if present
  if (reminder.customVideo) {
    document.getElementById('editReminderVideoName').textContent = '📹 ' + reminder.customVideo.split('/').pop();
    document.getElementById('editReminderCharacter').disabled = true;
  } else {
    document.getElementById('editReminderVideoName').textContent = '';
    document.getElementById('editReminderCharacter').disabled = false;
  }
  
  // Set days
  document.querySelectorAll('.edit-reminder-day').forEach(cb => {
    cb.checked = reminder.days && reminder.days.includes(parseInt(cb.value));
  });
  
  // Show modal
  document.getElementById('editReminderModal').classList.add('show');
}

async function updateReminder(event) {
  event.preventDefault();
  
  const id = document.getElementById('editReminderId').value;
  const message = document.getElementById('editReminderMessage').value.trim();
  const frequency = parseInt(document.getElementById('editReminderFrequency').value);
  const characterId = document.getElementById('editReminderCharacter').value;
  const startTime = document.getElementById('editReminderStartTime').value;
  const endTime = document.getElementById('editReminderEndTime').value;
  const videoFile = document.getElementById('editReminderVideoFile').files[0];
  const useVideoAudio = document.getElementById('editReminderUseVideoAudio').checked;
  
  // Get selected days
  const days = Array.from(document.querySelectorAll('.edit-reminder-day:checked')).map(cb => parseInt(cb.value));
  
  if (!message) {
    alert('Please enter a reminder message');
    return;
  }
  
  if (!frequency || frequency < 1) {
    alert('Please enter a valid frequency (minimum 1 minute)');
    return;
  }
  
  if (days.length === 0) {
    alert('Please select at least one day');
    return;
  }
  
  const updates = {
    message,
    frequency,
    startTime,
    endTime,
    days,
    useVideoAudio
  };
  
  // Upload new video if provided
  if (videoFile) {
    const arrayBuffer = await videoFile.arrayBuffer();
    const uploadResult = await window.electronAPI.uploadVideo(arrayBuffer, videoFile.name);
    if (!uploadResult.success) {
      alert('Failed to upload video: ' + uploadResult.error);
      return;
    }
    updates.customVideo = uploadResult.path;
    updates.characterId = ''; // Clear characterId when custom video is uploaded
  } else {
    updates.characterId = characterId; // Only set characterId if no new video uploaded
  }
  
  const result = await window.electronAPI.reminderUpdate(id, updates);
  
  if (result.success) {
    // Close modal
    document.getElementById('editReminderModal').classList.remove('show');
    
    // Reset form
    document.getElementById('editReminderForm').reset();
    document.getElementById('editReminderVideoName').textContent = '';
    document.getElementById('editReminderCharacter').disabled = false;
    
    // Refresh list
    await loadReminders();
    
    // Show success message
    alert('✅ Reminder updated successfully!');
  } else {
    alert('Failed to update reminder: ' + result.error);
  }
}

/**
 * Toggle a reminder on/off
 */
async function toggleReminder(id, enabled) {
  const result = await window.electronAPI.reminderUpdate(id, { enabled });
  
  if (result.success) {
    loadReminders();
  } else {
    alert('Failed to update reminder: ' + result.error);
  }
}

/**
 * Delete a reminder
 */
async function deleteReminder(id) {
  if (!confirm('Are you sure you want to delete this reminder?')) {
    return;
  }
  
  const result = await window.electronAPI.reminderDelete(id);
  
  if (result.success) {
    loadReminders();
  } else {
    alert('Failed to delete reminder: ' + result.error);
  }
}

/**
 * Preview a reminder
 */
let currentPreviewId = null;

async function previewReminder(id, message) {
  // If already previewing this reminder, stop it
  if (currentPreviewId === id) {
    window.electronAPI.closeOverlay();
    currentPreviewId = null;
    // Reset button text - find button within card with matching reminder-id
    const cards = document.querySelectorAll(`[data-reminder-id="${id}"]`);
    cards.forEach(card => {
      const btn = card.querySelector('.btn-preview-reminder');
      if (btn) btn.innerHTML = '👁️ PREVIEW';
    });
    return;
  }
  
  const result = await window.electronAPI.reminderGetMedia(id);
  
  if (result.success) {
    // Get reminder data to check useVideoAudio flag
    const remindersResult = await window.electronAPI.reminderGetAll();
    const reminder = remindersResult.data.find(r => r.id === id);
    
    await window.electronAPI.reminderPreview({
      message: message,
      videoPath: result.data.videoPath,
      audioPath: reminder && reminder.useVideoAudio ? null : result.data.audioPath,
      useVideoAudio: reminder ? reminder.useVideoAudio : false
    });
    
    currentPreviewId = id;
    
    // Update button to show STOP
    const cards = document.querySelectorAll(`[data-reminder-id="${id}"]`);
    cards.forEach(card => {
      const btn = card.querySelector('.btn-preview-reminder');
      if (btn) btn.innerHTML = '⏹️ STOP';
    });
    
    // Auto-reset after some time
    setTimeout(() => {
      if (currentPreviewId === id) {
        currentPreviewId = null;
        cards.forEach(card => {
          const btn = card.querySelector('.btn-preview-reminder');
          if (btn) btn.innerHTML = '👁️ PREVIEW';
        });
      }
    }, 30000); // 30 seconds
  } else {
    alert('Failed to load reminder media: ' + result.error);
  }
}

/**
 * Close the overlay window
 */
function closeOverlay() {
  window.electronAPI.closeOverlay();
}

/**
 * Show Holographic Reminder Overlay
 */
async function showHolographicReminder(data) {
  const overlay = document.getElementById('holographicOverlay');
  const video = document.getElementById('holographicVideo');
  const text = document.getElementById('holographicText');
  
  // Set reminder message
  text.textContent = data.message;
  
  // Load video
  video.src = data.videoPath;
  
  // Show overlay
  overlay.classList.add('show');
  
  // Play audio
  try {
    const audioElement = new Audio(data.audioPath);
    audioElement.play();
    
    // Hide overlay when audio ends
    audioElement.onended = () => {
      setTimeout(() => {
        overlay.classList.remove('show');
      }, 1000);
    };
  } catch (error) {
    console.error('Failed to play reminder audio:', error);
    // Hide after 5 seconds if audio fails
    setTimeout(() => {
      overlay.classList.remove('show');
    }, 5000);
  }
}

// Listen for overlay close event (when user clicks on character)
window.electronAPI.onOverlayClosed(() => {
  console.log('Overlay closed by user click');
  if (currentPreviewId) {
    // Reset the preview button
    const cards = document.querySelectorAll(`[data-reminder-id="${currentPreviewId}"]`);
    cards.forEach(card => {
      const btn = card.querySelector('.btn-preview-reminder');
      if (btn) btn.innerHTML = '👁️ PREVIEW';
    });
    currentPreviewId = null;
  }
});
