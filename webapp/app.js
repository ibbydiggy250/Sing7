// MediaPipe Hand Tracking Integration for Volume & Pitch Control
// Enhanced version with Web Audio API

const videoElement = document.getElementById('webcam');
const canvasElement = document.getElementById('canvas');
const canvasCtx = canvasElement.getContext('2d');
const statusText = document.getElementById('status');
const handCountText = document.getElementById('hand-count');
const handDetailsDiv = document.getElementById('hand-details');

// Volume and Pitch UI Elements
const volumeFill = document.getElementById('volume-fill');
const volumeIndicator = document.getElementById('volume-indicator');
const volumeValue = document.getElementById('volume-value');
const pitchFill = document.getElementById('pitch-fill');
const pitchIndicator = document.getElementById('pitch-indicator');
const pitchValue = document.getElementById('pitch-value');
const pitchHz = document.getElementById('pitch-hz');
const volumeDb = document.getElementById('volume-db');

// Audio Control Elements
const playBtn = document.getElementById('play-btn');
const muteBtn = document.getElementById('mute-btn');
const stopBtn = document.getElementById('stop-btn');
const calibrationPrompt = document.getElementById('calibration-prompt');
const calibrationBar = document.getElementById('calibration-bar');

// Tone.js Audio Processing
let microphone = null;
let pitchShift = null;
let volume = null;
let inputGain = null;
let limiter = null;
let analyser = null;
let isPlaying = false;
let isMuted = true;  // Start muted

// Audio parameters (0-1 normalized)
let currentVolume = 0.7;  // 70% - better starting point
let currentPitch = 0.5;   // Middle pitch (0.5 = normal, 0 = -12 semitones, 1 = +12 semitones)

// Smoothing for controls
let smoothedVolume = 0.7;
let smoothedPitch = 0.5;
const SMOOTHING_FACTOR = 0.15;  // Lower = smoother but slower

// Pitch Calibration
let isCalibrated = false;
let basePitchOffset = 0;  // Semitones to shift to reach base pitch
const BASE_PITCH_HZ = 261.63;  // Middle C (C4)
let calibrationSamples = [];
const CALIBRATION_SAMPLES_NEEDED = 30;  // ~1 second at 30fps

// Feature storage (mimics the Python tracker's 84-dimensional output)
let currentFeatures = new Array(84).fill(0);
let leftHandFeatures = new Array(42).fill(0);
let rightHandFeatures = new Array(42).fill(0);

// Drawing styles (matching Python tracker colors)
const LEFT_HAND_COLOR = '#00FF00';  // Green for left hand
const RIGHT_HAND_COLOR = '#FF0000'; // Red for right hand

// Audio Control Functions using Tone.js
async function startAudio() {
  if (isPlaying) return;
  
  try {
    // Start Tone.js audio context
    await Tone.start();
    console.log('Tone.js audio context started');
    
    // Create microphone input
    microphone = new Tone.UserMedia();
    
    // Create analyser for pitch detection during calibration
    analyser = new Tone.Analyser('waveform', 2048);
    
    // Create input gain to reduce sensitivity
    inputGain = new Tone.Gain(0.5);
    
    // Create pitch shifter with better quality settings
    pitchShift = new Tone.PitchShift({
      pitch: 0,  // Will be updated with base pitch offset
      windowSize: 0.03,
      delayTime: 0,
      feedback: 0
    });
    
    // Create limiter to prevent distortion
    limiter = new Tone.Limiter(-3);
    
    // Create volume control (starts muted)
    volume = new Tone.Volume(-60);  // Start at -60dB (muted)
    
    // Connect: Microphone -> InputGain -> Analyser (tap) -> PitchShift -> Volume -> Limiter -> Speakers
    microphone.connect(inputGain);
    inputGain.connect(analyser);  // Tap signal for pitch detection
    inputGain.connect(pitchShift);
    pitchShift.connect(volume);
    volume.connect(limiter);
    limiter.toDestination();
    
    // Open the microphone
    await microphone.open();
    
    isPlaying = true;
    isMuted = true;
    playBtn.disabled = true;
    stopBtn.disabled = false;
    muteBtn.disabled = false;
    muteBtn.style.display = 'inline-block';
    updateMuteButton();
    
    // Show calibration prompt
    calibrationPrompt.style.display = 'block';
    startCalibration();
    
    console.log('Microphone started successfully');
    
  } catch (err) {
    console.error('Microphone error:', err);
    alert('Could not access microphone. Please allow microphone access and try again.');
    statusText.textContent = "❌ Microphone access denied";
    statusText.style.color = "#ff0000";
  }
}

