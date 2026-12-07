import { AICaptainStyle } from '../types/editor';

/**
 * Generates a warm, studio-clean low-volume background music WAV track in milliseconds
 * tailored to Vlog, Podcast, Talking Head, or Live videos, so AI Captain mixes seamlessly
 * into playback and OfflineAudioContext MP4 exports without external network latency.
 */
export function createLowVolumeBgmWavUrl(
  durationSec: number,
  style: AICaptainStyle = 'vlog'
): string {
  const sampleRate = 22050;
  // Cap synthesized loop to 30s or durationSec (AudioBufferSource / Editor can loop or play smoothly)
  const lenSec = Math.min(Math.max(6, Math.ceil(durationSec)), 45);
  const numSamples = lenSec * sampleRate;
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataSize = numSamples * numChannels * bytesPerSample;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  // Chord progressions tailored to creator style
  const chords =
    style === 'podcast'
      ? [
          [220.0, 261.63, 329.63], // Am
          [196.0, 246.94, 293.66], // G
          [174.61, 220.0, 261.63], // F
          [164.81, 246.94, 329.63], // Em
        ]
      : style === 'talking-head'
      ? [
          [261.63, 329.63, 392.0], // C
          [220.0, 261.63, 329.63], // Am
          [174.61, 220.0, 261.63], // F
          [196.0, 246.94, 392.0], // G
        ]
      : [
          [261.63, 329.63, 392.0, 493.88], // Cmaj7
          [220.0, 261.63, 329.63, 392.0], // Am7
          [174.61, 220.0, 261.63, 329.63], // Fmaj7
          [196.0, 246.94, 293.66, 349.23], // G7
        ];

  const barDur = style === 'live' || style === 'vlog' ? 2.0 : 3.0;

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const barIdx = Math.floor(t / barDur) % chords.length;
    const barLocal = (t % barDur) / barDur;
    const chord = chords[barIdx];

    // Smooth pad envelope + subtle rhythmic pulse
    const padEnv = Math.sin(Math.min(1, barLocal * 4) * Math.PI * 0.5) * (1 - 0.12 * barLocal);
    let padL = 0;
    let padR = 0;
    for (let n = 0; n < chord.length; n++) {
      const freq = chord[n];
      const wave = Math.sin(2 * Math.PI * freq * t) * 0.65 + Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.35;
      if (n % 2 === 0) padL += wave;
      else padR += wave;
    }
    padL /= Math.max(1, chord.length * 0.6);
    padR /= Math.max(1, chord.length * 0.6);

    // Soft rhythmic lo-fi pulse for Vlog / Live energy
    const beat = (t * 2) % 1;
    const pulse = style === 'podcast' ? 0 : Math.exp(-beat * 12) * Math.sin(2 * Math.PI * 98 * t) * 0.28;

    // Overall fade-in / fade-out
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, (lenSec - t) / 1.0);
    const masterGain = 0.22 * padEnv * fadeIn * fadeOut;

    const sampleL = Math.max(-1, Math.min(1, (padL * masterGain) + pulse * 0.35));
    const sampleR = Math.max(-1, Math.min(1, (padR * masterGain) + pulse * 0.35));

    view.setInt16(offset, Math.round(sampleL * 32767), true);
    view.setInt16(offset + 2, Math.round(sampleR * 32767), true);
    offset += 4;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

const songUrlCache = new Map<string, string>();
const sfxUrlCache = new Map<string, string>();

/**
 * Generates a unique musical groove WAV for any of the 40 Trending Songs (cached per track ID).
 */
