# Wav2Lip Installation Guide

This guide will help you set up Wav2Lip for lip-syncing in your reminders.

## Prerequisites

- Python 3.7+ (you already have 3.13.7 ✓)
- Git ✓

## Step 1: Install Required Python Packages

```powershell
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
pip install opencv-python
pip install librosa
pip install numba==0.48
pip install resampy
pip install pydub
pip install gdown
```

## Step 2: Clone Wav2Lip Repository (Already Done ✓)

The repository is cloned at: `D:\code\MT\Wav2Lip`

## Step 3: Download Pre-trained Model

**IMPORTANT**: The model file is ~300MB

### Option 1: Manual Download (RECOMMENDED)

1. Open this link in your browser:
   **https://iiitaphyd-my.sharepoint.com/:u:/g/personal/radrabha_m_research_iiit_ac_in/EdjI7bZlgApMqsVoEUUXpLsBxqXbn5z8VTmoxp55YNDcIA**

2. Click "Download" button

3. Save the file as: `wav2lip_gan.pth`

4. Move it to: `D:\code\MT\Wav2Lip\checkpoints\wav2lip_gan.pth`

### Option 2: Hugging Face Mirror

```powershell
cd D:\code\MT\Wav2Lip\checkpoints
curl -L "https://huggingface.co/spaces/Rudrabha/Wav2Lip/resolve/main/checkpoints/wav2lip_gan.pth" -o wav2lip_gan.pth
```

### Verify Download

```powershell
Get-ChildItem D:\code\MT\Wav2Lip\checkpoints\wav2lip_gan.pth
# Should show file size around 300MB
```

## Step 4: Install Additional Dependencies

```powershell
pip install face-recognition-models
```

## Step 5: Test Wav2Lip (Optional)

```powershell
cd D:\code\MT\Wav2Lip
python inference.py --checkpoint_path checkpoints/wav2lip_gan.pth --face "../assets/face/pc.mp4" --audio "../cache/reminders/reminder-1764992941765.wav" --outfile "../test_lipsync.mp4"
```

## Step 6: Restart Your App

The `.env` file is already configured with:
```
WAV2LIP_PATH=D:/code/MT/Wav2Lip
WAV2LIP_CHECKPOINT=D:/code/MT/Wav2Lip/checkpoints/wav2lip_gan.pth
```

Just restart the app and create a new reminder - lip-sync will be automatically generated!

## Performance Notes

- **CPU Processing**: 30-60 seconds per reminder (first time)
- **GPU Processing**: 5-10 seconds with CUDA-enabled PyTorch (if you have NVIDIA GPU)
- **Cached Results**: Instant replay after first generation

## Troubleshooting

### Error: "wav2lip_gan.pth not found"
Make sure the file is exactly at: `D:\code\MT\Wav2Lip\checkpoints\wav2lip_gan.pth`

### Error: "No module named 'face_detection'"
```powershell
pip install face-detection
```

### Error: "ffmpeg not found"
1. Download FFmpeg from: https://ffmpeg.org/download.html
2. Extract and add to PATH
3. Or place `ffmpeg.exe` in `D:\code\MT\Wav2Lip\`

### Model file download fails
The SharePoint link sometimes has access limits. Try:
1. Opening in a different browser
2. Downloading from a different network
3. Using the Hugging Face mirror (Option 2 above)

---

## Current Status

✓ Wav2Lip repository cloned
✓ Face detection model downloaded (s3fd-619a316812.pth)
⏳ Main model needs to be downloaded (wav2lip_gan.pth)

Once the model is downloaded, lip-sync will work automatically!