async function stopAudio() {
  if (!isPlaying) return;
  
  try {
    if (microphone) {
      await microphone.close();
      microphone.dispose();
      microphone = null;
    }
    
    if (inputGain) {
      inputGain.dispose();
      inputGain = null;
    }
    
    if (analyser) {
      analyser.dispose();
      analyser = null;
    }
    
    if (pitchShift) {
      pitchShift.dispose();
      pitchShift = null;
    }
    
    if (volume) {
      volume.dispose();
      volume = null;
    }
    
    if (limiter) {
      limiter.dispose();
      limiter = null;
    }
    
    isPlaying = false;
    isMuted = true;
    isCalibrated = false;
    basePitchOffset = 0;
    calibrationSamples = [];
    
    playBtn.disabled = false;
    stopBtn.disabled = true;
    muteBtn.disabled = true;
    muteBtn.style.display = 'none';
    calibrationPrompt.style.display = 'none';
    
    statusText.textContent = "✅ Tracking Active";
    statusText.style.color = "#00ff00";
    
  } catch (err) {
    console.error('Error stopping audio:', err);
  }
}

// Mute/Unmute toggle
function toggleMute() {
  isMuted = !isMuted;
  updateMuteButton();
  
  if (volume) {
    if (isMuted) {
      volume.volume.rampTo(-60, 0.05);  // Mute quickly
    } else {
      const dbValue = volumeToDb(smoothedVolume);
      volume.volume.rampTo(dbValue, 0.05);  // Unmute to current level
    }
  }
}

// Update mute button appearance
function updateMuteButton() {
  if (isMuted) {
    muteBtn.textContent = '🔇 MUTED';
    muteBtn.classList.remove('unmuted');
  } else {
    muteBtn.textContent = '🔊 UNMUTED';
    muteBtn.classList.add('unmuted');
  }
}

// Pitch Detection using autocorrelation
function detectPitch(audioBuffer, sampleRate) {
  // Use autocorrelation to find pitch
  const SIZE = audioBuffer.length;
  const MAX_SAMPLES = Math.floor(SIZE / 2);
  let best_offset = -1;
  let best_correlation = 0;
  let rms = 0;
  
  // Calculate RMS (root mean square) for volume detection
  for (let i = 0; i < SIZE; i++) {
    const val = audioBuffer[i];
    rms += val * val;
  }
  rms = Math.sqrt(rms / SIZE);
  
  // If volume is too low, no pitch detected
  if (rms < 0.01) return null;
  
  // Autocorrelation
  for (let offset = 1; offset < MAX_SAMPLES; offset++) {
    let correlation = 0;
    
    for (let i = 0; i < MAX_SAMPLES; i++) {
      correlation += Math.abs(audioBuffer[i] - audioBuffer[i + offset]);
    }
    
    correlation = 1 - (correlation / MAX_SAMPLES);
    
    if (correlation > 0.9 && correlation > best_correlation) {
      best_correlation = correlation;
      best_offset = offset;
    }
  }
  
  if (best_offset === -1) return null;
  
  const fundamentalFreq = sampleRate / best_offset;
  return fundamentalFreq;
}

// Start calibration process
function startCalibration() {
  isCalibrated = false;
  calibrationSamples = [];
  basePitchOffset = 0;
  
  statusText.textContent = "🎵 Calibration Mode - Hum any pitch!";
  statusText.style.color = "#667eea";
  
  // Will be called during updateAudio loop
}

// Update calibration progress
function updateCalibration() {
  if (isCalibrated || !analyser) return;
  
  // Get audio data
  const waveform = analyser.getValue();
  const audioBuffer = new Float32Array(waveform.length);
  for (let i = 0; i < waveform.length; i++) {
    audioBuffer[i] = waveform[i];
  }
  
  // Detect pitch
  const sampleRate = Tone.context.sampleRate;
  const detectedPitch = detectPitch(audioBuffer, sampleRate);
  
  if (detectedPitch && detectedPitch > 80 && detectedPitch < 600) {
    calibrationSamples.push(detectedPitch);
    
    // Update progress bar
    const progress = (calibrationSamples.length / CALIBRATION_SAMPLES_NEEDED) * 100;
    calibrationBar.style.width = `${progress}%`;
    
    // When enough samples collected
    if (calibrationSamples.length >= CALIBRATION_SAMPLES_NEEDED) {
      finishCalibration();
    }
  }
}

// Finish calibration and calculate base pitch offset
function finishCalibration() {
  // Calculate average detected pitch
  const avgPitch = calibrationSamples.reduce((a, b) => a + b, 0) / calibrationSamples.length;
  
  // Calculate semitone offset to reach base pitch (Middle C = 261.63 Hz)
  basePitchOffset = 12 * Math.log2(BASE_PITCH_HZ / avgPitch);
  
  console.log(`Calibration complete! Detected: ${avgPitch.toFixed(2)} Hz, Offset: ${basePitchOffset.toFixed(2)} semitones`);
  
  isCalibrated = true;
  calibrationPrompt.style.display = 'none';
  
  statusText.textContent = "✅ Calibrated! Speak and move your hands!";
  statusText.style.color = "#00ff00";
}

