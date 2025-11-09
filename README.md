# SBUHacks - Voice Manipulation with Hand Tracking

A real-time voice manipulation system using MediaPipe hand tracking. Control YOUR voice's volume and pitch in real-time by moving your hands!

## 🎯 Quick Start

### Windows (Easiest)
Double-click `run_webapp.bat`

### Any Platform
```bash
python run_webapp.py
```

### Manual
```bash
cd webapp
python -m http.server 8000
# Then open http://localhost:8000 in your browser
```

## 🎮 How It Works

### Controls
- **Left Hand (Green)** 🎵 → Controls **PITCH** (-7 to +7 semitones)
- **Right Hand (Red)** 🔊 → Controls **VOLUME** (0-100%)

### Usage
1. Launch the webapp (see Quick Start above)
2. Allow **camera** and **microphone** access when prompted
3. Click "🎤 Start Microphone"
4. **CALIBRATION**: When prompted, **hum any comfortable pitch** for ~1 second
   - System detects your pitch and auto-tunes it to Middle C
   - Progress bar shows calibration status
   - Audio starts **MUTED** after calibration
5. Click **"🔇 MUTED"** button to **UNMUTE** (turns green: 🔊 UNMUTED)
6. **Speak or sing** - your voice is auto-tuned and modified!
7. Raise your **left index finger** to increase pitch (chipmunk voice!)
8. Lower your **left index finger** to decrease pitch (deeper voice!)
9. Raise your **right index finger** to increase volume
10. Lower your **right index finger** to decrease volume
11. Click mute button anytime to silence/unsilence output

**⚠️ Important:** Use headphones to prevent audio feedback!

## 🏗️ Project Structure

```
SBUHacks/
├── webapp/                  # Main web application
│   ├── index.html          # UI structure
│   ├── app.js              # Hand tracking + audio logic
│   ├── style.css           # Styling
│   └── README.md           # Detailed webapp docs
├── mediapipe_tracker.py    # Python MediaPipe tracker
├── run_webapp.py           # Server launcher script
├── run_webapp.bat          # Windows quick launcher
└── integration/            # Additional integrations
    ├── elevenlabs_tts.py   # Text-to-speech
    └── neuralseek_api.py   # Neural seek API
```

## 🛠️ Technical Stack

- **Hand Tracking**: MediaPipe Hands (JavaScript)
- **Audio Processing**: Tone.js (PitchShift + Volume)
- **Microphone Input**: getUserMedia API with real-time processing
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Server**: Python HTTP Server

## ✨ Features

- ✅ **Auto-Tuning** - Automatically tunes your voice to Middle C
- ✅ **Mute Button** - Simple manual mute/unmute control
- ✅ **Pitch Calibration** - Hum any pitch, system auto-tunes it
- ✅ Real-time microphone input with live processing
- ✅ Real-time hand tracking (up to 2 hands)
- ✅ Smooth volume control (0-100%, -60dB to 0dB)
- ✅ Natural pitch shifting (-7 to +7 semitones, optimized for clarity)
- ✅ Advanced audio processing (limiter, pitch detection, auto-tune)
- ✅ Visual feedback with sliders and overlays
- ✅ Responsive design for desktop and mobile
- ✅ No installation required (runs in browser)

## 📋 Requirements

- Python 3.6+ (for running the server)
- Modern web browser (Chrome/Edge recommended)
- Webcam
- Microphone
- Headphones (strongly recommended to prevent feedback)
- Internet connection (for MediaPipe and Tone.js CDN)

## 🎓 Technical Details

### Hand Landmark Tracking
The app tracks the **index finger tip** (landmark #8) of each hand:
- Y-position is mapped to 0-1 range
- Inverted so "up" = higher value
- Updates in real-time at ~30 fps

### Audio Processing
1. **Microphone Input** → 50% gain reduction
2. **Analyser** → Real-time pitch detection during calibration
3. **Pitch Shifter** → Auto-tune (calibrated offset) + hand control (-7 to +7 semitones)
4. **Volume Control** → Hand-controlled (-60dB to 0dB) with manual mute
5. **Limiter** → Prevents clipping at -3dB

### Calibration & Auto-Tuning
- **Pitch Detection**: Autocorrelation algorithm (80-600 Hz range)
- **Calibration**: 30 samples (~1 second) of humming
- **Auto-Tune Target**: Middle C (261.63 Hz)
- **Mute Control**: Manual button (starts muted after calibration)
- **Update Rate**: ~30 fps

## 🐛 Troubleshooting

### Camera not working?
- Ensure you granted camera permissions
- Use HTTPS or localhost (http://localhost)
- Check if another app is using the camera

### Microphone not working?
- Click "🎤 Start Microphone" and allow microphone access
- Check browser microphone permissions (click lock icon in address bar)
- Ensure system microphone is not muted
- Try a different browser (Chrome/Edge recommended)

### Calibration not working?
- **Hum continuously** for the full second (don't stop!)
- Hum at a **comfortable pitch** - not too high or low
- Use headphones to avoid feedback interfering with calibration
- Speak louder if the mic isn't picking up your voice
- If calibration fails, stop and restart the microphone

### Hearing feedback/echo?
- **Use headphones!** This is the most common issue
- Lower your speaker volume
- Move microphone away from speakers

### Audio sounds robotic or distorted?
- Reduced to ±7 semitones for better quality (updated!)
- Keep pitch slider near middle (50%) for most natural sound
- Extreme pitch changes will always have some artifacts
- Ensure stable internet connection (Tone.js loads from CDN)
- Make sure you're using headphones (speaker feedback can cause distortion)

### Hand tracking not accurate?
- Improve lighting
- Keep hands clearly visible
- Avoid busy backgrounds
- Stay at a moderate distance from camera

## 📝 License

Created for SBUHacks

## 🙏 Credits

- [MediaPipe](https://google.github.io/mediapipe/) by Google
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)

---

**Happy Hand Tracking!** 🎵🖐️

