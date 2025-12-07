# -*- coding: utf-8 -*-
import sys
import os

# Fix encoding
sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')

from TTS.api import TTS

print("Loading XTTS model...")
sys.stdout.flush()

tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2", gpu=False)

print("Model loaded successfully!")
sys.stdout.flush()

text = sys.argv[1] if len(sys.argv) > 1 else "Test message"
output_file = sys.argv[2] if len(sys.argv) > 2 else "test_output.wav"
speaker_wav = sys.argv[3] if len(sys.argv) > 3 else "D:/code/MT/assets/speaker/pc/data-01.wav"

print(f"Generating speech for: {text}")
sys.stdout.flush()

tts.tts_to_file(
    text=text,
    file_path=output_file,
    speaker_wav=speaker_wav,
    language="en"
)

print(f"SUCCESS: Audio saved to {output_file}")
sys.stdout.flush()
