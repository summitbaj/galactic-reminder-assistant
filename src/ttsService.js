/**
 * Text-to-Speech Service
 * Supports both ElevenLabs (cloud) and Coqui TTS (local)
 * Provider is selected via TTS_PROVIDER environment variable
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');
const CoquiTTSService = require('./coquiTTSService');

class TTSService {
  constructor() {
    this.loadConfig();
    
    // Initialize Coqui TTS if selected
    if (this.provider === 'coqui') {
      this.coquiTTS = new CoquiTTSService();
    }
  }

  /**
   * Load configuration from environment variables
   */
  loadConfig() {
    // Choose TTS provider (default: elevenlabs)
    this.provider = (process.env.TTS_PROVIDER || 'elevenlabs').toLowerCase();
    
    // ElevenLabs config
    this.apiKey = process.env.ELEVENLABS_API_KEY || '';
    this.voiceId = process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';

    if (this.provider === 'elevenlabs') {
      if (!this.apiKey) {
        console.warn('⚠️  ELEVENLABS_API_KEY not set. TTS will not work.');
      } else {
        console.log('✓ ElevenLabs TTS configured');
      }
    } else if (this.provider === 'coqui') {
      console.log('✓ Using Coqui TTS (local)');
    } else {
      console.warn(`⚠️  Unknown TTS_PROVIDER: ${this.provider}. Use 'elevenlabs' or 'coqui'`);
    }
  }

  /**
   * Synthesize speech - routes to appropriate provider
   * @param {string} text - Text to convert to speech
   * @returns {Promise<Buffer>} - Audio buffer (base64 encoded)
   */
  async synthesize(text) {
    if (this.provider === 'coqui' && this.coquiTTS) {
      return await this.synthesizeCoqui(text);
    } else {
      return await this.synthesizeElevenLabs(text);
    }
  }

  /**
   * Synthesize speech using Coqui TTS (local)
   * @param {string} text - Text to convert to speech
   * @returns {Promise<string>} - Audio buffer as base64
   */
  async synthesizeCoqui(text) {
    try {
      console.log('Using Coqui TTS (local model)...');
      return await this.coquiTTS.synthesize(text);
    } catch (error) {
      console.error('Coqui TTS Error:', error.message);
      throw error;
    }
  }

  /**
   * Synthesize speech using ElevenLabs API (cloud)
   * @param {string} text - Text to convert to speech
   * @returns {Promise<string>} - Audio buffer as base64
   */
  async synthesizeElevenLabs(text) {
    try {
      if (!this.apiKey) {
        throw new Error('ElevenLabs API key not configured. Please set ELEVENLABS_API_KEY in .env file.');
      }

      console.log('Generating speech with ElevenLabs...');
      console.log('Using voice ID:', this.voiceId);
      console.log('API Key (first 10 chars):', this.apiKey.substring(0, 10) + '...');

      const response = await axios.post(
        `https://api.elevenlabs.io/v1/text-to-speech/${this.voiceId}`,
        {
          text: text,
          model_id: 'eleven_turbo_v2_5',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75
          }
        },
        {
          headers: {
            'Accept': 'audio/mpeg',
            'Content-Type': 'application/json',
            'xi-api-key': this.apiKey
          },
          responseType: 'arraybuffer',
          timeout: 30000
        }
      );

      console.log('Speech generated successfully');
      
      // Return audio buffer as base64 for transmission to renderer
      return Buffer.from(response.data).toString('base64');

    } catch (error) {
      console.error('TTS Error:', error.message);
      
      if (error.response) {
        const errorData = error.response.data ? Buffer.from(error.response.data).toString() : error.response.statusText;
        console.error('ElevenLabs error details:', errorData);
        throw new Error(`ElevenLabs API Error: ${error.response.status} - ${errorData}`);
      } else if (error.request) {
        throw new Error('No response from ElevenLabs. Check your internet connection.');
      } else {
        throw new Error(`TTS failed: ${error.message}`);
      }
    }
  }

  /**
   * Check if the service is properly configured
   * @returns {boolean}
   */
  isConfigured() {
    if (this.provider === 'coqui') {
      return this.coquiTTS && this.coquiTTS.isConfigured();
    } else {
      return !!this.apiKey;
    }
  }

  /**
   * Get current provider name
   * @returns {string}
   */
  getProvider() {
    return this.provider;
  }
}

module.exports = TTSService;
