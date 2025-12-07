/**
 * Cache Manager
 * Manages local caching of AI responses to reduce API calls
 * Uses a simple file-based JSON cache with hash-based lookup
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class CacheManager {
  constructor() {
    this.cacheDir = path.join(__dirname, '..', 'cache');
    this.cacheFile = path.join(this.cacheDir, 'ai-cache.json');
    this.cache = {};
    this.maxCacheSize = 1000; // Maximum number of cached entries
    
    this.init();
  }

  /**
   * Initialize cache directory and load existing cache
   */
  init() {
    try {
      // Create cache directory if it doesn't exist
      if (!fs.existsSync(this.cacheDir)) {
        fs.mkdirSync(this.cacheDir, { recursive: true });
      }

      // Load existing cache from file
      if (fs.existsSync(this.cacheFile)) {
        const data = fs.readFileSync(this.cacheFile, 'utf-8');
        this.cache = JSON.parse(data);
        console.log(`Cache loaded: ${Object.keys(this.cache).length} entries`);
      } else {
        this.cache = {};
        this.save();
      }
    } catch (error) {
      console.error('Cache initialization error:', error);
      this.cache = {};
    }
  }

  /**
   * Generate a hash key from the query
   * This ensures consistent lookups for identical queries
   * @param {string} query - The user query
   * @returns {string} - Hash key
   */
  generateKey(query) {
    // Normalize query: trim whitespace and convert to lowercase
    const normalized = query.trim().toLowerCase();
    
    // Generate SHA-256 hash
    return crypto
      .createHash('sha256')
      .update(normalized)
      .digest('hex');
  }

  /**
   * Get cached response for a query
   * @param {string} query - The user query
   * @returns {object|null} - Cached response or null if not found
   */
  get(query) {
    const key = this.generateKey(query);
    
    if (this.cache[key]) {
      const entry = this.cache[key];
      
      // Update access time and hit count
      entry.lastAccessed = Date.now();
      entry.hits = (entry.hits || 0) + 1;
      
      // Save updated cache asynchronously
      this.save();
      
      console.log(`Cache HIT for query: "${query.substring(0, 50)}..."`);
      return entry.response;
    }
    
    console.log(`Cache MISS for query: "${query.substring(0, 50)}..."`);
    return null;
  }

  /**
   * Store a response in the cache
   * @param {string} query - The user query
   * @param {object} response - The AI response to cache
   */
  set(query, response) {
    const key = this.generateKey(query);
    
    // Check if cache is full and remove oldest entries
    if (Object.keys(this.cache).length >= this.maxCacheSize) {
      this.evictOldest();
    }
    
    this.cache[key] = {
      query: query.trim(), // Store original query for reference
      response: response,
      created: Date.now(),
      lastAccessed: Date.now(),
      hits: 0
    };
    
    console.log(`Cached response for: "${query.substring(0, 50)}..."`);
    this.save();
  }

  /**
   * Evict oldest cache entries when cache is full
   * Uses LRU (Least Recently Used) strategy
   */
  evictOldest() {
    const entries = Object.entries(this.cache);
    
    // Sort by last accessed time (oldest first)
    entries.sort((a, b) => a[1].lastAccessed - b[1].lastAccessed);
    
    // Remove oldest 10% of entries
    const toRemove = Math.floor(this.maxCacheSize * 0.1);
    for (let i = 0; i < toRemove && i < entries.length; i++) {
      delete this.cache[entries[i][0]];
    }
    
    console.log(`Evicted ${toRemove} old cache entries`);
  }

  /**
   * Save cache to disk asynchronously
   */
  save() {
    try {
      fs.writeFileSync(this.cacheFile, JSON.stringify(this.cache, null, 2));
    } catch (error) {
      console.error('Error saving cache:', error);
    }
  }

  /**
   * Get cache statistics
   * @returns {object} - Cache stats
   */
  getStats() {
    const entries = Object.values(this.cache);
    const totalHits = entries.reduce((sum, entry) => sum + (entry.hits || 0), 0);
    
    return {
      totalEntries: entries.length,
      totalHits: totalHits,
      cacheSize: JSON.stringify(this.cache).length,
      oldestEntry: entries.length > 0 ? 
        Math.min(...entries.map(e => e.created)) : null,
      newestEntry: entries.length > 0 ? 
        Math.max(...entries.map(e => e.created)) : null
    };
  }

  /**
   * Clear all cached entries
   */
  clear() {
    this.cache = {};
    this.save();
    console.log('Cache cleared');
  }
}

module.exports = CacheManager;
