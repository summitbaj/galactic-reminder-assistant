# Coqui TTS Setup Guide

This guide explains how to set up Coqui TTS for local, offline text-to-speech using your own `.pth` model files.

## Prerequisites

1. **Python 3.8 or higher** installed
2. **Your Coqui TTS model files** (.pth file)

## Installation Steps

### 1. Install Python Dependencies

Open PowerShell and run:

```powershell
pip install TTS torch
```

Or if you're using a specific Python version:

```powershell
python -m pip install TTS torch
```

### 2. Verify Installation

Test if Coqui TTS is installed:

```powershell
tts --list_models
```

### 3. Configure Your Model

Update your `.env` file with the paths to your model files:

```env
# Set provider to coqui
TTS_PROVIDER=coqui

# Path to your .pth model file
COQUI_MODEL_PATH=D:/models/your_model.pth

# Path to config.json (usually comes with the model)
COQUI_CONFIG_PATH=D:/models/config.json

# Optional: Path to speaker WAV file for voice cloning
COQUI_SPEAKER_WAV=D:/models/speaker.wav
```

### 4. Model File Structure

Your model directory should contain:
- `model_file.pth` or `model_file.pth.tar` - The trained model
- `config.json` - Model configuration
- `speaker.wav` (optional) - Reference audio for voice cloning

Example:
```
D:/models/tts/
├── best_model.pth
├── config.json
└── speaker.wav (optional)
```

## Using Pre-trained Models

If you don't have a custom model, you can use Coqui's pre-trained models:

### Option 1: Download from Coqui Model Zoo

```python
from TTS.api import TTS

# This will download the model automatically
tts = TTS(model_name="tts_models/en/ljspeech/tacotron2-DDC")
```

### Option 2: Use XTTS for Multi-language Support

```python
from TTS.api import TTS

# XTTS v2 - supports voice cloning
tts = TTS(model_name="tts_models/multilingual/multi-dataset/xtts_v2")
```

To use these in the app, you can modify `coquiTTSService.js` or just specify the model name instead of path.

## Switching Between Providers

### Use Coqui TTS (Local):
```env
TTS_PROVIDER=coqui
```

### Use ElevenLabs (Cloud):
```env
TTS_PROVIDER=elevenlabs
```

## Troubleshooting

### Python Not Found
- Ensure Python is in your PATH
- Try using full Python path: `C:\Python39\python.exe`

### TTS Module Not Found
```powershell
pip install --upgrade TTS
```

### Model Loading Errors
- Check that all paths in `.env` are absolute paths
- Use forward slashes (/) or double backslashes (\\\\) in paths
- Ensure `config.json` matches your `.pth` model

### CUDA/GPU Issues
If you get CUDA errors and want to use CPU:
```powershell
pip install torch --index-url https://download.pytorch.org/whl/cpu
```

## Performance Tips

1. **First run is slower** - Model needs to load into memory
2. **Audio is cached** - Repeated text uses cached audio files
3. **Use shorter texts** - Break long responses into sentences
4. **GPU acceleration** - Much faster if you have NVIDIA GPU with CUDA

## Example: Complete Setup

```env
# In your .env file:
TTS_PROVIDER=coqui
COQUI_MODEL_PATH=D:/AI/tts_models/best_model.pth
COQUI_CONFIG_PATH=D:/AI/tts_models/config.json
COQUI_SPEAKER_WAV=D:/AI/tts_models/reference.wav
```

Then restart the application:
```powershell
npm start
```

## Advanced: Voice Cloning

If you have a `speaker.wav` file (3-10 seconds of clean audio):

1. Place it in your model directory
2. Set `COQUI_SPEAKER_WAV` in `.env`
3. Coqui will clone that voice for TTS

## Need Help?

- Coqui TTS Docs: https://docs.coqui.ai/
- GitHub: https://github.com/coqui-ai/TTS
- Model Zoo: https://github.com/coqui-ai/TTS/wiki/Released-Models

---

**Note**: Coqui TTS runs locally and doesn't require internet or API keys, making it perfect for privacy-conscious users or offline usage!
