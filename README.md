# 🚀 AI Assistant Desktop - Star Wars Edition

A futuristic **Electron-based desktop reminder app** with holographic character overlays, AI chat, and voice features. Built with a stunning Star Wars-inspired UI.

![Star Wars Theme](https://img.shields.io/badge/Theme-Star%20Wars-blue?style=for-the-badge)
![Electron](https://img.shields.io/badge/Electron-28+-9FEAF9?style=for-the-badge&logo=electron)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js)

## ✨ Features

### 🎬 Holographic Character Reminders
- **Custom Video Characters**: Upload your own character videos or use built-in characters
- **Transparent Overlay**: Chroma-key green screen removal for holographic effect
- **Video with Audio**: Use video's original audio or generate TTS separately
- **Scheduled Reminders**: Set reminders with custom frequency, time ranges, and days
- **Preview Mode**: Test reminders before they trigger

### 🤖 AI Chat Assistant
- **Groq API Integration**: Powered by llama-3.3-70b-versatile
- **Voice Input/Output**: Microphone input and text-to-speech responses
- **ElevenLabs TTS**: High-quality voice synthesis
- **Chat History**: Persistent conversation tracking

### 🎨 Star Wars UI Design
- **Futuristic Interface**: Orbitron and Rajdhani fonts
- **Glowing Effects**: Cyan (#00d4ff) accent colors with animated glows
- **Animated Starfield**: Dynamic background with moving stars
- **Angular Design**: Polygon clip-paths for that sci-fi look
- **Responsive Grid**: Character cards with video preview on hover

### ⚡ Advanced Features
- **File Upload System**: Drag-and-drop or browse for character/reminder videos
- **Edit Functionality**: Update characters and reminders on the fly
- **Time & Day Constraints**: Reminders only trigger during specified hours/days
- **Auto-hide Overlay**: Smart overlay management that doesn't block your screen
- **Caching System**: Pre-generated media for instant reminder triggering

## 🚀 Installation

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Setup Steps

1. **Clone or navigate to the project directory:**
   ```powershell
   cd d:\code\MT
   ```

2. **Install dependencies:**
   ```powershell
   npm install
   ```

3. **Configure API keys:**
   
   Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```

   Edit `.env` and add your API keys:
   ```env
   # AI API Configuration (Groq recommended for free tier)
   AI_API_KEY=your_groq_api_key_here
   AI_API_URL=https://api.groq.com/openai/v1/chat/completions
   AI_MODEL=llama-3.1-8b-instant

   # ElevenLabs TTS Configuration
   ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
   ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM

   # Water Reminder Settings (in minutes)
   WATER_REMINDER_INTERVAL=30
   ```

4. **Get Free API Keys:**

   **Groq (Free AI API):**
   - Visit: https://console.groq.com/
   - Sign up for a free account
   - Generate an API key
   - Models available: llama-3.1-8b-instant, mixtral-8x7b-32768, etc.

   **Text-to-Speech Options:**
   
   **Option A: ElevenLabs (Cloud TTS)**
   - Visit: https://elevenlabs.io/
   - Sign up (free tier available)
   - Get your API key from Settings
   - Choose a voice ID
   - Set `TTS_PROVIDER=elevenlabs` in `.env`

   **Option B: Coqui TTS (Local/Offline)**
   - No API key needed - runs locally!
   - Use your own `.pth` model files
   - Set `TTS_PROVIDER=coqui` in `.env`
   - See [COQUI_SETUP.md](COQUI_SETUP.md) for detailed setup
   - Install: `pip install TTS torch`

## 🎮 Usage

### Start the application:

```powershell
npm start
```

Or with developer tools:
```powershell
npm run dev
```

### Using the Application

1. **Chat with AI:**
   - Type your question in the input box
   - Or click the 🎤 microphone button for voice input
   - AI responses are automatically cached for faster retrieval

2. **Voice Features:**
   - Click 🎤 to start voice recognition
   - Speak your question clearly
   - The app will transcribe and send automatically
   - Click 🔊 to hear the AI response read aloud

3. **Manage Worklog:**
   - Navigate to 📝 Worklog tab
   - Add tasks with notes and categories
   - View all your work history
   - Delete entries when needed

4. **Settings:**
   - Toggle water reminders on/off
   - View cache statistics
   - Clear cache to free up space

## 🔧 Technical Details

### Caching Mechanism

The application implements a sophisticated caching system to minimize API calls:

1. **Hash-Based Lookup:**
   - Queries are normalized (trimmed, lowercased)
   - SHA-256 hash generated for consistent key generation
   - Instant lookup without hitting the API

2. **Cache Storage:**
   - File-based JSON storage (`cache/ai-cache.json`)
   - Persists between application restarts
   - Metadata includes: query, response, timestamps, hit count

3. **LRU Eviction:**
   - Maximum 1000 cached entries
   - Automatically removes 10% oldest entries when full
   - Tracks last accessed time for smart eviction

4. **Benefits:**
   - Faster response times for repeated queries
   - Reduced API costs
   - Offline access to previously asked questions

### Architecture

```
┌─────────────────────────────────────┐
│         Electron Main Process       │
│  ┌──────────┐  ┌──────────────┐    │
│  │  Cache   │  │  AI Service  │    │
│  │ Manager  │  │  (with cache)│    │
│  └──────────┘  └──────────────┘    │
│  ┌──────────┐  ┌──────────────┐    │
│  │   TTS    │  │   Worklog    │    │
│  │ Service  │  │   Manager    │    │
│  └──────────┘  └──────────────┘    │
│         IPC Communication           │
└─────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────┐
│      Electron Renderer Process      │
│  ┌──────────────────────────────┐  │
│  │   Web Speech API (Voice)     │  │
│  │   HTML/CSS/JavaScript UI     │  │
│  │   Audio Playback (TTS)       │  │
│  └──────────────────────────────┘  │
└─────────────────────────────────────┘
```

### Error Handling

- **Async/Await:** All API calls use async/await for clean error handling
- **Try/Catch Blocks:** Comprehensive error catching throughout
- **User Feedback:** Clear error messages displayed in the UI
- **Graceful Degradation:** App functions even if APIs are unavailable
- **Timeout Protection:** 30-second timeouts on all API calls

## 📁 Project Structure

```
MT/
├── main.js              # Electron main process
├── preload.js           # IPC bridge (secure)
├── index.html           # UI layout
├── renderer.js          # Frontend logic
├── package.json         # Dependencies
├── .env                 # API keys (create from .env.example)
├── .env.example         # Environment template
├── src/
│   ├── cache.js         # Caching mechanism
│   ├── aiService.js     # AI API integration
│   ├── ttsService.js    # ElevenLabs TTS
│   └── worklog.js       # Worklog manager
└── cache/               # Generated files
    ├── ai-cache.json    # AI response cache
    └── worklog.json     # Worklog entries
```

## 🛠️ Configuration Options

Edit `.env` to customize:

- **AI_API_KEY:** Your AI service API key
- **AI_API_URL:** API endpoint (Groq, OpenAI, etc.)
- **AI_MODEL:** Model to use
- **ELEVENLABS_API_KEY:** TTS API key
- **ELEVENLABS_VOICE_ID:** Voice for TTS
- **WATER_REMINDER_INTERVAL:** Minutes between reminders (default: 30)

## 📝 Notes

- Voice recognition requires Chrome/Edge (uses Web Speech API)
- TTS requires valid ElevenLabs API key
- AI features require internet connection and valid API key
- Cache and worklog data stored locally in `cache/` directory

## 🤝 Contributing

Feel free to extend this application with additional features:
- Multiple AI model support
- Export worklog to CSV/PDF
- Custom notification sounds
- Theme customization
- Cloud sync for cache and worklog

## 📄 License

MIT License - Feel free to use and modify as needed.

## 🐛 Troubleshooting

**Voice input not working:**
- Ensure you're using Chrome or Edge browser engine
- Check microphone permissions in system settings

**AI responses failing:**
- Verify API key in `.env` file
- Check internet connection
- Confirm API service is operational

**TTS not working:**
- Verify ElevenLabs API key
- Check if you have available credits
- Ensure audio playback is enabled

---

**Enjoy your AI-powered productivity assistant! 🚀**
