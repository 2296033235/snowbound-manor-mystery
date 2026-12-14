// 纯 Web Audio API 程序化合成音效引擎（零外部音频 URL）

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let audioUnlocked = false;
let isMutedState = false;

// 炉火环境音节点句柄
let ambienceRunning = false;
let ambienceGain: GainNode | null = null;
let ambienceSource: AudioBufferSourceNode | null = null;
let ambienceFilter: BiquadFilterNode | null = null;
let crackleTimer: ReturnType<typeof setTimeout> | null = null;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as WindowWithWebkitAudio;
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

function ensureContext(): AudioContext | null {
  if (audioCtx) {
    return audioCtx;
  }
  const Ctor = getAudioContextConstructor();
  if (!Ctor) {
    return null;
  }
  try {
    audioCtx = new Ctor();
    return audioCtx;
  } catch {
    return null;
  }
}

function ensureMasterGain(ctx: AudioContext): GainNode | null {
  if (masterGain) {
    return masterGain;
  }
  try {
    const node = ctx.createGain();
    node.gain.setValueAtTime(isMutedState ? 0 : 1, ctx.currentTime);
    node.connect(ctx.destination);
    masterGain = node;
    return masterGain;
  } catch {
    return null;
  }
}

function applyMasterGain(): void {
  if (!audioCtx || !masterGain) {
    return;
  }
  const target = isMutedState ? 0 : 1;
  const now = audioCtx.currentTime;
  try {
    masterGain.gain.cancelScheduledValues(now);
    // 短时间常量立即平滑静音（包括正在衰减的长尾钟声）
    masterGain.gain.setTargetAtTime(target, now, 0.015);
  } catch {
    masterGain.gain.value = target;
  }
}

function applyAmbienceGain(): void {
  if (!audioCtx || !ambienceGain) {
    return;
  }
  const target = isMutedState ? 0 : 0.035;
  const now = audioCtx.currentTime;
  try {
    ambienceGain.gain.cancelScheduledValues(now);
    ambienceGain.gain.setTargetAtTime(target, now, 0.04);
  } catch {
    ambienceGain.gain.value = target;
  }
}

/**
 * 若 AudioContext 处于 suspended 状态，先尝试 resume 再于 running 后补执行音效回调
 */
function runWithRunningContext(
  callback: (ctx: AudioContext, dest: AudioNode) => void,
): void {
  if (isMutedState) {
    return;
  }
  const ctx = ensureContext();
  if (!ctx) {
    return;
  }
  const master = ensureMasterGain(ctx);
  if (!master) {
    return;
  }

  if (ctx.state === 'running') {
    callback(ctx, master);
    return;
  }

  if (ctx.state === 'suspended') {
    void ctx
      .resume()
      .then(() => {
        audioUnlocked = true;
        applyMasterGain();
        applyAmbienceGain();
        if (!isMutedState && ctx.state === 'running') {
          callback(ctx, master);
        }
      })
      .catch(() => {
        // 静默降级
      });
  }
}

export function isAudioUnlocked(): boolean {
  return audioUnlocked;
}

export function getMuted(): boolean {
  return isMutedState;
}

export function setMuted(muted: boolean): boolean {
  isMutedState = muted;
  applyMasterGain();
  applyAmbienceGain();
  return isMutedState;
}

export function toggleMute(): boolean {
  return setMuted(!isMutedState);
}

/**
 * 遵循浏览器自动播放策略：在用户首次交互点击时调用以解锁或恢复 AudioContext
 */
export function unlockAudio(): boolean {
  const ctx = ensureContext();
  if (!ctx) {
    return false;
  }
  ensureMasterGain(ctx);
  try {
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          audioUnlocked = true;
          applyMasterGain();
          applyAmbienceGain();
        })
        .catch(() => {
          // ignore
        });
    }
    audioUnlocked = true;
    applyMasterGain();
    applyAmbienceGain();
    return true;
  } catch {
    return false;
  }
}

function triggerFireplaceCrackle(): void {
  if (!ambienceRunning || !audioCtx || !ambienceGain || !masterGain) {
    return;
  }

  if (!isMutedState && audioCtx.state === 'running') {
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();

      // 极轻的木柴爆裂微声
      osc.type = 'triangle';
      const baseFreq = 90 + Math.random() * 140;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.045);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);

      const peak = 0.012 + Math.random() * 0.014;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // 忽略异常环境报错
    }
  }

  const nextDelay = 650 + Math.random() * 1900;
  crackleTimer = setTimeout(triggerFireplaceCrackle, nextDelay);
}

