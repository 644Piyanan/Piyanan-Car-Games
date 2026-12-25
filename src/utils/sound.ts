let ctx: AudioContext | null = null;
let engineOsc: OscillatorNode | null = null;
let engineGain: GainNode | null = null;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType,
  peak: number,
  delay = 0,
  endFreq?: number
): void {
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCountdownBeep(enabled: boolean, isGo: boolean): void {
  if (!enabled) return;
  if (isGo) {
    playTone(880, 0.34, 'square', 0.06, 0, 1046.5);
  } else {
    playTone(440, 0.16, 'triangle', 0.07);
  }
}

export function playConeHit(enabled: boolean): void {
  if (!enabled) return;
  playTone(190, 0.14, 'sawtooth', 0.065, 0, 75);
}

export function playTireCrash(enabled: boolean): void {
  if (!enabled) return;
  playTone(130, 0.22, 'sawtooth', 0.085, 0, 48);
  playTone(95, 0.18, 'triangle', 0.07, 0.02, 42);
}

export function playSplash(enabled: boolean): void {
  if (!enabled) return;
  const c = ensureCtx();
  if (!c) return;
  const bufferSize = Math.floor(c.sampleRate * 0.18);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const source = c.createBufferSource();
  source.buffer = buffer;

  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1100;
  filter.Q.value = 1.1;

  const gain = c.createGain();
  gain.gain.value = 0.09;

  source.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  source.start();
}

export function playBoostSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(380, 0.22, 'triangle', 0.065, 0, 880);
  playTone(580, 0.2, 'sine', 0.045, 0.06, 1120);
}

export function playFinishFanfare(enabled: boolean, qualified: boolean): void {
  if (!enabled) return;
  if (qualified) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(f, 0.34, 'triangle', 0.065, i * 0.08);
    });
  } else {
    playTone(392, 0.22, 'triangle', 0.06, 0);
    playTone(329.63, 0.32, 'triangle', 0.055, 0.12);
  }
}

export function updateEngineHum(enabled: boolean, speedRatio: number, active: boolean): void {
  if (!enabled || !active) {
    stopEngineHum();
    return;
  }
  const c = ensureCtx();
  if (!c) return;
  if (!engineOsc || !engineGain) {
    engineOsc = c.createOscillator();
    engineGain = c.createGain();
    engineOsc.type = 'sawtooth';

    const lowpass = c.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 260;

    engineGain.gain.value = 0.0001;
    engineOsc.connect(lowpass);
    lowpass.connect(engineGain);
    engineGain.connect(c.destination);
    engineOsc.start();
  }
  const targetFreq = 58 + Math.max(0, Math.min(1.2, speedRatio)) * 105;
  const targetGain = 0.012 + Math.max(0, Math.min(1, speedRatio)) * 0.02;
  engineOsc.frequency.setTargetAtTime(targetFreq, c.currentTime, 0.06);
  engineGain.gain.setTargetAtTime(targetGain, c.currentTime, 0.08);
}

export function stopEngineHum(): void {
  if (engineOsc && engineGain && ctx) {
    try {
      engineGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      const oldOsc = engineOsc;
      window.setTimeout(() => {
        try {
          oldOsc.stop();
          oldOsc.disconnect();
        } catch {
          // ignore
        }
      }, 120);
    } catch {
      // ignore
    }
  }
  engineOsc = null;
  engineGain = null;
}
