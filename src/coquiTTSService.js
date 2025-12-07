/**
 * Coqui TTS Service (Local TTS using .pth models)
 * Provides offline text-to-speech using local Coqui models
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class CoquiTTSService {
  constructor() {
    this.loadConfig();
    this.audioCache = path.join(__dirname, '..', 'cache', 'tts-audio');
    
    // Create audio cache directory
    if (!fs.existsSync(this.audioCache)) {
      fs.mkdirSync(this.audioCache, { recursive: true });
    }
  }

  /**
   * Load configuration from environment variables
   */
  loadConfig() {
    this.modelPath = process.env.COQUI_MODEL_PATH || '';
    this.configPath = process.env.COQUI_CONFIG_PATH || '';
    this.speakerWav = process.env.COQUI_SPEAKER_WAV || '';

    if (!this.modelPath) {
      console.warn('⚠️  COQUI_MODEL_PATH not set. Coqui TTS will not work.');
    } else if (fs.existsSync(this.modelPath)) {
      console.log('✓ Coqui TTS model found:', this.modelPath);
    } else {
      console.warn('⚠️  Coqui model file not found:', this.modelPath);
    }
  }

  /**
   * Synthesize speech using Coqui TTS Python library
   * @param {string} text - Text to convert to speech
   * @returns {Promise<Buffer>} - Audio buffer (WAV)
   */
  async synthesize(text) {
    try {
      if (!this.modelPath || !fs.existsSync(this.modelPath)) {
        throw new Error('Coqui TTS model not configured or file not found. Please set COQUI_MODEL_PATH in .env file.');
      }

      // Generate unique filename for this text
      const hash = crypto.createHash('md5').update(text).digest('hex');
      const outputFile = path.join(this.audioCache, `${hash}.wav`);

      // Check if we already have this audio cached (INSTANT REPLAY)
      if (fs.existsSync(outputFile)) {
        console.log('✓ Using cached Coqui audio (instant!)');
        const audioData = fs.readFileSync(outputFile);
        return audioData.toString('base64');
      }

      console.log('Generating speech with Coqui TTS (first time may take 5-15s)...');
      const startTime = Date.now();

      // Use Python to run Coqui TTS
      await this.runCoquiTTS(text, outputFile);

      // Read the generated audio file
      if (fs.existsSync(outputFile)) {
        const audioData = fs.readFileSync(outputFile);
        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        console.log(`✓ Speech generated in ${duration}s (will be instant on replay)`);
        return audioData.toString('base64');
      } else {
        throw new Error('Coqui TTS did not generate audio file');
      }

    } catch (error) {
      console.error('Coqui TTS Error:', error.message);
      throw new Error(`Coqui TTS failed: ${error.message}`);
    }
  }

  /**
   * Run Coqui TTS Python script
   * @param {string} text - Text to synthesize
   * @param {string} outputFile - Output WAV file path
   * @returns {Promise<void>}
   */
  runCoquiTTS(text, outputFile) {
    return new Promise((resolve, reject) => {
      // --- START: Logic to handle single file or directory for speaker WAV ---
      let speakerWavs = [];
      const speakerPath = this.speakerWav;

      if (fs.existsSync(speakerPath)) {
        const stats = fs.statSync(speakerPath);
        if (stats.isDirectory()) {
          // It's a directory, find all .wav files
          console.log(`Scanning directory for speaker files: ${speakerPath}`);
          speakerWavs = fs.readdirSync(speakerPath)
            .filter(file => file.toLowerCase().endsWith('.wav'))
            .map(file => path.join(speakerPath, file));
        } else if (stats.isFile()) {
          // It's a single file
          speakerWavs = [speakerPath];
        }
      }

      if (speakerWavs.length === 0) {
        return reject(new Error(`No speaker WAV files found at path: ${speakerPath}. Please check COQUI_SPEAKER_WAV in your .env file.`));
      }

      // Format the list of paths for the Python script
      // Use only 2 speaker WAV files for cloning
      const limitedSpeakerWavList = speakerWavs.slice(0, 2).map(p => p.replace(/\\/g, '/'));
      const pythonSpeakerWavList = JSON.stringify(limitedSpeakerWavList);
      // --- END: Logic for speaker WAV ---

      // Create a Python script to run TTS
      const pythonScript = `
# -*- coding: utf-8 -*-
import sys
print('DEBUG: Starting script', flush=True)
import os
print('DEBUG: Imported os', flush=True)
import json
print('DEBUG: Imported json', flush=True)
import time
print('DEBUG: Imported time', flush=True)

# Fix Windows encoding issues
sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')
print('DEBUG: Set stdout/stderr encoding', flush=True)

import random
print('DEBUG: Imported random', flush=True)

# Set environment to prevent TTS from trying to download models
os.environ['COQUI_TOS_AGREED'] = '1'
print('DEBUG: Set COQUI_TOS_AGREED', flush=True)

def progress_bar(step, total, prefix=''):
    bar_len = 40
    filled_len = int(round(bar_len * step / float(total)))
    bar = '=' * filled_len + '-' * (bar_len - filled_len)
    print(f'{prefix} [{bar}] {step}/{total}', flush=True)

try:
    print('DEBUG: Entering main try block', flush=True)
    # Use the list of speaker WAV files
    speaker_wav_list = ${pythonSpeakerWavList}
    print(f'DEBUG: Speaker wav list: {speaker_wav_list}', flush=True)
    print('=' * 60)
    print('VOICE CLONING WITH XTTS v2')
    print('=' * 60)
    print(f'Found {len(speaker_wav_list)} speaker voice file(s)')
    num_files = min(2, len(speaker_wav_list))
    selected_files = random.sample(speaker_wav_list, num_files) if len(speaker_wav_list) > 1 else speaker_wav_list
    print(f'Using {len(selected_files)} reference file(s) for cloning:')
    for f in selected_files:
        print(f'  - {os.path.basename(f)}')
    print()
    print('Step 1/4: Loading XTTS v2 model...')
    progress_bar(1, 4, 'Progress')
    sys.stdout.flush()
    
    # Import TTS only when needed to avoid hanging on startup
    print('DEBUG: Importing TTS.api', flush=True)
    from TTS.api import TTS
    print('DEBUG: TTS.api imported successfully', flush=True)
    
    print('DEBUG: About to instantiate TTS model', flush=True)
    tts = TTS(model_path="D:/code/MT/tts_models/tts/tts_models--multilingual--multi-dataset--xtts_v2", config_path="D:/code/MT/tts_models/tts/tts_models--multilingual--multi-dataset--xtts_v2/config.json", gpu=False)
    print('SUCCESS: Model loaded!')
    print()
    print('Step 2/4: Analyzing speaker voice(s)...')
    progress_bar(2, 4, 'Progress')
    sys.stdout.flush()
    text = """${text.replace(/"/g, '\\"')}"""
    output_path = "${outputFile.replace(/\\/g, '/')}"
    print('Step 3/4: Cloning voice and generating speech...')
    print(f"Text: '{text[:50]}{'...' if len(text) > 50 else ''}'")
    print('This may take 15-30 seconds on CPU...')
    progress_bar(3, 4, 'Progress')
    sys.stdout.flush()
    print('DEBUG: About to call tts_to_file', flush=True)
    speaker_file = selected_files[0]
    tts.tts_to_file(
        text=text,
        file_path=output_path,
        speaker_wav=speaker_file,
        language="en",
        split_sentences=True
    )
    print('Step 4/4: Audio generated successfully!')
    print(f'Saved to: {output_path}')
    print('=' * 60)
    print('Voice cloning complete! Replay will be instant.')
    print('=' * 60)
    progress_bar(4, 4, 'Progress')
    sys.stdout.flush()
    print('SUCCESS')
except Exception as e:
    print(f"ERROR: {str(e)}", file=sys.stderr)
    import traceback
    traceback.print_exc(file=sys.stderr)
    sys.exit(1)
`;

      const scriptPath = path.join(this.audioCache, 'tts_temp.py');
      fs.writeFileSync(scriptPath, pythonScript);

      const ttsModelsPath = path.join(__dirname, '..', 'tts_models');
      if (!fs.existsSync(ttsModelsPath)) {
        fs.mkdirSync(ttsModelsPath, { recursive: true });
        console.log(`Created TTS models directory at: ${ttsModelsPath}`);
      }

      // Run Python script with timeout
      const python = spawn('python', ['-u', scriptPath], {
        env: {
          ...process.env,
          'COQUI_TOS_AGREED': '1',
          'TTS_HOME': ttsModelsPath,
          'PYTHONUNBUFFERED': '1',
          'PYTHONIOENCODING': 'utf-8'
        },
        windowsHide: false,
        stdio: ['pipe', 'pipe', 'pipe']
      });

      // Kill process after 300 seconds if still running (first load can be slow)
      const timeout = setTimeout(() => {
        console.error('TTS process timeout - killing process');
        python.kill();
      }, 300000); // 5 minutes

      let stdout = '';
      let stderr = '';

      python.stdout.on('data', (data) => {
        const output = data.toString();
        stdout += output;
        console.log('[Coqui TTS]', output.trim());
      });

      python.stderr.on('data', (data) => {
        const output = data.toString();
        stderr += output;
        console.error('[Coqui TTS stderr]', output.trim());
      });

      python.on('close', (code) => {
        clearTimeout(timeout);
        
        console.log(`TTS process exited with code: ${code}`);
        console.log('Last stdout:', stdout.slice(-500));
        console.log('Last stderr:', stderr.slice(-500));

        if (code === 0 && stdout.includes('SUCCESS')) {
          resolve();
        } else {
          reject(new Error('Python TTS script failed'));
        }
      });

      python.on('error', (error) => {
        clearTimeout(timeout);
        reject(error);
      });
    });
  }
}

module.exports = CoquiTTSService;