/**
 * 壁炉柴火微噪：低通滤波白噪声（~280Hz）叠加偶发低频爆裂颗粒，增益控制在 0.035
 */
export function startAmbience(): void {
  if (ambienceRunning) {
    applyMasterGain();
    applyAmbienceGain();
    return;
  }

  const ctx = ensureContext();
  if (!ctx) {
    return;
  }
  const master = ensureMasterGain(ctx);
  if (!master) {
    return;
  }

  try {
    const sampleRate = ctx.sampleRate;
    const durationSec = 3;
    const frameCount = sampleRate * durationSec;
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);

    // 生成略带温暖波动的白噪声
    let prev = 0;
    for (let i = 0; i < frameCount; i++) {
      const white = Math.random() * 2 - 1;
      prev = (prev + 0.04 * white) / 1.04;
      data[i] = white * 0.45 + prev * 1.4;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(isMutedState ? 0 : 0.035, ctx.currentTime);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();

    ambienceSource = source;
    ambienceFilter = filter;
    ambienceGain = gain;
    ambienceRunning = true;

    crackleTimer = setTimeout(triggerFireplaceCrackle, 800);
  } catch {
    ambienceRunning = false;
  }
}

export function stopAmbience(): void {
  ambienceRunning = false;
  if (crackleTimer !== null) {
    clearTimeout(crackleTimer);
    crackleTimer = null;
  }
  if (ambienceSource) {
    try {
      ambienceSource.stop();
      ambienceSource.disconnect();
    } catch {
      // 忽略已停止节点错误
    }
    ambienceSource = null;
  }
  if (ambienceFilter) {
    try {
      ambienceFilter.disconnect();
    } catch {
      // ignore
    }
    ambienceFilter = null;
  }
  if (ambienceGain) {
    try {
      ambienceGain.disconnect();
    } catch {
      // ignore
    }
    ambienceGain = null;
  }
}

/**
 * 纸页翻动声：带通滤波短噪声脉冲
 */
export function playPageFlip(): void {
  runWithRunningContext((ctx, dest) => {
    try {
      const now = ctx.currentTime;
      const duration = 0.13;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        channel[i] = Math.random() * 2 - 1;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(1900, now);
      bandpass.frequency.exponentialRampToValueAtTime(950, now + duration);
      bandpass.Q.setValueAtTime(1.2, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(dest);

      src.start(now);
      src.stop(now + duration);
    } catch {
      // 静默降级
    }
  });
}

/**
 * 拍桌重击：低频正弦 130Hz -> 42Hz 快速下扫 + 瞬态击桌噪声
 */
export function playSlamDesk(): void {
  runWithRunningContext((ctx, dest) => {
    try {
      const now = ctx.currentTime;

      // 1. 低频共振冲击体
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);

      oscGain.gain.setValueAtTime(0.36, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc.connect(oscGain);
      oscGain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.25);

      // 2. 瞬态木桌撞击声
      const noiseDur = 0.085;
      const bufferSize = Math.floor(ctx.sampleRate * noiseDur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buffer;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(720, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.28, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + noiseDur);

      noiseSrc.connect(lowpass);
      lowpass.connect(noiseGain);
      noiseGain.connect(dest);
      noiseSrc.start(now);
      noiseSrc.stop(now + noiseDur);
    } catch {
      // 静默降级
    }
  });
}

/**
 * 唱票 / 昼夜钟声：440Hz, 880Hz, 1318Hz 多谐波衰减
 */
export function playBellChime(): void {
  runWithRunningContext((ctx, dest) => {
    try {
      const now = ctx.currentTime;
      const partials: Array<{ freq: number; peak: number; decay: number }> = [
        { freq: 440, peak: 0.14, decay: 1.55 },
        { freq: 880, peak: 0.075, decay: 1.05 },
        { freq: 1318, peak: 0.045, decay: 0.75 },
      ];

      for (const p of partials) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(p.peak, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

        osc.connect(gain);
        gain.connect(dest);

        osc.start(now);
        osc.stop(now + p.decay + 0.02);
      }
    } catch {
      // 静默降级
    }
  });
}
