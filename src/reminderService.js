/**
 * Reminder Service
 * Manages reminders with TTS and lip-sync video generation
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

class ReminderService {
  constructor(ttsService) {
    this.ttsService = ttsService;
    this.remindersFile = path.join(__dirname, '..', 'data', 'reminders.json');
    this.cacheDir = path.join(__dirname, '..', 'cache', 'reminders');
    this.reminders = [];
    this.activeTimers = new Map();
    
    // Create cache directory
    if (!fs.existsSync(this.cacheDir)) {
      fs.mkdirSync(this.cacheDir, { recursive: true });
    }
    
    this.loadReminders();
  }

  /**
   * Load reminders from file
   */
  loadReminders() {
    try {
      if (fs.existsSync(this.remindersFile)) {
        const data = fs.readFileSync(this.remindersFile, 'utf8');
        this.reminders = JSON.parse(data);
        console.log(`✓ Loaded ${this.reminders.length} reminders`);
      } else {
        // Create default water reminder
        this.reminders = [
          {
            id: 'water-reminder',
            message: 'Time to drink water! Stay hydrated.',
            frequency: 30, // minutes
            enabled: true,
            lastTriggered: null
          }
        ];
        this.saveReminders();
      }
    } catch (error) {
      console.error('Failed to load reminders:', error);
      this.reminders = [];
    }
  }

  /**
   * Save reminders to file
   */
  saveReminders() {
    try {
      const dir = path.dirname(this.remindersFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.remindersFile, JSON.stringify(this.reminders, null, 2));
      console.log('✓ Reminders saved');
    } catch (error) {
      console.error('Failed to save reminders:', error);
    }
  }

  /**
   * Add a new reminder
   */
  async addReminder(reminder) {
    const newReminder = {
      id: `reminder-${Date.now()}`,
      message: reminder.message,
      frequency: reminder.frequency || 60, // Default 60 minutes
      enabled: true,
      lastTriggered: null,
      ...reminder
    };
    
    this.reminders.push(newReminder);
    this.saveReminders();
    
    // Pre-generate TTS and video for this reminder
    await this.pregenerateReminderMedia(newReminder);
    
    // Start the timer if enabled
    if (newReminder.enabled) {
      this.scheduleReminder(newReminder);
    }
    
    return newReminder;
  }

  /**
   * Update a reminder
   */
  async updateReminder(id, updates) {
    const index = this.reminders.findIndex(r => r.id === id);
    if (index === -1) {
      throw new Error('Reminder not found');
    }
    
    this.reminders[index] = { ...this.reminders[index], ...updates };
    this.saveReminders();
    
    // If message changed, regenerate media
    if (updates.message) {
      await this.pregenerateReminderMedia(this.reminders[index]);
    }
    
    // Restart timer if enabled/frequency changed
    if (updates.enabled !== undefined || updates.frequency) {
      this.stopReminder(id);
      if (this.reminders[index].enabled) {
        this.scheduleReminder(this.reminders[index]);
      }
    }
    
    return this.reminders[index];
  }

  /**
   * Delete a reminder
   */
  deleteReminder(id) {
    this.stopReminder(id);
    this.reminders = this.reminders.filter(r => r.id !== id);
    this.saveReminders();
    
    // Delete cached files
    const audioPath = this.getReminderAudioPath(id);
    const videoPath = this.getReminderVideoPath(id);
    if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath);
    if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath);
  }

  /**
   * Get all reminders
   */
  getReminders() {
    return this.reminders;
  }

  /**
   * Pre-generate TTS audio and use character/custom video for a reminder
   */
  async pregenerateReminderMedia(reminder) {
    console.log(`Pre-generating media for reminder: ${reminder.id}`);
    
    try {
      // Generate TTS audio with timeout (skip if using video audio)
      const audioPath = this.getReminderAudioPath(reminder.id);
      
      if (reminder.useVideoAudio) {
        console.log('⏭️  Skipping TTS generation (using video audio)');
        // Delete any existing audio file since we'll use video audio
        if (fs.existsSync(audioPath)) {
          fs.unlinkSync(audioPath);
        }
      } else {
        try {
          console.log('Generating TTS audio (with 180s timeout for first load)...');
          const audioPromise = this.ttsService.synthesize(reminder.message);
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('TTS timeout')), 180000)
          );
          
          const audioBase64 = await Promise.race([audioPromise, timeoutPromise]);
          const audioBuffer = Buffer.from(audioBase64, 'base64');
          fs.writeFileSync(audioPath, audioBuffer);
          console.log(`✓ Audio generated: ${path.basename(audioPath)}`);
        } catch (audioError) {
          console.warn(`⚠️  TTS failed (${audioError.message}), using video only`);
          // Delete partial audio file if it exists
          if (fs.existsSync(audioPath)) {
            fs.unlinkSync(audioPath);
          }
        }
      }
      
      // Use character video or custom video directly (no lip-sync generation)
      const videoPath = this.getReminderVideoPath(reminder.id);
      let sourceVideo = null;
      
      // Priority 1: Custom video uploaded for this reminder
      if (reminder.customVideo && fs.existsSync(reminder.customVideo)) {
        sourceVideo = reminder.customVideo;
        console.log(`Using custom video: ${path.basename(sourceVideo)}`);
      }
      // Priority 2: Character's video if character is selected
      else if (reminder.characterId) {
        // Load character data to get video path
        const charactersPath = path.join(__dirname, '..', 'data', 'characters.json');
        if (fs.existsSync(charactersPath)) {
          const charactersData = fs.readFileSync(charactersPath, 'utf8');
          const characters = JSON.parse(charactersData);
          const character = characters.find(c => c.id === reminder.characterId);
          if (character && character.video && fs.existsSync(character.video)) {
            sourceVideo = character.video;
            console.log(`Using character video: ${character.name} - ${path.basename(sourceVideo)}`);
          }
        }
      }
      // Priority 3: Default video
      if (!sourceVideo) {
        sourceVideo = path.join(__dirname, '..', 'assets', 'face', 'pc.mp4');
        console.log(`Using default video: ${path.basename(sourceVideo)}`);
      }
      
      // Store the source video path in the reminder for later use
      reminder.sourceVideoPath = sourceVideo;
      
      // Copy the source video to reminder cache (no lip-sync needed)
      if (fs.existsSync(sourceVideo)) {
        fs.copyFileSync(sourceVideo, videoPath);
        console.log(`✓ Video ready: ${path.basename(videoPath)}`);
      } else {
        console.warn(`⚠️  Source video not found: ${sourceVideo}`);
      }
      
    } catch (error) {
      console.error(`Failed to pre-generate media for ${reminder.id}:`, error);
      // Don't throw - allow reminder to work without media
    }
  }

  /**
   * Generate lip-synced video using Wav2Lip
   */
  async generateLipSyncVideo(reminderId, audioPath) {
    return new Promise((resolve, reject) => {
      const videoPath = this.getReminderVideoPath(reminderId);
      const sourceVideo = path.join(__dirname, '..', 'assets', 'face', 'pc.mp4');
      const audioFile = this.getReminderAudioPath(reminderId);
      
      if (!fs.existsSync(sourceVideo)) {
        console.warn('Source video not found, skipping video generation');
        return resolve();
      }
      
      // Check if audio exists
      if (!fs.existsSync(audioFile)) {
        console.log('⚠️  No audio file, copying source video without lip-sync');
        fs.copyFileSync(sourceVideo, videoPath);
        return resolve();
      }
      
      // Check if Wav2Lip is configured
      const wav2lipPath = process.env.WAV2LIP_PATH;
      const checkpointPath = process.env.WAV2LIP_CHECKPOINT;
      
      if (!wav2lipPath || !checkpointPath) {
        console.log('⚠️  Wav2Lip not configured, using source video');
        console.log('   To enable lip-sync, follow instructions in setup-wav2lip.md');
        fs.copyFileSync(sourceVideo, videoPath);
        return resolve();
      }
      
      if (!fs.existsSync(checkpointPath)) {
        console.warn('⚠️  Wav2Lip checkpoint not found:', checkpointPath);
        fs.copyFileSync(sourceVideo, videoPath);
        return resolve();
      }
      
      console.log('🎬 Generating lip-synced video with Wav2Lip...');
      console.log('   This may take 30-60 seconds on CPU (or 5-10s on GPU)...');
      
      // Run Wav2Lip inference
      const pythonScript = path.join(wav2lipPath, 'inference.py');
      
      const args = [
        pythonScript,
        '--checkpoint_path', checkpointPath,
        '--face', sourceVideo,
        '--audio', audioFile,
        '--outfile', videoPath,
        '--fps', '25',
        '--resize_factor', '1'
      ];
      
      console.log('Running:', 'python', args.join(' '));
      
      const python = spawn('python', args, {
        cwd: wav2lipPath
      });
      
      let stdout = '';
      let stderr = '';
      
      python.stdout.on('data', (data) => {
        const output = data.toString();
        stdout += output;
        console.log('[Wav2Lip]', output.trim());
      });
      
      python.stderr.on('data', (data) => {
        const output = data.toString();
        stderr += output;
        // Wav2Lip prints progress to stderr
        if (output.includes('%') || output.includes('frame')) {
          console.log('[Wav2Lip]', output.trim());
        }
      });
      
      python.on('close', (code) => {
        if (code === 0 && fs.existsSync(videoPath)) {
          console.log('✓ Lip-synced video generated:', path.basename(videoPath));
          resolve();
        } else {
          console.warn('⚠️  Wav2Lip failed, using source video');
          if (!fs.existsSync(videoPath)) {
            fs.copyFileSync(sourceVideo, videoPath);
          }
          resolve();
        }
      });
      
      python.on('error', (error) => {
        console.warn('Wav2Lip error:', error.message);
        fs.copyFileSync(sourceVideo, videoPath);
        resolve();
      });
    });
  }

  /**
   * Schedule a reminder
   */
  scheduleReminder(reminder) {
    // Stop existing timer if any
    this.stopReminder(reminder.id);
    
    const intervalMs = reminder.frequency * 60 * 1000;
    
    const timer = setInterval(() => {
      this.triggerReminder(reminder);
    }, intervalMs);
    
    this.activeTimers.set(reminder.id, timer);
    console.log(`✓ Scheduled reminder: ${reminder.id} (every ${reminder.frequency} min)`);
  }

  /**
   * Stop a reminder timer
   */
  stopReminder(id) {
    if (this.activeTimers.has(id)) {
      clearInterval(this.activeTimers.get(id));
      this.activeTimers.delete(id);
      console.log(`✓ Stopped reminder: ${id}`);
    }
  }

  /**
   * Trigger a reminder (send to UI)
   */
  async triggerReminder(reminder) {
    // Check if reminder should trigger based on time and day constraints
    if (!this.shouldTrigger(reminder)) {
      // Silently skip - don't spam logs
      return null;
    }
    
    reminder.lastTriggered = Date.now();
    this.saveReminders();

    const audioPath = this.getReminderAudioPath(reminder.id);
    const videoPath = this.getReminderVideoPath(reminder.id);

    // If audio is missing, try to regenerate up to 3 times
    let attempts = 0;
    while (!fs.existsSync(audioPath) && attempts < 3) {
      console.log(`Audio file missing for reminder ${reminder.id}, regenerating (attempt ${attempts + 1})...`);
      await this.pregenerateReminderMedia(reminder);
      attempts++;
    }
    if (!fs.existsSync(audioPath)) {
      console.warn(`Failed to generate audio for reminder ${reminder.id} after ${attempts} attempts.`);
    }

    console.log(`🔔 Reminder triggered: ${reminder.message}`);
    
    // This will be handled by IPC to send to renderer
    return {
      id: reminder.id,
      message: reminder.message,
      audioPath,
      videoPath
    };
  }
  
  /**
   * Check if reminder should trigger based on time and day constraints
   */
  shouldTrigger(reminder) {
    const now = new Date();
    
    // Check day of week
    if (reminder.days && reminder.days.length > 0) {
      const currentDay = now.getDay();
      if (!reminder.days.includes(currentDay)) {
        return false;
      }
    }
    
    // Check time range
    if (reminder.startTime || reminder.endTime) {
      const currentTime = now.getHours() * 60 + now.getMinutes();
      
      if (reminder.startTime) {
        const [startHour, startMin] = reminder.startTime.split(':').map(Number);
        const startMinutes = startHour * 60 + startMin;
        if (currentTime < startMinutes) {
          return false;
        }
      }
      
      if (reminder.endTime) {
        const [endHour, endMin] = reminder.endTime.split(':').map(Number);
        const endMinutes = endHour * 60 + endMin;
        if (currentTime > endMinutes) {
          return false;
        }
      }
    }
    
    return true;
  }

  /**
   * Start all enabled reminders
   */
  startAll() {
    this.reminders.forEach(reminder => {
      if (reminder.enabled) {
        this.scheduleReminder(reminder);
      }
    });
  }

  /**
   * Stop all reminders
   */
  stopAll() {
    this.activeTimers.forEach((timer, id) => {
      clearInterval(timer);
    });
    this.activeTimers.clear();
  }

  /**
   * Get audio file path for a reminder
   */
  getReminderAudioPath(reminderId) {
    return path.join(this.cacheDir, `${reminderId}.wav`);
  }

  /**
   * Get video file path for a reminder
   * If useVideoAudio is true, return the source video path to preserve audio
   */
  getReminderVideoPath(reminderId, useSourceWithAudio = false) {
    if (useSourceWithAudio) {
      const reminder = this.reminders.find(r => r.id === reminderId);
      if (reminder && reminder.sourceVideoPath && fs.existsSync(reminder.sourceVideoPath)) {
        return reminder.sourceVideoPath;
      }
    }
    return path.join(this.cacheDir, `${reminderId}.mp4`);
  }

  /**
   * Pre-generate media for all existing reminders
   */
  async pregenerateAllMedia() {
    console.log('Pre-generating media for all reminders...');
    
    for (const reminder of this.reminders) {
      const audioPath = this.getReminderAudioPath(reminder.id);
      const videoPath = this.getReminderVideoPath(reminder.id);
      
      // Only generate if not already cached
      if (!fs.existsSync(audioPath) || !fs.existsSync(videoPath)) {
        try {
          await this.pregenerateReminderMedia(reminder);
        } catch (error) {
          console.error(`Failed to generate media for ${reminder.id}:`, error);
        }
      }
    }
    
    console.log('✓ All reminder media pre-generated');
  }
}

module.exports = ReminderService;