export function createTrendingSongWavUrl(
  trackId: string,
  bpm = 112,
  rootHz = 220,
  mood: 'upbeat' | 'chill' | 'cinematic' | 'trap' | 'pop' = 'upbeat'
): string {
  const existing = songUrlCache.get(trackId);
  if (existing) return existing;

  const sampleRate = 22050;
  const lenSec = 10;
  const numSamples = lenSec * sampleRate;
  const buffer = new ArrayBuffer(44 + numSamples * 4);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 4, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 4, true);

  const scaleIntervals =
    mood === 'chill'
      ? [1, 1.189, 1.335, 1.498, 1.782]
      : mood === 'cinematic'
      ? [1, 1.122, 1.335, 1.498, 1.682]
      : mood === 'trap'
      ? [1, 1.059, 1.335, 1.498, 1.587]
      : [1, 1.122, 1.26, 1.498, 1.682];

  const beatSec = 60 / Math.max(70, Math.min(160, bpm));
  let offset = 44;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const beatIndex = Math.floor(t / beatSec);
    const beatLocal = (t % beatSec) / beatSec;

    // Kick drum on beats
    const kickEnv = Math.exp(-beatLocal * 14);
    const kickFreq = 54 + 85 * Math.exp(-beatLocal * 24);
    const kick = Math.sin(2 * Math.PI * kickFreq * t) * kickEnv * (mood === 'chill' ? 0.25 : 0.42);

    // Melodic pluck / arp
    const noteRatio = scaleIntervals[beatIndex % scaleIntervals.length];
    const melodyFreq = rootHz * noteRatio * (beatIndex % 8 === 7 ? 1.5 : 1);
    const noteEnv = Math.exp(-beatLocal * 5.5);
    const lead =
      (Math.sin(2 * Math.PI * melodyFreq * t) * 0.65 +
        Math.sin(2 * Math.PI * melodyFreq * 2 * t) * 0.2) *
      noteEnv *
      0.34;

    // Warm sub bass
    const bassFreq = rootHz * 0.5 * scaleIntervals[Math.floor(beatIndex / 4) % 3];
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * 0.22;

    // Crisp hi-hat
    const hatLocal = ((t * 2) % beatSec) / beatSec;
    const hatNoise = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * Math.exp(-hatLocal * 28) * 0.08;

    const fade = Math.min(1, t / 0.15) * Math.min(1, (lenSec - t) / 0.25);
    const l = Math.max(-1, Math.min(1, (kick + lead * 0.9 + bass + hatNoise) * fade));
    const r = Math.max(-1, Math.min(1, (kick + lead * 1.1 + bass - hatNoise * 0.8) * fade));

    view.setInt16(offset, Math.round(l * 32767), true);
    view.setInt16(offset + 2, Math.round(r * 32767), true);
    offset += 4;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  songUrlCache.set(trackId, url);
  return url;
}

/**
 * Generates crisp synthesized WAV sound effects (Whoosh, Boom, Pop, Bell, Glitch, Shutter, etc.)
 */
export function createSoundFxWavUrl(
  fxId: string,
  kind: 'whoosh' | 'boom' | 'pop' | 'bell' | 'rise' | 'glitch' | 'click' | 'ding',
  pitchFactor = 1.0
): string {
  const existing = sfxUrlCache.get(fxId);
  if (existing) return existing;

  const sampleRate = 22050;
  const lenSec = kind === 'boom' || kind === 'bell' || kind === 'rise' ? 1.8 : 0.9;
  const numSamples = Math.round(lenSec * sampleRate);
  const buffer = new ArrayBuffer(44 + numSamples * 4);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 4, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 4, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const p = t / lenSec;
    const noise = ((Math.sin(i * 78.233) * 43758.5453) % 1) * 2 - 1;
    let sig = 0;

    if (kind === 'whoosh') {
      const env = Math.sin(Math.PI * p) * Math.exp(-Math.abs(p - 0.45) * 3.5);
      sig = (noise * 0.55 + Math.sin(2 * Math.PI * (220 + 600 * p) * pitchFactor * t) * 0.25) * env;
    } else if (kind === 'boom') {
      const env = Math.exp(-t * 2.8);
      const f = (120 * Math.exp(-t * 6) + 38) * pitchFactor;
      sig = (Math.sin(2 * Math.PI * f * t) * 0.85 + noise * Math.exp(-t * 14) * 0.35) * env;
    } else if (kind === 'pop') {
      const env = Math.exp(-t * 22);
      const f = (380 + 520 * Math.exp(-t * 35)) * pitchFactor;
      sig = Math.sin(2 * Math.PI * f * t) * env * 0.9;
    } else if (kind === 'bell' || kind === 'ding') {
      const env = Math.exp(-t * (kind === 'ding' ? 4.2 : 2.4));
      const f = (kind === 'ding' ? 1046.5 : 880) * pitchFactor;
      sig =
        (Math.sin(2 * Math.PI * f * t) * 0.65 +
          Math.sin(2 * Math.PI * f * 2 * t) * 0.25 +
          Math.sin(2 * Math.PI * f * 2.98 * t) * 0.12) *
        env;
    } else if (kind === 'rise') {
      const env = Math.pow(p, 1.4) * Math.min(1, (1 - p) * 14);
      const f = (140 + 1100 * p * p) * pitchFactor;
      sig = (Math.sin(2 * Math.PI * f * t) * 0.6 + noise * 0.25) * env;
    } else if (kind === 'glitch') {
      const gate = Math.floor(t * 28) % 3 === 0 ? 1 : 0.2;
      const env = Math.exp(-t * 4.5) * gate;
      sig = (Math.sign(Math.sin(2 * Math.PI * (340 * pitchFactor) * t)) * 0.4 + noise * 0.5) * env;
    } else {
      const env = Math.exp(-t * 40);
      sig = (Math.sin(2 * Math.PI * (1400 * pitchFactor) * t) * 0.6 + noise * 0.4) * env;
    }

    const clamped = Math.max(-1, Math.min(1, sig * 0.78));
    view.setInt16(offset, Math.round(clamped * 32767), true);
    view.setInt16(offset + 2, Math.round(clamped * 32767), true);
    offset += 4;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  sfxUrlCache.set(fxId, url);
  return url;
}