function updateAudio() {
  if (!isPlaying) return;
  
  try {
    // Update calibration if not yet calibrated
    if (!isCalibrated) {
      updateCalibration();
      return;  // Don't apply hand controls during calibration
    }
    
    // Apply smoothing to reduce jitter
    smoothedVolume = smoothedVolume + (currentVolume - smoothedVolume) * SMOOTHING_FACTOR;
    smoothedPitch = smoothedPitch + (currentPitch - smoothedPitch) * SMOOTHING_FACTOR;
    
    // Update volume (only if unmuted)
    if (volume && !isMuted) {
      const dbValue = volumeToDb(smoothedVolume);
      volume.volume.rampTo(dbValue, 0.1);  // Smooth transition
    }
    
    // Update pitch with AUTO-TUNING
    if (pitchShift) {
      // Hand control adds pitch variation: -7 to +7 semitones
      const handPitchOffset = (smoothedPitch - 0.5) * 14;
      
      // Total pitch = base calibration offset + hand control offset
      // This auto-tunes the user's voice to base pitch, then allows hand control
      const totalPitchShift = basePitchOffset + handPitchOffset;
      
      pitchShift.pitch = totalPitchShift;
    }
  } catch (err) {
    console.error('Error updating audio:', err);
  }
}

// Convert normalized pitch (0-1) to semitones (-7 to +7 for display)
function pitchToSemitones(normalizedPitch) {
  return (normalizedPitch - 0.5) * 14;  // Matches the actual range used
}

// Convert volume (0-1) to decibels
// Map 0-1 to useful dB range: 0 = -60dB (very quiet), 0.5 = -20dB, 1 = 0dB (full)
function volumeToDb(normalizedVolume) {
  if (normalizedVolume <= 0) return -60;
  // Logarithmic mapping: 0 -> -60dB, 1 -> 0dB
  return (normalizedVolume * 60) - 60;
}

// Update slider UI
function updateSlider(type, value) {
  // Clamp value between 0 and 1
  value = Math.max(0, Math.min(1, value));
  
  if (type === 'volume') {
    currentVolume = value;
    const percent = Math.round(value * 100);
    volumeFill.style.height = `${percent}%`;
    volumeIndicator.style.top = `${100 - percent}%`;
    volumeValue.textContent = `${percent}%`;
    
    const db = volumeToDb(value);
    volumeDb.textContent = `${db.toFixed(1)} dB`;
  } else if (type === 'pitch') {
    currentPitch = value;
    const percent = Math.round(value * 100);
    pitchFill.style.height = `${percent}%`;
    pitchIndicator.style.top = `${100 - percent}%`;
    pitchValue.textContent = `${percent}%`;
    
    const semitones = pitchToSemitones(value);
    const sign = semitones >= 0 ? '+' : '';
    pitchHz.textContent = `${sign}${semitones.toFixed(1)} semitones`;
  }
  
  updateAudio();
}

// Button event listeners
playBtn.addEventListener('click', startAudio);
muteBtn.addEventListener('click', toggleMute);
stopBtn.addEventListener('click', stopAudio);

// Hand connections (MediaPipe hand topology)
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],           // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],           // Index finger
  [0, 9], [9, 10], [10, 11], [11, 12],      // Middle finger
  [0, 13], [13, 14], [14, 15], [15, 16],    // Ring finger
  [0, 17], [17, 18], [18, 19], [19, 20],    // Pinky
  [5, 9], [9, 13], [13, 17]                 // Palm
];

// Extract hand landmarks to feature vector
function extractHandFeatures(landmarks) {
  const features = [];
  for (const landmark of landmarks) {
    features.push(landmark.x);
    features.push(landmark.y);
  }
  return features;
}

// Draw landmarks on canvas
function drawLandmarks(ctx, landmarks, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  
  for (const landmark of landmarks) {
    const x = landmark.x * canvasElement.width;
    const y = landmark.y * canvasElement.height;
    
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, 2 * Math.PI);
    ctx.fill();
  }
}

// Draw connections between landmarks
function drawConnections(ctx, landmarks, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;

  for (const connection of HAND_CONNECTIONS) {
    const start = landmarks[connection[0]];
    const end = landmarks[connection[1]];
    
    const startX = start.x * canvasElement.width;
    const startY = start.y * canvasElement.height;
    const endX = end.x * canvasElement.width;
    const endY = end.y * canvasElement.height;

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }
}

// Draw highlight circle on a specific landmark (for visual feedback)
function drawHighlight(ctx, landmark, color, radius) {
  const x = landmark.x * canvasElement.width;
  const y = landmark.y * canvasElement.height;
  
  // Draw pulsing circle
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.stroke();
  
  // Draw filled center
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.arc(x, y, radius / 2, 0, 2 * Math.PI);
  ctx.fill();
  ctx.globalAlpha = 1.0;
}

