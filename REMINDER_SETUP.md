# Holographic Reminder System Setup

## Overview
Your AI assistant now has a holographic face reminder system that displays a lip-synced circular video overlay for reminders.

## Features
✅ **Pre-generated media** - TTS audio and lip-synced videos are created in advance for instant playback
✅ **Holographic overlay** - Circular video with transparent black background appears center-screen
✅ **Custom reminders** - Define your own reminder messages with custom frequency
✅ **Lip-sync ready** - Placeholder for Wav2Lip integration (currently uses source video)
✅ **Automatic scheduling** - Reminders trigger at specified intervals

## File Structure
```
D:/code/MT/
├── assets/
│   └── face/
│       └── pc.mp4              # Your face video (black background)
├── cache/
│   └── reminders/              # Pre-generated audio and video files
│       ├── reminder-*.wav      # TTS audio files
│       └── reminder-*.mp4      # Lip-synced videos
└── data/
    └── reminders.json          # Reminder definitions
```

## How It Works

### 1. **Reminder Creation**
When you create a reminder:
1. The message is sent to TTS (Coqui or ElevenLabs)
2. Audio is generated and cached
3. Wav2Lip processes your face video + audio (placeholder for now)
4. Everything is saved for instant playback

### 2. **Reminder Triggering**
When a reminder fires:
1. Pre-cached video and audio are loaded instantly
2. Holographic overlay fades in at center screen
3. Video plays with transparent black background (holographic effect)
4. Audio plays in sync
5. Overlay fades out when audio completes

### 3. **Visual Effect**
- **Circular container** with glowing border
- **Pulsing animation** for attention
- **Rotating glow** effect around the circle
- **Mix-blend-mode: screen** removes black background
- **Bottom text** shows the reminder message

## Default Reminder
The app comes with a pre-configured water reminder:
```json
{
  "id": "water-reminder",
  "message": "Time to drink water! Stay hydrated.",
  "frequency": 30,
  "enabled": true
}
```

## Adding Custom Reminders (Coming Soon - UI)
You'll be able to use the Settings panel to:
- Add new reminders
- Set custom messages
- Configure frequency (in minutes)
- Enable/disable reminders
- Delete reminders

## Video Requirements

### Your Face Video (`assets/face/pc.mp4`)
- **Background**: Black (will be made transparent)
- **Duration**: 5-10 seconds is ideal
- **Content**: Neutral face or slight movement
- **Quality**: Higher quality = better results
- **Format**: MP4 (H.264 codec recommended)

### Transparency Method
The CSS uses `mix-blend-mode: screen` which makes black pixels transparent while preserving brighter pixels (your face). This creates the holographic effect.

## Wav2Lip Integration (Future Enhancement)

Currently, the system uses your source video as-is. To enable true lip-syncing:

1. **Install Wav2Lip**:
   ```bash
   git clone https://github.com/Rudrabha/Wav2Lip
   cd Wav2Lip
   pip install -r requirements.txt
   ```

2. **Download Models**:
   - Download `wav2lip_gan.pth` from the repo
   - Place in `Wav2Lip/checkpoints/`

3. **The system will automatically use Wav2Lip** when available

## Testing

1. **Start the app**: `npm start`
2. **Wait for pre-generation**: Check terminal for "All reminder media pre-generated"
3. **Wait for reminder**: Default water reminder triggers every 30 minutes
4. **Or trigger manually**: Add a test reminder with 1-minute frequency

## Customization

### Change Overlay Position
Edit `index.html` `.holographic-overlay`:
```css
.holographic-overlay {
  /* Current: center */
  align-items: center;
  justify-content: center;
  
  /* Bottom-right example: */
  /* align-items: flex-end;
  justify-content: flex-end;
  padding: 40px; */
}
```

### Change Circle Size
Edit `.holographic-container`:
```css
.holographic-container {
  width: 400px;  /* Adjust size */
  height: 400px;
}
```

### Change Glow Color
Edit `.holographic-container` box-shadow:
```css
box-shadow: 
  0 0 60px rgba(YOUR_R, YOUR_G, YOUR_B, 0.8),
  0 0 120px rgba(YOUR_R, YOUR_G, YOUR_B, 0.6);
```

## Troubleshooting

### Video doesn't show
- Check that `assets/face/pc.mp4` exists
- Verify video format is MP4
- Check browser console for errors

### Black background not transparent
- Ensure video has a true black background (RGB 0,0,0)
- Try adjusting `filter: contrast()` value in CSS
- Alternative: Use `mix-blend-mode: lighten` instead of `screen`

### Audio not playing
- Check audio file exists in `cache/reminders/`
- Verify TTS service is configured correctly
- Check browser console for permission errors

### Reminder not triggering
- Verify `reminders.json` has `enabled: true`
- Check frequency setting
- Restart the app to reload timers

## Next Steps

1. ✅ Video and audio caching working
2. ⏳ Wav2Lip integration (optional)
3. ⏳ Reminder management UI in Settings
4. ⏳ Custom reminder creation from UI
5. ⏳ One-time reminders (specific date/time)
