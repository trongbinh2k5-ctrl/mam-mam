const SOUND_PREF_KEY = 'mammam_sound_enabled_v1';

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled() {
  try {
    const saved = localStorage.getItem(SOUND_PREF_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabledPref(enabled) {
  try {
    localStorage.setItem(SOUND_PREF_KEY, String(Boolean(enabled)));
  } catch {
    // ignore
  }
}

function playTone({
  freq = 440,
  endFreq = null,
  duration = 0.12,
  type = 'sine',
  gain = 0.08,
  delay = 0,
}) {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.linearRampToValueAtTime(gain, start + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // ignore audio block
  }
}

export function playPopSound() {
  playTone({ freq: 520, endFreq: 760, duration: 0.08, type: 'sine', gain: 0.06 });
}

export function playLikeSound() {
  playTone({ freq: 587, endFreq: 880, duration: 0.11, type: 'triangle', gain: 0.07 });
  playTone({ freq: 880, endFreq: 1175, duration: 0.13, type: 'sine', gain: 0.05, delay: 0.06 });
}

export function playCommentSound() {
  playTone({ freq: 440, endFreq: 660, duration: 0.09, type: 'sine', gain: 0.06 });
}

export function playSuccessSound() {
  playTone({ freq: 523.25, duration: 0.12, type: 'triangle', gain: 0.07, delay: 0 });
  playTone({ freq: 659.25, duration: 0.12, type: 'triangle', gain: 0.07, delay: 0.08 });
  playTone({ freq: 783.99, duration: 0.22, type: 'sine', gain: 0.08, delay: 0.16 });
}

export function playErrorSound() {
  playTone({ freq: 240, endFreq: 180, duration: 0.14, type: 'sawtooth', gain: 0.045, delay: 0 });
  playTone({ freq: 180, endFreq: 140, duration: 0.18, type: 'sawtooth', gain: 0.045, delay: 0.12 });
}

export function playSpinTickSound() {
  playTone({ freq: 900, endFreq: 450, duration: 0.035, type: 'triangle', gain: 0.04 });
}

export function playFanfareSound() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone({
      freq,
      duration: idx === notes.length - 1 ? 0.34 : 0.11,
      type: 'triangle',
      gain: 0.08,
      delay: idx * 0.09,
    });
  });
}