// Process results from MediaPipe
function onResults(results) {
  // Match canvas size to video
  canvasElement.width = videoElement.videoWidth;
  canvasElement.height = videoElement.videoHeight;

  // Clear canvas
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

  // Reset features
  leftHandFeatures = new Array(42).fill(0);
  rightHandFeatures = new Array(42).fill(0);

  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    handCountText.textContent = results.multiHandLandmarks.length;
    handDetailsDiv.innerHTML = '';

    for (let i = 0; i < results.multiHandLandmarks.length; i++) {
      const landmarks = results.multiHandLandmarks[i];
      // Swap handedness because camera is mirrored
      const rawHandedness = results.multiHandedness[i].label;
      const handedness = rawHandedness === 'Left' ? 'Right' : 'Left';
      const score = results.multiHandedness[i].score;

      // Extract features
      const features = extractHandFeatures(landmarks);
      
      if (handedness === 'Left') {
        leftHandFeatures = features;
      } else {
        rightHandFeatures = features;
      }

      // Choose color
      const handColor = handedness === 'Left' ? LEFT_HAND_COLOR : RIGHT_HAND_COLOR;

      // Draw
      drawConnections(canvasCtx, landmarks, handColor);
      drawLandmarks(canvasCtx, landmarks, handColor);
      
      // Track index finger tip (landmark 8) for volume/pitch control
      const indexFingerTip = landmarks[8];
      const fingerY = indexFingerTip.y; // 0 (top) to 1 (bottom)
      
      // Invert Y so finger up = higher value
      const normalizedValue = 1 - fingerY;
      
      // Update volume (right hand) or pitch (left hand)
      if (handedness === 'Right') {
        updateSlider('volume', normalizedValue);
        
        // Highlight index finger tip for visual feedback
        drawHighlight(canvasCtx, indexFingerTip, '#FF00FF', 10);
      } else if (handedness === 'Left') {
        updateSlider('pitch', normalizedValue);
        
        // Highlight index finger tip for visual feedback
        drawHighlight(canvasCtx, indexFingerTip, '#00FFFF', 10);
      }

      // Update info panel
      const handDiv = document.createElement('div');
      handDiv.className = 'hand-detail';
      handDiv.innerHTML = `
        <span class="hand-label" style="color: ${handColor}">
          ${handedness} Hand
        </span>
        <span class="confidence">${(score * 100).toFixed(1)}%</span>
      `;
      handDetailsDiv.appendChild(handDiv);
    }

    statusText.textContent = "✅ Tracking Active";
    statusText.style.color = "#00ff00";
  } else {
    handCountText.textContent = '0';
    handDetailsDiv.innerHTML = '<div class="no-hands">Show your hands to the camera</div>';
    statusText.textContent = "👋 Show your hands";
    statusText.style.color = "#ffaa00";
  }

  // Combine features
  currentFeatures = [...leftHandFeatures, ...rightHandFeatures];
}

// Initialize camera and MediaPipe
async function init() {
  try {
    statusText.textContent = "📷 Requesting camera access...";
    
    // Get camera stream
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 }
      }
    });
    
    videoElement.srcObject = stream;
    
    // Wait for video to load
    await new Promise((resolve) => {
      videoElement.onloadedmetadata = () => {
        videoElement.play();
        resolve();
      };
    });
    
    statusText.textContent = "⚙️ Initializing hand tracking...";
    
    // Initialize MediaPipe Hands
    const hands = new Hands({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      }
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5
    });

    hands.onResults(onResults);

    // Create camera helper
    const camera = new Camera(videoElement, {
      onFrame: async () => {
        await hands.send({ image: videoElement });
      },
      width: 1280,
      height: 720
    });

    // Start camera
    await camera.start();
    
    statusText.textContent = "✅ Ready - Show your hands!";
    statusText.style.color = "#00ff00";
    
  } catch (err) {
    console.error('Error:', err);
    statusText.textContent = "❌ Error: " + err.message;
    statusText.style.color = "#ff0000";
  }
}

// Export features
function getCurrentFeatures() {
  return currentFeatures;
}

// Initialize sliders with default values (70% volume, 50% pitch)
updateSlider('volume', currentVolume);
updateSlider('pitch', currentPitch);

// Initialize smoothed values
smoothedVolume = currentVolume;
smoothedPitch = currentPitch;

// Wait for MediaPipe libraries to load
if (typeof Hands !== 'undefined') {
  init();
} else {
  // Wait for libraries to load
  window.addEventListener('load', () => {
    setTimeout(init, 1000);
  });
}

window.getCurrentFeatures = getCurrentFeatures;
