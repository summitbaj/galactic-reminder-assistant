/**
 * Worklog Manager
 * Records and manages daily work tasks and notes
 */

const fs = require('fs');
const path = require('path');

class WorklogManager {
  constructor() {
    this.worklogFile = path.join(__dirname, '..', 'cache', 'worklog.json');
    this.entries = [];
    this.load();
  }

  /**
   * Load worklog from file
   */
  load() {
    try {
      if (fs.existsSync(this.worklogFile)) {
        const data = fs.readFileSync(this.worklogFile, 'utf-8');
        this.entries = JSON.parse(data);
        console.log(`Worklog loaded: ${this.entries.length} entries`);
      } else {
        this.entries = [];
        this.save();
      }
    } catch (error) {
      console.error('Worklog load error:', error);
      this.entries = [];
    }
  }

  /**
   * Save worklog to file
   */
  save() {
    try {
      // Ensure cache directory exists
      const dir = path.dirname(this.worklogFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(this.worklogFile, JSON.stringify(this.entries, null, 2));
    } catch (error) {
      console.error('Worklog save error:', error);
    }
  }

  /**
   * Add a new worklog entry
   * @param {object} entry - Entry object with task, notes, etc.
   * @returns {object} - Added entry with ID and timestamp
   */
  addEntry(entry) {
    const newEntry = {
      id: Date.now().toString(),
      task: entry.task || '',
      notes: entry.notes || '',
      category: entry.category || 'general',
      timestamp: new Date().toISOString(),
      completed: entry.completed || false
    };

    this.entries.unshift(newEntry); // Add to beginning
    this.save();

    console.log('Worklog entry added:', newEntry.id);
    return newEntry;
  }

  /**
   * Get worklog entries with optional filtering
   * @param {object} filters - Filter options (date, category, completed)
   * @returns {array} - Filtered entries
   */
  getEntries(filters = {}) {
    let filtered = [...this.entries];

    // Filter by date (today, week, month, all)
    if (filters.dateRange && filters.dateRange !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      filtered = filtered.filter(entry => {
        const entryDate = new Date(entry.timestamp);
        
        if (filters.dateRange === 'today') {
          return entryDate >= today;
        } else if (filters.dateRange === 'week') {
          const weekAgo = new Date(today);
          weekAgo.setDate(weekAgo.getDate() - 7);
          return entryDate >= weekAgo;
        } else if (filters.dateRange === 'month') {
          const monthAgo = new Date(today);
          monthAgo.setMonth(monthAgo.getMonth() - 1);
          return entryDate >= monthAgo;
        }
        
        return true;
      });
    }

    // Filter by category
    if (filters.category && filters.category !== 'all') {
      filtered = filtered.filter(entry => entry.category === filters.category);
    }

    // Filter by completion status
    if (filters.completed !== undefined) {
      filtered = filtered.filter(entry => entry.completed === filters.completed);
    }

    return filtered;
  }

  /**
   * Update an entry
   * @param {string} id - Entry ID
   * @param {object} updates - Fields to update
   */
  updateEntry(id, updates) {
    const index = this.entries.findIndex(entry => entry.id === id);
    
    if (index !== -1) {
      this.entries[index] = { ...this.entries[index], ...updates };
      this.save();
      console.log('Worklog entry updated:', id);
    }
  }

  /**
   * Delete an entry
   * @param {string} id - Entry ID to delete
   */
  deleteEntry(id) {
    this.entries = this.entries.filter(entry => entry.id !== id);
    this.save();
    console.log('Worklog entry deleted:', id);
  }

  /**
   * Get statistics
   * @returns {object} - Worklog statistics
   */
  getStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayEntries = this.entries.filter(entry => 
      new Date(entry.timestamp) >= today
    );

    return {
      total: this.entries.length,
      today: todayEntries.length,
      completed: this.entries.filter(e => e.completed).length,
      pending: this.entries.filter(e => !e.completed).length
    };
  }
}

module.exports = WorklogManager;
