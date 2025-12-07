# 🚀 Quick Start Guide - Star Wars UI

## Running the Application

```bash
cd d:\code\MT
npm start
```

The app will launch with the new Star Wars-themed interface!

## First Time Setup

### 1. Configure API Keys
1. Click **Chat** in sidebar
2. Scroll down to API Configuration
3. Enter your:
   - Groq API Key (for AI chat)
   - ElevenLabs API Key (for text-to-speech)
   - ElevenLabs Voice ID (optional)
4. Click **Save API Keys**

### 2. Add Your First Character
1. Click **🧑‍🚀 Characters** in sidebar
2. Click **+ ADD CHARACTER** button
3. Enter character name (e.g., "Jarvis")
4. Click **Upload Video File** and select a video
5. (Optional) Enter ElevenLabs Voice ID
6. Click **ADD CHARACTER**

✨ Your character appears in the grid with video preview!

### 3. Create a Reminder
1. Click **🔔 Reminders** in sidebar
2. Click **+ ADD REMINDER** button
3. Fill in the form:
   - **Message**: What to say (e.g., "Time to stretch!")
   - **Frequency**: How often in minutes (e.g., 60)
   - **Character**: Select from dropdown (optional)
   - **Start/End Time**: When reminder is active (optional)
   - **Active Days**: Check days when reminder runs
   - **Custom Video**: Upload specific video (optional)
4. Click **CREATE**

🔔 Your reminder is now active!

## Quick Tips

### Character Management
- **Hover** over character cards to preview video
- **Edit** any character by clicking ✏️ EDIT
- **Delete** by clicking 🗑️ DELETE
- Videos auto-save to `data/videos/`

### Reminder Management
- **Edit** reminders by clicking ✏️ EDIT
- **Preview** how reminder looks with 👁️ PREVIEW
- **Delete** unwanted reminders with 🗑️
- Reminders work even when app is in background

### File Uploads
- Click upload button or drag-and-drop
- Supported formats: MP4, MOV, AVI, WebM
- Files are automatically renamed and stored
- Original filename shown after upload

## Navigation

### Sidebar Buttons
- **💬 Chat**: AI conversation interface
- **🔔 Reminders**: Manage reminder schedule
- **🧑‍🚀 Characters**: Character library with videos
- **🗑️ Clear Cache**: Reset conversation cache

### Keyboard Shortcuts
- **Enter**: Submit forms/send messages
- **Click Outside Modal**: Close modal

## Visual Guide

### Character Section Layout
```
┌─────────────────────────────────────┐
│ 🧑‍🚀 CHARACTERS    [+ ADD CHARACTER] │
├─────────────────────────────────────┤
│  ┌──────┐ ┌──────┐ ┌──────┐        │
│  │VIDEO │ │VIDEO │ │VIDEO │        │
│  │NAME  │ │NAME  │ │NAME  │        │
│  │✏️ 🗑️ │ │✏️ 🗑️ │ │✏️ 🗑️ │        │
│  └──────┘ └──────┘ └──────┘        │
└─────────────────────────────────────┘
```

### Reminder Section Layout
```
┌─────────────────────────────────────┐
│ 🔔 REMINDERS      [+ ADD REMINDER]  │
├─────────────────────────────────────┤
│ ┌─────────────────────────────────┐ │
│ │ MESSAGE TEXT                    │ │
│ │ ⏱️ 60m  📅 All days  🕐 All day│ │
│ │           [✏️ EDIT] [👁️] [🗑️]│ │
│ └─────────────────────────────────┘ │
└─────────────────────────────────────┘
```

## Color Meanings

- **🔵 Cyan/Blue**: Interactive elements, headers
- **🟢 Green**: Success, secondary actions
- **🔴 Red**: Danger, delete actions
- **⚪ White**: Content text
- **🌑 Dark**: Background, depth

## Troubleshooting

### App Won't Start
```bash
# Check Node.js is installed
node --version

# Reinstall dependencies
npm install

# Try again
npm start
```

### Video Won't Upload
- Check file size (large files take time)
- Verify file format is supported
- Ensure `data/videos/` directory exists
- Check disk space

### Reminder Not Working
- Check API keys are configured
- Verify character has voice ID (if using character)
- Check start/end time constraints
- Ensure at least one day is selected

### Video Preview Not Playing
- Check video codec (H.264 recommended)
- Try different video file
- Check browser console for errors

## Support Files

- **Full Documentation**: `STAR_WARS_UI_UPDATE.md`
- **Style Guide**: `STAR_WARS_STYLE_GUIDE.md`
- **Implementation Details**: `IMPLEMENTATION_COMPLETE.md`
- **Original README**: `README.md`

## Quick Commands

```bash
# Start the app
npm start

# Development mode with DevTools
npm start -- --dev

# Clear cache manually
# (delete files in cache/ directory)
```

## Next Steps

1. ✅ Configure API keys
2. ✅ Add characters with videos
3. ✅ Create your first reminder
4. ✅ Test preview functionality
5. ✅ Edit and update as needed
6. 🎉 Enjoy your Star Wars AI assistant!

---

**Need Help?**
- Check the documentation files in the project root
- Review console output for errors
- Ensure all dependencies are installed

**Have Fun!**
The interface is designed to be intuitive and enjoyable.
Explore, experiment, and may the Force be with you! ⭐✨