function decodePcmWav(base64: string): { sampleRate: number; samples: Float32Array } | null {
  try {
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (bytes.length < 44) return null;

    const view = new DataView(bytes.buffer);
    let sampleRate = 24000;
    let numChannels = 1;
    let bitsPerSample = 16;
    let dataOffset = 44;
    let dataSize = bytes.length - 44;

    // Walk RIFF chunks cleanly so non-44-byte headers parse accurately
    let pos = 12;
    while (pos + 8 <= bytes.length) {
      const chunkId = String.fromCharCode(
        bytes[pos],
        bytes[pos + 1],
        bytes[pos + 2],
        bytes[pos + 3]
      );
      const chunkSize = view.getUint32(pos + 4, true);
      if (chunkId === 'fmt ' && pos + 24 <= bytes.length) {
        numChannels = view.getUint16(pos + 10, true) || 1;
        sampleRate = view.getUint32(pos + 12, true) || 24000;
        bitsPerSample = view.getUint16(pos + 22, true) || 16;
      } else if (chunkId === 'data') {
        dataOffset = pos + 8;
        dataSize = Math.min(chunkSize, bytes.length - dataOffset);
        break;
      }
      pos += 8 + chunkSize + (chunkSize % 2);
    }

    const bytesPerFrame = Math.max(1, numChannels * (bitsPerSample / 8));
    const frameCount = Math.floor(dataSize / bytesPerFrame);
    const mono = new Float32Array(frameCount);

    for (let i = 0; i < frameCount; i++) {
      const framePos = dataOffset + i * bytesPerFrame;
      if (bitsPerSample === 16 && framePos + 1 < bytes.length) {
        mono[i] = view.getInt16(framePos, true) / 32768;
      } else if (bitsPerSample === 8 && framePos < bytes.length) {
        mono[i] = (bytes[framePos] - 128) / 128;
      }
    }

    return { sampleRate, samples: mono };
  } catch {
    return null;
  }
}

/**
 * Joins sequential 1-minute TTS WAV commentary chunks at exact minute offsets
 * into a single continuous WAV Blob URL (supports up to 10+ minutes cleanly).
 */
export function stitchWavChunksToSingleWavUrl(
  chunks: { offsetSec: number; audioBase64: string }[],
  totalDurationSec: number
): string {
  const outSampleRate = 24000;
  const totalSamples = Math.max(outSampleRate, Math.ceil(totalDurationSec * outSampleRate));
  const mixed = new Float32Array(totalSamples);

  for (const ch of chunks) {
    if (!ch.audioBase64) continue;
    const parsed = decodePcmWav(ch.audioBase64);
    if (!parsed || parsed.samples.length === 0) continue;

    const startSample = Math.max(0, Math.round(ch.offsetSec * outSampleRate));
    const srcRatio = parsed.sampleRate / outSampleRate;
    const targetLen = Math.floor(parsed.samples.length / srcRatio);
    const fadeLen = Math.min(600, Math.floor(targetLen / 6));

    for (let i = 0; i < targetLen; i++) {
      const dstIdx = startSample + i;
      if (dstIdx >= totalSamples) break;
      const srcPos = i * srcRatio;
      const idx0 = Math.floor(srcPos);
      const idx1 = Math.min(parsed.samples.length - 1, idx0 + 1);
      const frac = srcPos - idx0;
      let val = parsed.samples[idx0] * (1 - frac) + parsed.samples[idx1] * frac;
      if (i < fadeLen) val *= i / fadeLen;
      else if (i > targetLen - fadeLen) val *= Math.max(0, (targetLen - i) / fadeLen);
      mixed[dstIdx] = Math.max(-1, Math.min(1, mixed[dstIdx] + val));
    }
  }

  const dataSize = totalSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, outSampleRate, true);
  view.setUint32(28, outSampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < totalSamples; i++) {
    view.setInt16(offset, Math.round(mixed[i] * 32767), true);
    offset += 2;
  }

  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

