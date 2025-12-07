/**
 * AI Service
 * Handles AI API calls with intelligent caching
 * Supports OpenAI-compatible APIs (OpenAI, Groq, etc.)
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

class AIService {
  constructor(cacheManager) {
    this.cache = cacheManager;
    this.loadConfig();
  }

  /**
   * Load configuration from environment variables
   * .env file is loaded by dotenv in main.js
   */
  loadConfig() {
    // Configuration from environment variables
    this.apiKey = process.env.AI_API_KEY || '';
    this.apiUrl = process.env.AI_API_URL || 'https://api.groq.com/openai/v1/chat/completions';
    this.model = process.env.AI_MODEL || 'llama-3.1-8b-instant';

    if (!this.apiKey) {
      console.warn('⚠️  AI_API_KEY not set. Please configure .env file.');
    } else {
      console.log('✓ AI API configured:', this.apiUrl);
    }
  }

  /**
   * Query the AI with caching support
   * First checks cache, then makes API call if needed
   * @param {string} userQuery - The user's question
   * @returns {Promise<string>} - AI response
   */
  async query(userQuery) {
    try {
      // CACHING MECHANISM:
      // Step 1: Check if we have a cached response for this query
      const cachedResponse = this.cache.get(userQuery);
      
      if (cachedResponse) {
        // Return cached response immediately (no API call needed)
        return cachedResponse;
      }

      // Step 2: No cache found - make API call
      console.log('Making API request to AI service...');
      
      if (!this.apiKey) {
        throw new Error('AI API key not configured. Please set AI_API_KEY in .env file.');
      }

      const response = await axios.post(
        this.apiUrl,
        {
          model: this.model,
          messages: [
            {
              role: 'system',
              content: 'You are a helpful AI assistant. Provide clear, concise, and accurate responses.'
            },
            {
              role: 'user',
              content: userQuery
            }
          ],
          temperature: 0.7,
          max_tokens: 1000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000 // 30 second timeout
        }
      );

      // Extract response text
      const aiResponse = response.data.choices[0].message.content;

      // Step 3: Store the response in cache for future use
      this.cache.set(userQuery, aiResponse);

      return aiResponse;

    } catch (error) {
      console.error('AI Service Error:', error.message);
      
      // Handle specific error cases
      if (error.response) {
        // API returned an error response
        throw new Error(`AI API Error: ${error.response.status} - ${error.response.data?.error?.message || 'Unknown error'}`);
      } else if (error.request) {
        // Request was made but no response received
        throw new Error('No response from AI service. Please check your internet connection.');
      } else if (error.code === 'ENOTFOUND') {
        throw new Error('Cannot reach AI service. Please check your network connection.');
      } else {
        throw new Error(`AI request failed: ${error.message}`);
      }
    }
  }

  /**
   * Check if the service is properly configured
   * @returns {boolean}
   */
  isConfigured() {
    return !!this.apiKey;
  }
}

module.exports = AIService;
