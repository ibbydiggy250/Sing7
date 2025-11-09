# Volume & Pitch Editor with Hand Tracking

A real-time voice manipulation system using MediaPipe hand tracking. Control YOUR voice's volume and pitch by moving your hands!

## Features

- 🎤 **Live Microphone Input** - Manipulate your own voice in real-time
- 🎯 **Auto-Tuning** - Automatically tunes your voice to Middle C (261.63 Hz)
- 🔇 **Mute Button** - Simple manual mute/unmute control
- 🎵 **Pitch Control** - Left hand controls pitch (-7 to +7 semitones for natural sound)
- 🔊 **Volume Control** - Right hand controls volume (0% - 100%)
- 📹 **Real-time Hand Tracking** - Powered by MediaPipe
- 🎨 **Visual Feedback** - Live sliders and hand landmarks
- 🎼 **Tone.js Audio Processing** - Professional pitch shifting with reduced distortion
- 🎚️ **Smart Audio Processing** - Input gain and limiter to prevent clipping
- 🎶 **Pitch Calibration** - Hum any pitch, system auto-tunes it to base pitch

## How to Use

### Setup

1. Open `index.html` in a modern web browser (Chrome/Edge recommended)
2. Allow camera access when prompted

### Controls

**Left Hand (Green)** - Controls PITCH
- Move your **index finger up** → Higher pitch (+7 semitones max)
- Move your **index finger down** → Lower pitch (-7 semitones max)
- Middle position = Normal voice pitch
- Smaller range for more natural, less robotic sound

**Right Hand (Red)** - Controls VOLUME
- Move your **index finger up** → Louder
- Move your **index finger down** → Quieter
- Range: 0% to 100%

### Using Your Voice

1. Position your hands in front of the camera
2. Click **"🎤 Start Microphone"** and allow microphone access
3. **CALIBRATION PHASE**: When prompted, **hum any comfortable pitch** for ~1 second
   - The system will detect your pitch and auto-tune it to Middle C
   - You'll see a progress bar filling up
   - Audio starts **MUTED** after calibration
4. Click **"🔇 MUTED"** button to **UNMUTE** (button turns green: 🔊 UNMUTED)
5. **Speak or sing** - your voice will be auto-tuned and modified!
6. **Move your hands** to control pitch and volume in real-time:
   - Left hand (green) → pitch control
   - Right hand (red) → volume control
7. Click mute button anytime to silence output
8. Click **"⏹ Stop"** to stop the microphone

## Technical Details

### Hand Tracking
- **MediaPipe Hands** - Detects up to 2 hands
- **Tracking Point**: Index finger tip (Landmark #8)
- **Update Rate**: Real-time (~30 fps)

### Audio Processing Chain
1. **Microphone Input** - 50% gain reduction (sensitivity control)
2. **Analyser** - Real-time pitch detection during calibration
3. **Pitch Shifter** - Auto-tune + hand control (0.03s window, high quality)
4. **Volume Control** - Hand-controlled (-60dB to 0dB) with mute functionality
5. **Limiter** - Prevents distortion (-3dB threshold)

### Calibration System
- **Pitch Detection**: Autocorrelation algorithm for fundamental frequency
- **Calibration**: Collects 30 samples (~1 second) of humming
- **Auto-Tuning**: Calculates semitone offset to Middle C (261.63 Hz)
- **Range**: Detects pitches from 80 Hz to 600 Hz

### Mute Control
- **Manual Control**: Click button to mute/unmute
- **Visual Feedback**: Red (muted) / Green (unmuted)
- **Starts Muted**: Safe default after calibration
- **Instant Toggle**: 50ms fade to prevent clicks

## Tips

- **Use headphones!** This prevents audio feedback from your speakers back into the mic
- Keep your hands within the camera frame
- Use clear lighting for better tracking
- Only the index finger position affects the controls
- You can use one or both hands simultaneously
- Start with middle pitch position (50%) for normal voice
- Speak clearly and at a moderate volume for best results

## Browser Compatibility

- ✅ Chrome 90+
- ✅ Edge 90+
- ✅ Safari 14.1+
- ✅ Firefox 88+

## Requirements

- Webcam
- Internet connection (for MediaPipe CDN)
- HTTPS or localhost (for camera access)

---

**Note**: If running locally, you may need a local server (e.g., `python -m http.server` or Live Server extension in VS Code) for full functionality.

