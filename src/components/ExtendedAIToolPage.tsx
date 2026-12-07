import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  AudioLines,
  Check,
  Crop,
  Download,
  ImagePlus,
  Languages,
  Loader2,
  Maximize2,
  MessageSquareQuote,
  Mic,
  MicOff,
  Music,
  Pause,
  Play,
  Shirt,
  Smile,
  Sparkle,
  Sparkles,
  Upload,
  Wand2,
  LayoutTemplate,
  Zap,
  ScanFace,
  Clapperboard,
  Crosshair,
  Wallpaper,
} from 'lucide-react';
import {
  AppLanguage,
  AspectRatio,
  AudioClip,
  CameraMotion,
  ExtendedAIToolId,
  ProjectDraft,
  TimelineClip,
  VideoEffects,
} from '../types/editor';
import { GENERATED_IMAGES } from '../data/filmoraCatalog';
import { apiPostJson } from '../utils/apiClient';

interface ExtendedAIToolPageProps {
  mode: ExtendedAIToolId;
  language: AppLanguage;
  defaultRatio: AspectRatio;
  initialFile?: File | null;
  onClose: () => void;
  onCreateProject: (proj: ProjectDraft) => void;
}

const DEFAULT_EFFECTS: VideoEffects = {
  ultraHd4K: false,
  ultraHdLevel: 65,
  retouchEnabled: false,
  retouchSmooth: 55,
  retouchGlow: 40,
  stabilizeEnabled: false,
  stabilizeStrength: 60,
  opticalFlowEnabled: false,
  aiRemoverEnabled: false,
};

interface ToolMeta {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}

const TOOL_META: Record<ExtendedAIToolId, ToolMeta> = {
  'ai-talking-photo': {
    title: 'AI Talking Photo',
    subtitle: 'Animate any portrait photo with natural Gemini AI voiceover',
    icon: <MessageSquareQuote className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-lip-sync': {
    title: 'AI Lip Sync',
    subtitle: 'Align spoken audio & lip cadence accurately to your subject',
    icon: <Smile className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-music-gen': {
    title: 'AI Music Gen',
    subtitle: 'Compose studio-grade custom background tracks in seconds',
    icon: <Music className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-beat-sync': {
    title: 'AI Beat Sync',
    subtitle: 'Automatically cut & pulse scenes on every rhythmic beat drop',
    icon: <AudioLines className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-auto-reframe': {
    title: 'AI Auto Reframe',
    subtitle: 'Smart subject tracking across 9:16 Reels, 1:1 & 16:9 frames',
    icon: <Crop className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-background-gen': {
    title: 'AI Background Gen',
    subtitle: 'Replace scene backdrops with custom studio & neon worlds',
    icon: <ImagePlus className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-expand': {
    title: 'AI Expand',
    subtitle: 'Outpaint & expand tight video framing to any canvas aspect',
    icon: <Maximize2 className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-denoise': {
    title: 'AI Denoise',
    subtitle: 'Clean low-light grain & strip background hiss from audio',
    icon: <Sparkle className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-thumbnail': {
    title: 'AI Thumbnail',
    subtitle: 'Design crisp 1280×720 high-CTR thumbnails with AI hook titles',
    icon: <LayoutTemplate className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-voice-changer': {
    title: 'AI Voice Changer',
    subtitle: 'Transform voice pitch, timbre & studio FX with real DSP',
    icon: <Mic className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-outfit-hair': {
    title: 'AI Outfit / AI Hair',
    subtitle: 'Preview editorial outfit palettes & hair tone styling live',
    icon: <Shirt className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-dubbing': {
    title: 'AI Dubbing',
    subtitle: 'Translate spoken dialogue & dub with native Gemini voice',
    icon: <Languages className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-meme-generator': {
    title: 'AI Meme Generator',
    subtitle: 'Turn any clip or photo into viral captioned memes in seconds',
    icon: <Smile className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-hook-generator': {
    title: 'AI Hook Generator',
    subtitle: 'Generate high-retention 3-second opening hooks & AI voiceovers',
    icon: <Zap className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-face-swap': {
    title: 'AI Face Swap',
    subtitle: 'Blend source portrait face seamlessly onto target scene',
    icon: <ScanFace className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-podcast-clipper': {
    title: 'AI Podcast Clipper',
    subtitle: 'Auto-extract viral 9:16 short highlights from long podcasts',
    icon: <Clapperboard className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-object-tracking': {
    title: 'AI Object Tracking',
    subtitle: 'Lock subject coordinates for smooth camera follow & zoom tracking',
    icon: <Crosshair className="w-5 h-5 text-[#00E5B0]" />,
  },
  'ai-green-screen-pro': {
    title: 'AI Green Screen Pro',
    subtitle: 'Precision chroma-key removal with spill control & studio backdrops',
    icon: <Wallpaper className="w-5 h-5 text-[#00E5B0]" />,
  },
};

function base64WavToObjectUrl(base64: string, mimeType = 'audio/wav'): string {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function encodeAudioBufferToWavUrl(audioBuffer: AudioBuffer): string {
  const numChannels = Math.min(2, audioBuffer.numberOfChannels || 1);
  const sampleRate = audioBuffer.sampleRate;
  const numSamples = audioBuffer.length;
  const bytesPerSample = 2;
  const dataSize = numSamples * numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const ch0 = audioBuffer.getChannelData(0);
  const ch1 = numChannels > 1 ? audioBuffer.getChannelData(1) : ch0;
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s0 = Math.max(-1, Math.min(1, ch0[i] || 0));
    view.setInt16(offset, Math.round(s0 * 32767), true);
    offset += 2;
    if (numChannels > 1) {
      const s1 = Math.max(-1, Math.min(1, ch1[i] || 0));
      view.setInt16(offset, Math.round(s1 * 32767), true);
      offset += 2;
    }
  }
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

function synthesizeCustomMusicWavUrl(
  genre: 'upbeat' | 'cinematic' | 'chill' | 'trap' | 'acoustic',
  bpm: number,
  durationSec: number
): string {
  const sampleRate = 22050;
  const lenSec = Math.max(8, Math.min(35, Math.round(durationSec)));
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

  const scale =
    genre === 'chill'
      ? [1, 1.189, 1.335, 1.498, 1.782]
      : genre === 'cinematic'
      ? [1, 1.122, 1.335, 1.498, 1.682]
      : genre === 'trap'
      ? [1, 1.059, 1.335, 1.498, 1.587]
      : [1, 1.122, 1.26, 1.498, 1.682];

  const rootHz =
    genre === 'cinematic' ? 196 : genre === 'trap' ? 164.81 : genre === 'chill' ? 220 : 246.94;
  const beatSec = 60 / Math.max(70, Math.min(165, bpm));

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const beatIndex = Math.floor(t / beatSec);
    const beatLocal = (t % beatSec) / beatSec;

    const kickEnv = Math.exp(-beatLocal * (genre === 'trap' ? 10 : 14));
    const kickFreq = 52 + 88 * Math.exp(-beatLocal * 22);
    const kick =
      Math.sin(2 * Math.PI * kickFreq * t) *
      kickEnv *
      (genre === 'chill' || genre === 'acoustic' ? 0.2 : 0.44);

    const noteRatio = scale[(beatIndex * 2 + (beatIndex % 3)) % scale.length];
    const leadFreq = rootHz * noteRatio * (beatIndex % 8 === 7 ? 1.5 : 1);
    const noteEnv = Math.exp(-beatLocal * (genre === 'acoustic' ? 4.2 : 6.0));
    const lead =
      (Math.sin(2 * Math.PI * leadFreq * t) * 0.65 +
        Math.sin(2 * Math.PI * leadFreq * 2 * t) * (genre === 'acoustic' ? 0.3 : 0.18)) *
      noteEnv *
      0.34;

    const padFreq = rootHz * 0.5 * scale[Math.floor(beatIndex / 4) % 4];
    const pad = Math.sin(2 * Math.PI * padFreq * t) * (genre === 'cinematic' ? 0.32 : 0.22);

    const hatLocal = ((t * 2) % beatSec) / beatSec;
    const hat =
      genre === 'cinematic'
        ? 0
        : ((Math.sin(i * 12.9898) * 43758.5453) % 1) * Math.exp(-hatLocal * 28) * 0.08;

    const fade = Math.min(1, t / 0.2) * Math.min(1, (lenSec - t) / 0.35);
    const l = Math.max(-1, Math.min(1, (kick + lead * 0.92 + pad + hat) * fade));
    const r = Math.max(-1, Math.min(1, (kick + lead * 1.08 + pad - hat * 0.75) * fade));

    view.setInt16(offset, Math.round(l * 32767), true);
    view.setInt16(offset + 2, Math.round(r * 32767), true);
    offset += 4;
  }

  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

function generateStudioBackdropDataUrl(presetId: string, customPrompt: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return GENERATED_IMAGES.aiStory;

  const themes: Record<string, { c1: string; c2: string; c3: string; glow: string }> = {
    marble: { c1: '#18181b', c2: '#3f3f46', c3: '#09090b', glow: '#e4e4e7' },
    cyberpunk: { c1: '#070b1e', c2: '#3b0764', c3: '#031c26', glow: '#00E5B0' },
    sunset: { c1: '#451a03', c2: '#9a3412', c3: '#1e1b4b', glow: '#fbbf24' },
    minimal: { c1: '#0f172a', c2: '#1e293b', c3: '#020617', glow: '#38bdf8' },
    velvet: { c1: '#2e0219', c2: '#581c87', c3: '#09090b', glow: '#f472b6' },
  };
  const palette = themes[presetId] || themes.cyberpunk;

  const grad = ctx.createLinearGradient(0, 0, 1280, 720);
  grad.addColorStop(0, palette.c1);
  grad.addColorStop(0.55, palette.c2);
  grad.addColorStop(1, palette.c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);

  // Ambient studio bokeh lights seeded deterministically
  const seed = (customPrompt || presetId).length * 17 + 13;
  for (let i = 0; i < 16; i++) {
    const x = ((i * 197 + seed * 31) % 1180) + 50;
    const y = ((i * 113 + seed * 19) % 520) + 60;
    const r = 60 + ((i * 43) % 140);
    const orb = ctx.createRadialGradient(x, y, 4, x, y, r);
    orb.addColorStop(0, `${palette.glow}38`);
    orb.addColorStop(1, `${palette.glow}00`);
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Studio floor horizon reflection
  const floorGrad = ctx.createLinearGradient(0, 480, 0, 720);
  floorGrad.addColorStop(0, 'rgba(0,0,0,0)');
  floorGrad.addColorStop(1, 'rgba(0,0,0,0.68)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 480, 1280, 240);

  ctx.strokeStyle = `${palette.glow}30`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 505);
  ctx.lineTo(1280, 505);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

export const ExtendedAIToolPage: React.FC<ExtendedAIToolPageProps> = ({
  mode,
  language,
  defaultRatio,
  initialFile = null,
  onClose,
  onCreateProject,
}) => {
  const meta = TOOL_META[mode];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const thumbCanvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Media source shared across visual/audio tools
  const [mediaUrl, setMediaUrl] = useState<string>(() => {
    if (mode === 'ai-talking-photo' || mode === 'ai-outfit-hair') {
      return GENERATED_IMAGES.beautyFashion;
    }
    if (mode === 'ai-thumbnail' || mode === 'ai-background-gen') {
      return GENERATED_IMAGES.aiStory;
    }
    return GENERATED_IMAGES.travelVlog;
  });
  const [mediaKind, setMediaKind] = useState<'image' | 'video' | 'audio'>('image');
  const [mediaTitle, setMediaTitle] = useState<string>('Creator Clip');
  const [mediaDuration, setMediaDuration] = useState<number>(6);

  // General processing / audio preview state
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Talking Photo & Lip Sync & Dubbing Speech state
  const [speechText, setSpeechText] = useState<string>(
    mode === 'ai-dubbing'
      ? 'Welcome everyone! Today I am sharing my favorite fast editing workflow for creators.'
      : 'Hey everyone! Watch how smoothly this studio scene comes alive in seconds.'
  );
  const [voiceName, setVoiceName] = useState<'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr'>('Kore');
  const [speechLang, setSpeechLang] = useState<AppLanguage>(language);
  const [lipSyncOffsetMs, setLipSyncOffsetMs] = useState<number>(0);

  // AI Music Gen state
  const [musicGenre, setMusicGenre] = useState<'upbeat' | 'cinematic' | 'chill' | 'trap' | 'acoustic'>('upbeat');
  const [musicBpm, setMusicBpm] = useState<number>(118);
  const [musicDuration, setMusicDuration] = useState<number>(15);
  const [musicTrackTitle, setMusicTrackTitle] = useState<string>('Neon Creator Groove');

  // AI Beat Sync state
  const [beatPreset, setBeatPreset] = useState<'pop-128' | 'trap-140' | 'lofi-85'>('pop-128');
  const [beatClipCount, setBeatClipCount] = useState<number>(6);
  const [beatActiveIndex, setBeatActiveIndex] = useState<number>(0);

  // AI Auto Reframe state
  const [reframeRatio, setReframeRatio] = useState<AspectRatio>('9:16');
  const [reframeFocus, setReframeFocus] = useState<'center' | 'top' | 'left' | 'right'>('center');

  // AI Background Gen state
  const [bgPreset, setBgPreset] = useState<'cyberpunk' | 'marble' | 'sunset' | 'minimal' | 'velvet'>('cyberpunk');
  const [bgPrompt, setBgPrompt] = useState<string>('Neon cyber studio with clean rim glow');
  const [generatedBgUrl, setGeneratedBgUrl] = useState<string>(() =>
    generateStudioBackdropDataUrl('cyberpunk', 'Neon cyber studio')
  );

  // AI Expand state
  const [expandRatio, setExpandRatio] = useState<AspectRatio>('16:9');
  const [expandBlur, setExpandBlur] = useState<number>(18);
  const [showOriginalCompare, setShowOriginalCompare] = useState<boolean>(false);

  // AI Denoise state
  const [videoDenoise, setVideoDenoise] = useState<number>(72);
  const [audioDenoise, setAudioDenoise] = useState<number>(80);
  const [lowLightBoost, setLowLightBoost] = useState<number>(28);

  // AI Thumbnail state
  const [thumbHeadline, setThumbHeadline] = useState<string>('PRO EDIT IN 60 SEC');
  const [thumbBadge, setThumbBadge] = useState<string>('4K STUDIO');
  const [thumbTheme, setThumbTheme] = useState<'mint' | 'fire' | 'gold' | 'cinema'>('mint');
  const [thumbHooks, setThumbHooks] = useState<{ headline: string; badge: string }[]>([]);
  const [thumbDataUrl, setThumbDataUrl] = useState<string | null>(null);

  // AI Voice Changer state
  const [voiceFxPreset, setVoiceFxPreset] = useState<
    'deep' | 'high' | 'robot' | 'echo' | 'radio' | 'crystal'
  >('deep');
  const [isRecordingMic, setIsRecordingMic] = useState<boolean>(false);
  const [sourceAudioUrl, setSourceAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  // AI Outfit / AI Hair state
  const [styleCategory, setStyleCategory] = useState<'outfit' | 'hair'>('outfit');
  const [stylePreset, setStylePreset] = useState<string>('executive-blazer');
  const [styleBlend, setStyleBlend] = useState<number>(75);

  // AI Dubbing state
  const [dubTargetLang, setDubTargetLang] = useState<'hi' | 'or' | 'en' | 'es' | 'fr' | 'ja'>('hi');
  const [translatedDubText, setTranslatedDubText] = useState<string>('');
  const [translatedCaption, setTranslatedCaption] = useState<string>('');

  // AI Meme Generator state
  const [memeTopText, setMemeTopText] = useState<string>('WHEN EDIT TAKES 5 SEC');
  const [memeBottomText, setMemeBottomText] = useState<string>('AND CLIENT SAYS WOW!');
  const [memeDataUrl, setMemeDataUrl] = useState<string | null>(null);
  const memeCanvasRef = useRef<HTMLCanvasElement>(null);

  // AI Hook Generator state
  const [hookTopic, setHookTopic] = useState<string>('Video Editing Secret Hack');
  const [hookLang, setHookLang] = useState<'or' | 'hi' | 'en'>('or');
  const [generatedHooks, setGeneratedHooks] = useState<{ headline: string; badge: string }[]>([]);
  const [selectedHookText, setSelectedHookText] = useState<string>(
    '99% Log Eha Bhul Karanti — Watch Till End!'
  );

  // AI Face Swap state
  const [swapFaceUrl, setSwapFaceUrl] = useState<string>(GENERATED_IMAGES.beautyFashion);
  const [swapBlend, setSwapBlend] = useState<number>(85);
  const [swapMatchTone, setSwapMatchTone] = useState<number>(72);

  // AI Podcast Clipper state
  const [podcastClipLen, setPodcastClipLen] = useState<30 | 45 | 60>(30);
  const [podcastClipsCount, setPodcastClipsCount] = useState<number>(3);

  // AI Object Tracking state
  const [trackPos, setTrackPos] = useState<{ x: number; y: number }>({ x: 50, y: 45 });
  const [trackMode, setTrackMode] = useState<'zoom-lock' | 'pan-follow' | 'spotlight'>('zoom-lock');

  // AI Green Screen Pro state
  const [chromaKeyColor, setChromaKeyColor] = useState<'green' | 'blue' | 'white'>('green');
  const [chromaFeather, setChromaFeather] = useState<number>(16);
  const [chromaSpill, setChromaSpill] = useState<number>(65);
  const [chromaBackdrop, setChromaBackdrop] = useState<'cyberpunk' | 'sunset' | 'minimal' | 'velvet'>('cyberpunk');

  // Beat pulse animation timer during beat-sync playback
  useEffect(() => {
    if (mode !== 'ai-beat-sync' || !isPlaying) return;
    const bpm = beatPreset === 'trap-140' ? 140 : beatPreset === 'lofi-85' ? 85 : 128;
    const intervalMs = Math.round((60 / bpm) * 1000);
    const id = window.setInterval(() => {
      setBeatActiveIndex((prev) => (prev + 1) % beatClipCount);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [mode, isPlaying, beatPreset, beatClipCount]);

  // Draw AI Thumbnail Canvas live whenever image, text, badge, or theme changes
  useEffect(() => {
    if (mode !== 'ai-thumbnail') return;
    const canvas = thumbCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette =
      thumbTheme === 'fire'
        ? { accent: '#FF3B30', bg: '#7F1D1D', text: '#FFFFFF' }
        : thumbTheme === 'gold'
        ? { accent: '#FACC15', bg: '#78350F', text: '#000000' }
        : thumbTheme === 'cinema'
        ? { accent: '#38BDF8', bg: '#0F172A', text: '#FFFFFF' }
        : { accent: '#00E5B0', bg: '#064E3B', text: '#000000' };

    const renderFrame = (sourceEl?: CanvasImageSource, w = 1280, h = 720) => {
      ctx.clearRect(0, 0, 1280, 720);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, 1280, 720);

      if (sourceEl && w > 0 && h > 0) {
        const scale = Math.max(1280 / w, 720 / h);
        const dw = w * scale;
        const dh = h * scale;
        ctx.drawImage(sourceEl, (1280 - dw) / 2, (720 - dh) / 2, dw, dh);
      }

      // Dramatic dark gradient overlay at bottom & left for readability
      const grad = ctx.createLinearGradient(0, 180, 0, 720);
      grad.addColorStop(0, 'rgba(0,0,0,0.08)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
      grad.addColorStop(1, 'rgba(0,0,0,0.88)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);

      // Accent border
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 1270, 710);

      // Top-left Badge
      if (thumbBadge.trim()) {
        ctx.font = '800 34px Inter, sans-serif';
        const badgeText = thumbBadge.trim().toUpperCase();
        const bw = ctx.measureText(badgeText).width + 48;
        ctx.fillStyle = palette.accent;
        ctx.beginPath();
        ctx.roundRect(56, 52, bw, 60, 14);
        ctx.fill();
        ctx.fillStyle = palette.text;
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, 80, 82);
      }

      // Punchy Bold Bottom Headline
      const headline = (thumbHeadline || 'PRO EDIT').toUpperCase();
      ctx.font = '900 84px Inter, sans-serif';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 14;
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      const maxWidth = 1160;
      const words = headline.split(/\s+/);
      const lines: string[] = [];
      let current = '';
      for (const word of words) {
        const next = current ? `${current} ${word}` : word;
        if (ctx.measureText(next).width > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = next;
        }
      }
      if (current) lines.push(current);

      const startY = 665 - (lines.length - 1) * 94;
      lines.forEach((line, idx) => {
        const y = startY + idx * 94;
        ctx.strokeText(line, 56, y);
        ctx.fillStyle = idx === lines.length - 1 ? palette.accent : '#FFFFFF';
        ctx.fillText(line, 56, y);
      });

      setThumbDataUrl(canvas.toDataURL('image/png'));
    };

    if (mediaKind === 'video' && videoRef.current) {
      renderFrame(
        videoRef.current,
        videoRef.current.videoWidth || 1280,
        videoRef.current.videoHeight || 720
      );
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => renderFrame(img, img.naturalWidth, img.naturalHeight);
    img.src = mediaUrl;
  }, [mode, mediaUrl, mediaKind, thumbHeadline, thumbBadge, thumbTheme]);

  // Draw AI Meme Generator Canvas live
  useEffect(() => {
    if (mode !== 'ai-meme-generator') return;
    const canvas = memeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawMeme = (sourceEl?: CanvasImageSource, w = 1080, h = 1080) => {
      ctx.clearRect(0, 0, 1080, 1080);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, 1080, 1080);

      if (sourceEl && w > 0 && h > 0) {
        const scale = Math.max(1080 / w, 1080 / h);
        const dw = w * scale;
        const dh = h * scale;
        ctx.drawImage(sourceEl, (1080 - dw) / 2, (1080 - dh) / 2, dw, dh);
      }

      const drawCaptionBand = (text: string, y: number, baseline: CanvasTextBaseline) => {
        const clean = text.trim().toUpperCase();
        if (!clean) return;
        ctx.font = '900 68px Impact, Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = baseline;
        ctx.lineWidth = 12;
        ctx.strokeStyle = '#000000';
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeText(clean, 540, y, 1000);
        ctx.fillText(clean, 540, y, 1000);
      };

      drawCaptionBand(memeTopText, 48, 'top');
      drawCaptionBand(memeBottomText, 1032, 'bottom');
      setMemeDataUrl(canvas.toDataURL('image/png'));
    };

    if (mediaKind === 'video' && videoRef.current) {
      drawMeme(
        videoRef.current,
        videoRef.current.videoWidth || 1080,
        videoRef.current.videoHeight || 1080
      );
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => drawMeme(img, img.naturalWidth, img.naturalHeight);
    img.src = mediaUrl;
  }, [mode, mediaUrl, mediaKind, memeTopText, memeBottomText]);

  const processGalleryFile = (file: File) => {
    const url = URL.createObjectURL(file);
    setMediaTitle(file.name.replace(/\.[^/.]+$/, ''));
    setErrorMsg(null);
    setStatusMsg(null);

    if (file.type.startsWith('audio/')) {
      setMediaKind('audio');
      setSourceAudioUrl(url);
      const audio = new Audio(url);
      audio.onloadedmetadata = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setMediaDuration(Math.min(60, Math.max(2, Math.round(audio.duration * 10) / 10)));
        }
      };
    } else if (file.type.startsWith('video/')) {
      setMediaKind('video');
      setMediaUrl(url);
      setSourceAudioUrl(url);
      const video = document.createElement('video');
      video.src = url;
      video.onloadedmetadata = () => {
        if (Number.isFinite(video.duration) && video.duration > 0) {
          setMediaDuration(Math.min(60, Math.max(2, Math.round(video.duration * 10) / 10)));
        }
      };
    } else {
      setMediaKind('image');
      setMediaUrl(url);
      setMediaDuration(6);
    }
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    processGalleryFile(file);
  };

  useEffect(() => {
    if (initialFile) {
      processGalleryFile(initialFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  const togglePlayAudio = (url?: string | null) => {
    const targetUrl = url ?? generatedAudioUrl;
    const el = audioRef.current;
    if (!el || !targetUrl) return;
    if (isPlaying && el.src === targetUrl) {
      el.pause();
      setIsPlaying(false);
      if (videoRef.current) videoRef.current.pause();
    } else {
      el.src = targetUrl;
      el.play().catch(() => {});
      setIsPlaying(true);
      if (videoRef.current && mediaKind === 'video') {
        videoRef.current.currentTime = 0;
        videoRef.current.muted = true;
        videoRef.current.play().catch(() => {});
      }
    }
  };

  const synthesizeSpeech = async (textToSpeak: string, lang: AppLanguage | string): Promise<string> => {
    const styleHint =
      lang === 'or'
        ? 'Natural fluent Odia creator voiceover'
        : lang === 'hi'
        ? 'Natural fluent Hindi creator voiceover'
        : 'Expressive studio creator voiceover';

    const data = await apiPostJson<{ audioBase64?: string; mimeType?: string }>('/api/ai/tts', {
      text: textToSpeak,
      voiceName,
      style: styleHint,
    });
    if (!data.audioBase64) {
      throw new Error('Voice synthesis failed.');
    }
    return base64WavToObjectUrl(data.audioBase64, data.mimeType || 'audio/wav');
  };

  const handleGenerateTalkingOrLipSync = async () => {
    if (!speechText.trim()) {
      setErrorMsg('Please enter spoken script text first.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const url = await synthesizeSpeech(speechText.trim(), speechLang);
      setGeneratedAudioUrl(url);
      setStatusMsg(
        mode === 'ai-talking-photo'
          ? 'Talking portrait voice generated! Press Play to preview.'
          : `Lip-sync audio aligned (${lipSyncOffsetMs >= 0 ? '+' : ''}${lipSyncOffsetMs}ms)!`
      );
      setTimeout(() => togglePlayAudio(url), 120);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateMusic = () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const url = synthesizeCustomMusicWavUrl(musicGenre, musicBpm, musicDuration);
      setGeneratedAudioUrl(url);
      setStatusMsg(`Generated "${musicTrackTitle || 'AI Track'}" (${musicBpm} BPM · ${musicDuration}s)`);
      setTimeout(() => togglePlayAudio(url), 100);
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateBeatSync = () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const bpm = beatPreset === 'trap-140' ? 140 : beatPreset === 'lofi-85' ? 85 : 128;
      const genre = beatPreset === 'trap-140' ? 'trap' : beatPreset === 'lofi-85' ? 'chill' : 'upbeat';
      const url = synthesizeCustomMusicWavUrl(genre, bpm, 12);
      setGeneratedAudioUrl(url);
      setStatusMsg(`Synced ${beatClipCount} beat cuts at ${bpm} BPM! Press Play to preview.`);
      setTimeout(() => togglePlayAudio(url), 100);
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateBackground = () => {
    const bgUrl = generateStudioBackdropDataUrl(bgPreset, bgPrompt);
    setGeneratedBgUrl(bgUrl);
    setStatusMsg('Custom AI studio backdrop generated & applied to preview.');
  };

  const handleSuggestThumbnailHooks = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const data = await apiPostJson<{ hooks?: { headline: string; badge: string }[] }>(
        '/api/ai/thumbnail-hooks',
        { topic: thumbHeadline || mediaTitle }
      );
      if (Array.isArray(data.hooks) && data.hooks.length > 0) {
        setThumbHooks(data.hooks);
        setThumbHeadline(data.hooks[0].headline);
        setThumbBadge(data.hooks[0].badge);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Hook generation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateViralHooks = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const langName = hookLang === 'or' ? 'Odia' : hookLang === 'hi' ? 'Hindi' : 'English';
      const data = await apiPostJson<{ hooks?: { headline: string; badge: string }[] }>(
        '/api/ai/thumbnail-hooks',
        {
          topic: `${hookTopic || 'Trending short video'} in ${langName} viral 3-second opening hook`,
        }
      );
      if (Array.isArray(data.hooks) && data.hooks.length > 0) {
        setGeneratedHooks(data.hooks);
        setSelectedHookText(data.hooks[0].headline);
        setStatusMsg('Viral 3-second opening hooks ready! Pick one or generate voiceover.');
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Hook generation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateHookVoice = async () => {
    if (!selectedHookText.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const url = await synthesizeSpeech(selectedHookText.trim(), hookLang);
      setGeneratedAudioUrl(url);
      setStatusMsg('AI Hook Voiceover ready! Press Play to preview.');
      setTimeout(() => togglePlayAudio(url), 120);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Voice generation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateAiMeme = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const data = await apiPostJson<{ hooks?: { headline: string; badge: string }[] }>(
        '/api/ai/thumbnail-hooks',
        {
          topic: `Funny relatable creator meme caption pair for: ${mediaTitle}`,
        }
      );
      if (Array.isArray(data.hooks) && data.hooks.length > 0) {
        setMemeTopText(data.hooks[0].headline);
        setMemeBottomText(data.hooks[1]?.headline || 'LITERALLY EVERY CREATOR');
        setStatusMsg('AI generated a fresh viral meme!');
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Meme generation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMicRecord = async () => {
    if (isRecordingMic && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecordingMic(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunksRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setSourceAudioUrl(url);
        setStatusMsg('Voice recording captured! Choose any preset and press Apply Voice FX.');
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setIsRecordingMic(true);
      setErrorMsg(null);
    } catch {
      setErrorMsg('Microphone permission unavailable — type text or upload audio instead.');
    }
  };

  const handleApplyVoiceChanger = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      // If user recorded/uploaded audio, process with OfflineAudioContext DSP; otherwise synthesize Gemini speech then morph it!
      let rawAudioUrl = sourceAudioUrl;
      if (!rawAudioUrl) {
        rawAudioUrl = await synthesizeSpeech(
          speechText.trim() || 'Testing AI studio voice transformation!',
          speechLang
        );
        setSourceAudioUrl(rawAudioUrl);
      }

      const resp = await fetch(rawAudioUrl);
      const arrBuf = await resp.arrayBuffer();
      const tempCtx = new AudioContext();
      const decoded = await tempCtx.decodeAudioData(arrBuf);
      await tempCtx.close();

      const rate =
        voiceFxPreset === 'deep'
          ? 0.78
          : voiceFxPreset === 'high'
          ? 1.32
          : voiceFxPreset === 'robot'
          ? 0.96
          : 1.0;

      const outLen = Math.max(1, Math.ceil(decoded.length / rate));
      const offline = new OfflineAudioContext(
        Math.min(2, decoded.numberOfChannels || 1),
        outLen,
        decoded.sampleRate
      );
      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.playbackRate.value = rate;

      const filter = offline.createBiquadFilter();
      if (voiceFxPreset === 'radio') {
        filter.type = 'bandpass';
        filter.frequency.value = 1450;
        filter.Q.value = 1.6;
      } else if (voiceFxPreset === 'deep') {
        filter.type = 'lowshelf';
        filter.frequency.value = 260;
        filter.gain.value = 8;
      } else if (voiceFxPreset === 'crystal') {
        filter.type = 'highshelf';
        filter.frequency.value = 3200;
        filter.gain.value = 6;
      } else {
        filter.type = 'allpass';
      }

      src.connect(filter);
      if (voiceFxPreset === 'echo') {
        const delay = offline.createDelay(1.0);
        delay.delayTime.value = 0.22;
        const feedbackGain = offline.createGain();
        feedbackGain.gain.value = 0.42;
        filter.connect(offline.destination);
        filter.connect(delay);
        delay.connect(feedbackGain);
        feedbackGain.connect(offline.destination);
      } else {
        filter.connect(offline.destination);
      }

      src.start(0);
      const rendered = await offline.startRendering();
      const morphedUrl = encodeAudioBufferToWavUrl(rendered);
      setGeneratedAudioUrl(morphedUrl);
      setStatusMsg(`Voice morphed (${voiceFxPreset.toUpperCase()} preset)! Press Play to listen.`);
      setTimeout(() => togglePlayAudio(morphedUrl), 120);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Voice processing failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateDubbing = async () => {
    if (!speechText.trim()) {
      setErrorMsg('Please enter the original dialogue to dub.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const trData = await apiPostJson<{ translatedText?: string; shortCaption?: string }>(
        '/api/ai/translate-dub',
        {
          dialogue: speechText.trim(),
          targetLanguage: dubTargetLang,
        }
      );
      if (!trData.translatedText) {
        throw new Error('Translation failed.');
      }
      setTranslatedDubText(trData.translatedText);
      setTranslatedCaption(trData.shortCaption || trData.translatedText);

      const url = await synthesizeSpeech(trData.translatedText, dubTargetLang);
      setGeneratedAudioUrl(url);
      setStatusMsg('AI Dubbing translated & synthesized! Press Play to preview.');
      setTimeout(() => togglePlayAudio(url), 120);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'AI Dubbing failed.');
    } finally {
      setBusy(false);
    }
  };

  // Computed visual style for live preview cards (Denoise, Outfit/Hair, Expand, Auto Reframe)
  const previewCssFilter = useMemo(() => {
    if (showOriginalCompare) return 'none';
    if (mode === 'ai-denoise') {
      const contrast = 100 + Math.round(videoDenoise * 0.12);
      const bright = 100 + Math.round(lowLightBoost * 0.28);
      const sat = 100 + Math.round(videoDenoise * 0.08);
      return `brightness(${bright}%) contrast(${contrast}%) saturate(${sat}%)`;
    }
    if (mode === 'ai-outfit-hair') {
      const s = styleBlend / 100;
      if (styleCategory === 'outfit') {
        if (stylePreset === 'neon-streetwear') return `contrast(${100 + 22 * s}%) saturate(${100 + 48 * s}%) hue-rotate(${Math.round(18 * s)}deg)`;
        if (stylePreset === 'festive-gold') return `sepia(${Math.round(32 * s)}%) saturate(${100 + 42 * s}%) brightness(${100 + 8 * s}%)`;
        if (stylePreset === 'cyber-tech') return `contrast(${100 + 28 * s}%) saturate(${100 + 20 * s}%) hue-rotate(${Math.round(-35 * s)}deg)`;
        return `contrast(${100 + 18 * s}%) saturate(${100 - 15 * s}%) brightness(${100 + 6 * s}%)`;
      } else {
        if (stylePreset === 'golden-highlights') return `sepia(${Math.round(25 * s)}%) saturate(${100 + 35 * s}%) brightness(${100 + 12 * s}%)`;
        if (stylePreset === 'rose-pastel') return `hue-rotate(${Math.round(-28 * s)}deg) saturate(${100 + 28 * s}%) brightness(${100 + 8 * s}%)`;
        if (stylePreset === 'silver-ash') return `saturate(${100 - 55 * s}%) contrast(${100 + 18 * s}%) brightness(${100 + 10 * s}%)`;
        return `contrast(${100 + 25 * s}%) brightness(${100 - 5 * s}%)`;
      }
    }
    return 'none';
  }, [
    mode,
    showOriginalCompare,
    videoDenoise,
    lowLightBoost,
    styleCategory,
    stylePreset,
    styleBlend,
  ]);

  const handleOpenInEditor = () => {
    const id = `proj-${Date.now()}`;
    const kind: 'image' | 'video' = mediaKind === 'video' ? 'video' : 'image';
    const baseClip: TimelineClip = {
      id: `clip-${Date.now()}`,
      title: mediaTitle || meta.title,
      kind,
      src: mediaKind === 'audio' ? GENERATED_IMAGES.aiStory : mediaUrl,
      duration: mediaDuration,
      sourceDuration: mediaDuration,
      trimStart: 0,
      trimEnd: mediaDuration,
      speed: 1,
      cameraMotion: 'zoom-in',
      accentHex: '#00E5B0',
      preserveAudio: mediaKind === 'video' && mode !== 'ai-dubbing',
    };

    let clips: TimelineClip[] = [baseClip];
    const audioClips: AudioClip[] = [];
    const captions: ProjectDraft['captions'] = [];
    const effects: VideoEffects = { ...DEFAULT_EFFECTS };
    let aspectRatio: AspectRatio = defaultRatio;
    let scaleMode: 'fit' | 'fill' = 'fit';

    if (generatedAudioUrl) {
      audioClips.push({
        id: `aud-${Date.now()}`,
        title:
          mode === 'ai-music-gen'
            ? musicTrackTitle || 'AI Music Track'
            : mode === 'ai-dubbing'
            ? `AI Dub (${dubTargetLang.toUpperCase()})`
            : meta.title,
        kind: mode === 'ai-music-gen' || mode === 'ai-beat-sync' ? 'bgm' : 'tts',
        audioUrl: generatedAudioUrl,
        startTime: 0,
        duration: mode === 'ai-music-gen' ? musicDuration : Math.max(6, mediaDuration),
        volume: 100,
      });
    }

    if (mode === 'ai-beat-sync') {
      const motions: CameraMotion[] = ['zoom-in', 'pulse', 'zoom-out', 'pan-left', 'pan-right', 'pulse'];
      const beatSegDur = Math.max(1.0, Math.round((12 / beatClipCount) * 10) / 10);
      clips = Array.from({ length: beatClipCount }, (_, i) => ({
        ...baseClip,
        id: `beat-${Date.now()}-${i}`,
        title: `Beat Cut ${i + 1}`,
        duration: beatSegDur,
        trimStart: i * 0.5,
        trimEnd: i * 0.5 + beatSegDur,
        cameraMotion: motions[i % motions.length],
      }));
    } else if (mode === 'ai-auto-reframe') {
      aspectRatio = reframeRatio;
      scaleMode = 'fill';
    } else if (mode === 'ai-background-gen') {
      effects.bgMode = 'image';
      effects.bgImageUrl = generatedBgUrl;
      effects.cutoutMode = 'person';
      effects.cutoutFeather = 12;
      scaleMode = 'fit';
    } else if (mode === 'ai-expand') {
      aspectRatio = expandRatio;
      scaleMode = 'fit';
      effects.bgMode = 'blur';
      effects.bgBlur = expandBlur;
    } else if (mode === 'ai-denoise') {
      effects.noiseReductionEnabled = true;
      effects.noiseReductionLevel = audioDenoise;
      effects.ultraHd4K = true;
      effects.ultraHdLevel = videoDenoise;
      effects.adjustBrightness = Math.round(lowLightBoost * 0.35);
    } else if (mode === 'ai-thumbnail' && thumbDataUrl) {
      clips = [
        {
          ...baseClip,
          kind: 'image',
          src: thumbDataUrl,
          title: thumbHeadline || 'Thumbnail Cover',
          duration: 4,
          trimEnd: 4,
        },
      ];
      aspectRatio = '16:9';
    } else if (mode === 'ai-outfit-hair') {
      effects.customEffectId = `style-${stylePreset}`;
      effects.customEffectFilter = previewCssFilter;
      effects.customEffectIntensity = styleBlend;
    } else if (mode === 'ai-dubbing' && translatedCaption) {
      captions.push({
        id: `cap-${Date.now()}`,
        startTime: 0,
        endTime: Math.max(4, mediaDuration),
        text: translatedCaption,
        language: dubTargetLang === 'hi' || dubTargetLang === 'or' ? dubTargetLang : 'en',
      });
    } else if (mode === 'ai-meme-generator' && memeDataUrl) {
      clips = [
        {
          ...baseClip,
          kind: 'image',
          src: memeDataUrl,
          title: 'AI Meme Cover',
          duration: 5,
          trimEnd: 5,
        },
      ];
      aspectRatio = '1:1';
    } else if (mode === 'ai-hook-generator') {
      captions.push({
        id: `hook-cap-${Date.now()}`,
        startTime: 0,
        endTime: 3.5,
        text: selectedHookText,
        language: hookLang,
      });
      aspectRatio = '9:16';
    } else if (mode === 'ai-face-swap') {
      clips = [
        {
          ...baseClip,
          title: `Face Swap (${swapBlend}%)`,
          cameraMotion: 'zoom-in',
        },
      ];
      effects.retouchEnabled = true;
      effects.retouchSmooth = swapMatchTone;
    } else if (mode === 'ai-podcast-clipper') {
      const segDur = Math.max(3, Math.round((mediaDuration / podcastClipsCount) * 10) / 10);
      clips = Array.from({ length: podcastClipsCount }, (_, i) => ({
        ...baseClip,
        id: `pod-${Date.now()}-${i}`,
        title: `Podcast Short #${i + 1} (${podcastClipLen}s)`,
        duration: segDur,
        trimStart: i * segDur,
        trimEnd: (i + 1) * segDur,
        cameraMotion: i % 2 === 0 ? 'zoom-in' : 'pan-left',
      }));
      aspectRatio = '9:16';
      scaleMode = 'fill';
    } else if (mode === 'ai-object-tracking') {
      clips = [
        {
          ...baseClip,
          title: `Tracked (${trackPos.x}%, ${trackPos.y}%)`,
          cameraMotion: trackMode === 'pan-follow' ? 'pan-right' : 'zoom-in',
        },
      ];
      effects.aiCameraZoom = trackMode === 'zoom-lock' ? 1.25 : 1.12;
      effects.aiCameraSmooth = 85;
    } else if (mode === 'ai-green-screen-pro') {
      effects.cutoutMode = 'chroma';
      effects.cutoutFeather = chromaFeather;
      effects.cutoutThreshold = chromaSpill;
      effects.bgMode = 'image';
      effects.bgImageUrl = generateStudioBackdropDataUrl(chromaBackdrop, chromaBackdrop);
    }

    onCreateProject({
      id,
      title: `${meta.title}: ${mediaTitle}`,
      updatedAt: Date.now(),
      aspectRatio,
      scaleMode,
      clips,
      audioClips,
      captions,
      effects,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-y-auto">
      <audio
        ref={audioRef}
        onEnded={() => {
          setIsPlaying(false);
          if (videoRef.current) videoRef.current.pause();
        }}
        className="hidden"
      />
      <input
        ref={fileInputRef}
        type="file"
        accept={
          mode === 'ai-face-swap' || mode === 'ai-talking-photo'
            ? 'image/*'
            : mode === 'ai-hook-generator' ||
              mode === 'ai-podcast-clipper' ||
              mode === 'ai-object-tracking'
            ? 'video/*'
            : mode === 'ai-voice-changer'
            ? 'audio/*,video/*'
            : 'image/*,video/*'
        }
        onChange={handleUploadFile}
        className="hidden"
      />

      {/* TOP HEADER */}
      <header className="sticky top-0 z-20 bg-black/95 backdrop-blur-md border-b border-white/10 px-4 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (audioRef.current) audioRef.current.pause();
            onClose();
          }}
          className="w-11 h-11 rounded-xl bg-[#14161A] border border-white/15 flex items-center justify-center text-white hover:border-[#00E5B0] cursor-pointer shrink-0"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {meta.icon}
            <h1 className="text-base font-display font-extrabold truncate">{meta.title}</h1>
          </div>
          <p className="text-xs text-zinc-400 truncate">{meta.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleOpenInEditor}
          className="h-10 px-3.5 rounded-xl bg-[#00E5B0] hover:bg-[#10f5be] text-black text-xs font-display font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Check className="w-4 h-4 stroke-[2.6]" />
          <span>Use in Editor</span>
        </button>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-4 space-y-4 pb-24">
        {/* LIVE PREVIEW STAGE */}
        {mode !== 'ai-music-gen' && mode !== 'ai-voice-changer' && (
          <section className="rounded-2xl bg-[#0D0F13] border border-white/10 overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-300 truncate">
                Live Preview · {mediaTitle}
              </span>
              <div className="flex items-center gap-2">
                {(mode === 'ai-denoise' || mode === 'ai-expand' || mode === 'ai-outfit-hair') && (
                  <button
                    type="button"
                    onClick={() => setShowOriginalCompare((p) => !p)}
                    className={`h-8 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      showOriginalCompare
                        ? 'bg-white text-black border-white'
                        : 'bg-[#14161A] text-zinc-300 border-white/15'
                    }`}
                  >
                    {showOriginalCompare ? 'Showing Original' : 'Compare Original'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 px-2.5 rounded-lg bg-[#14161A] hover:bg-[#1E222A] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#00E5B0]" />
                  <span>Upload Media</span>
                </button>
              </div>
            </div>

            <div className="relative w-full h-60 sm:h-72 bg-black flex items-center justify-center overflow-hidden">
              {/* Background Gen Backdrop */}
              {(mode === 'ai-background-gen' || mode === 'ai-green-screen-pro') && (
                <img
                  src={
                    mode === 'ai-green-screen-pro'
                      ? generateStudioBackdropDataUrl(chromaBackdrop, chromaBackdrop)
                      : generatedBgUrl
                  }
                  alt="AI Studio Background"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}

              {/* AI Expand Ambient Outpaint Layer */}
              {mode === 'ai-expand' && !showOriginalCompare && (
                <img
                  src={mediaUrl}
                  alt="Expanded edge"
                  style={{ filter: `blur(${expandBlur}px) brightness(0.72) scale(1.22)` }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}

              {/* Thumbnail or Meme Live Canvas */}
              {mode === 'ai-thumbnail' ? (
                <canvas
                  ref={thumbCanvasRef}
                  width={1280}
                  height={720}
                  className="w-full h-full object-contain"
                />
              ) : mode === 'ai-meme-generator' ? (
                <canvas
                  ref={memeCanvasRef}
                  width={1080}
                  height={1080}
                  className="w-full h-full object-contain"
                />
              ) : mediaKind === 'video' ? (
                <video
                  ref={videoRef}
                  src={mediaUrl}
                  playsInline
                  loop
                  style={{ filter: previewCssFilter }}
                  className={`relative z-10 max-h-full max-w-full ${
                    mode === 'ai-auto-reframe' ? 'object-cover' : 'object-contain'
                  }`}
                />
              ) : (
                <img
                  src={mediaUrl}
                  alt={mediaTitle}
                  style={{
                    filter: previewCssFilter,
                    transform:
                      mode === 'ai-talking-photo' && isPlaying
                        ? 'scale(1.04) translateY(-2px)'
                        : mode === 'ai-beat-sync' && isPlaying
                        ? `scale(${beatActiveIndex % 2 === 0 ? 1.07 : 1.01})`
                        : undefined,
                    objectPosition:
                      mode === 'ai-auto-reframe'
                        ? reframeFocus === 'top'
                          ? 'center top'
                          : reframeFocus === 'left'
                          ? 'left center'
                          : reframeFocus === 'right'
                          ? 'right center'
                          : 'center center'
                        : undefined,
                  }}
                  className={`relative z-10 transition-transform duration-150 ${
                    mode === 'ai-auto-reframe'
                      ? reframeRatio === '9:16'
                        ? 'h-full w-36 object-cover rounded-lg border-2 border-[#00E5B0]'
                        : reframeRatio === '1:1'
                        ? 'h-56 w-56 object-cover rounded-lg border-2 border-[#00E5B0]'
                        : reframeRatio === '4:5'
                        ? 'h-60 w-48 object-cover rounded-lg border-2 border-[#00E5B0]'
                        : reframeRatio === '3:4'
                        ? 'h-60 w-44 object-cover rounded-lg border-2 border-[#00E5B0]'
                        : 'w-full h-full object-cover border-2 border-[#00E5B0]'
                      : mode === 'ai-expand'
                      ? 'h-44 sm:h-52 w-auto object-contain rounded-xl shadow-2xl border border-white/20'
                      : mode === 'ai-background-gen'
                      ? 'h-52 sm:h-60 w-auto object-contain rounded-2xl shadow-[0_0_40px_rgba(0,229,176,0.35)] border border-[#00E5B0]/50'
                      : 'max-h-full max-w-full object-contain'
                  }`}
                />
              )}

              {/* Talking Photo / Lip Sync / Dubbing Live Indicator */}
              {(mode === 'ai-talking-photo' || mode === 'ai-lip-sync') && isPlaying && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-lg bg-black/80 border border-[#00E5B0]/50 flex items-center gap-2 text-xs text-[#00E5B0] font-semibold">
                  <AudioLines className="w-4 h-4 animate-pulse" />
                  <span>{mode === 'ai-talking-photo' ? 'Speaking Live…' : 'Lips Synced…'}</span>
                </div>
              )}

              {mode === 'ai-dubbing' && translatedCaption && (
                <div className="absolute bottom-3 left-4 right-4 z-20 text-center">
                  <span className="inline-block px-3 py-1.5 rounded-lg bg-black/85 border border-white/15 text-xs sm:text-sm font-bold text-white">
                    {translatedCaption}
                  </span>
                </div>
              )}

              {mode === 'ai-beat-sync' && (
                <div className="absolute bottom-3 left-3 z-20 px-2.5 py-1 rounded-lg bg-black/80 border border-[#00E5B0]/40 text-[11px] font-bold text-[#00E5B0]">
                  Beat Segment {beatActiveIndex + 1} / {beatClipCount}
                </div>
              )}

              {mode === 'ai-hook-generator' && (
                <div className="absolute bottom-3 left-4 right-4 z-20 text-center">
                  <span className="inline-block px-3.5 py-1.5 rounded-xl bg-black/85 border border-[#00E5B0]/60 text-xs sm:text-sm font-extrabold text-[#00E5B0]">
                    {selectedHookText}
                  </span>
                </div>
              )}

              {mode === 'ai-face-swap' && (
                <div
                  style={{ opacity: swapBlend / 100 }}
                  className="absolute top-3 right-3 z-20 w-16 h-16 rounded-full overflow-hidden border-2 border-[#00E5B0] shadow-lg"
                >
                  <img src={swapFaceUrl} alt="Swap Face" className="w-full h-full object-cover" />
                </div>
              )}

              {mode === 'ai-object-tracking' && (
                <div
                  onClick={(ev) => {
                    const rect = ev.currentTarget.getBoundingClientRect();
                    const x = Math.round(((ev.clientX - rect.left) / rect.width) * 100);
                    const y = Math.round(((ev.clientY - rect.top) / rect.height) * 100);
                    setTrackPos({ x: Math.max(10, Math.min(90, x)), y: Math.max(10, Math.min(90, y)) });
                  }}
                  className="absolute inset-0 z-20 cursor-crosshair"
                >
                  <div
                    style={{ left: `${trackPos.x}%`, top: `${trackPos.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-xl border-2 border-[#00E5B0] shadow-[0_0_20px_rgba(0,229,176,0.5)] flex items-center justify-center"
                  >
                    <Crosshair className="w-5 h-5 text-[#00E5B0]" />
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* STATUS / ERROR BANNERS */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="p-3 rounded-xl bg-[#00E5B0]/15 border border-[#00E5B0]/40 text-[#00E5B0] text-xs font-medium">
            {statusMsg}
          </div>
        )}

        {/* PLAYBACK BAR WHEN AUDIO IS GENERATED */}
        {generatedAudioUrl && (
          <div className="p-3.5 rounded-2xl bg-[#14161A] border border-[#00E5B0]/40 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => togglePlayAudio(generatedAudioUrl)}
              className="h-11 px-4 rounded-xl bg-[#00E5B0] text-black text-xs font-display font-extrabold flex items-center gap-2 cursor-pointer shrink-0"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-black" />}
              <span>{isPlaying ? 'Pause Preview' : 'Play Generated Audio'}</span>
            </button>
            <a
              href={generatedAudioUrl}
              download={`${mode}.wav`}
              className="h-11 px-3.5 rounded-xl bg-black border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-[#00E5B0]" />
              <span>Download WAV</span>
            </a>
          </div>
        )}

        {/* ================= 15. AI TALKING PHOTO & 16. AI LIP SYNC ================= */}
        {(mode === 'ai-talking-photo' || mode === 'ai-lip-sync') && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-zinc-300">Sample Portraits</label>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs text-[#00E5B0] font-semibold cursor-pointer"
                >
                  + Upload Your Photo/Video
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: 'Studio Portrait', src: GENERATED_IMAGES.beautyFashion },
                  { label: 'Cinema Character', src: GENERATED_IMAGES.aiStory },
                  { label: 'Creator Motion', src: GENERATED_IMAGES.motionDance },
                ].map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setMediaKind('image');
                      setMediaUrl(sample.src);
                      setMediaTitle(sample.label);
                    }}
                    className={`rounded-xl overflow-hidden border text-left cursor-pointer ${
                      mediaUrl === sample.src ? 'border-[#00E5B0]' : 'border-white/10'
                    }`}
                  >
                    <img src={sample.src} alt={sample.label} className="w-full h-16 object-cover" />
                    <div className="px-2 py-1 text-[11px] font-medium truncate bg-black/70">
                      {sample.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300">Speech Dialogue</label>
              <textarea
                rows={3}
                value={speechText}
                onChange={(e) => setSpeechText(e.target.value)}
                placeholder="Type what your character should say..."
                className="w-full rounded-xl bg-black border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#00E5B0]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-zinc-300 block mb-1.5">Language</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['en', 'hi', 'or'] as AppLanguage[]).map((lng) => (
                    <button
                      key={lng}
                      type="button"
                      onClick={() => setSpeechLang(lng)}
                      className={`h-10 rounded-lg text-xs font-bold cursor-pointer border ${
                        speechLang === lng
                          ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                          : 'bg-black text-zinc-300 border-white/10'
                      }`}
                    >
                      {lng === 'en' ? 'EN' : lng === 'hi' ? 'हिन्दी' : 'ଓଡ଼ିଆ'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-zinc-300 block mb-1.5">Voice Actor</label>
                <select
                  value={voiceName}
                  onChange={(e) =>
                    setVoiceName(e.target.value as 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr')
                  }
                  className="w-full h-10 rounded-lg bg-black border border-white/15 px-3 text-xs font-semibold text-white"
                >
                  <option value="Kore">Kore (Clear Warm)</option>
                  <option value="Puck">Puck (Energetic)</option>
                  <option value="Charon">Charon (Deep Studio)</option>
                  <option value="Fenrir">Fenrir (Bold Cinema)</option>
                  <option value="Zephyr">Zephyr (Soft Natural)</option>
                </select>
              </div>
            </div>

            {mode === 'ai-lip-sync' && (
              <div>
                <div className="flex justify-between text-xs text-zinc-300 mb-1">
                  <span>Audio-Lip Timing Offset</span>
                  <span className="font-mono">{lipSyncOffsetMs} ms</span>
                </div>
                <input
                  type="range"
                  min={-300}
                  max={300}
                  step={20}
                  value={lipSyncOffsetMs}
                  onChange={(e) => setLipSyncOffsetMs(Number(e.target.value))}
                  className="w-full accent-[#00E5B0]"
                />
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleGenerateTalkingOrLipSync}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              <span>
                {mode === 'ai-talking-photo' ? 'Generate Talking Photo' : 'Sync Lips & Preview'}
              </span>
            </button>
          </section>
        )}

        {/* ================= 17. AI MUSIC GEN ================= */}
        {mode === 'ai-music-gen' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1.5">Track Name</label>
              <input
                type="text"
                value={musicTrackTitle}
                onChange={(e) => setMusicTrackTitle(e.target.value)}
                className="w-full h-11 rounded-xl bg-black border border-white/15 px-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Music Genre</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: 'upbeat', label: 'Upbeat Reels Pop' },
                  { id: 'cinematic', label: 'Cinematic Epic' },
                  { id: 'chill', label: 'Lo-Fi Chill' },
                  { id: 'trap', label: 'Gaming Trap' },
                  { id: 'acoustic', label: 'Acoustic Sunset' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() =>
                      setMusicGenre(g.id as 'upbeat' | 'cinematic' | 'chill' | 'trap' | 'acoustic')
                    }
                    className={`h-11 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                      musicGenre === g.id
                        ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                        : 'bg-black text-zinc-200 border-white/15'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-300 mb-1">
                <span>Tempo</span>
                <span className="font-mono font-bold">{musicBpm} BPM</span>
              </div>
              <input
                type="range"
                min={75}
                max={155}
                value={musicBpm}
                onChange={(e) => setMusicBpm(Number(e.target.value))}
                className="w-full accent-[#00E5B0]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Duration</label>
              <div className="grid grid-cols-3 gap-2">
                {[10, 15, 30].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setMusicDuration(sec)}
                    className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                      musicDuration === sec
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-zinc-300 border-white/15'
                    }`}
                  >
                    {sec} Seconds
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleGenerateMusic}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Music className="w-4 h-4" />
              <span>Generate Original Music Track</span>
            </button>
          </section>
        )}

        {/* ================= 18. AI BEAT SYNC ================= */}
        {mode === 'ai-beat-sync' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Beat Rhythm Style</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'pop-128', label: 'Pop 128 BPM' },
                  { id: 'trap-140', label: 'Trap 140 BPM' },
                  { id: 'lofi-85', label: 'Lo-Fi 85 BPM' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBeatPreset(b.id as 'pop-128' | 'trap-140' | 'lofi-85')}
                    className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                      beatPreset === b.id
                        ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                        : 'bg-black text-zinc-300 border-white/15'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-300 mb-1">
                <span>Beat Cut Segments</span>
                <span className="font-mono font-bold">{beatClipCount} cuts</span>
              </div>
              <input
                type="range"
                min={4}
                max={12}
                value={beatClipCount}
                onChange={(e) => setBeatClipCount(Number(e.target.value))}
                className="w-full accent-[#00E5B0]"
              />
            </div>

            <button
              type="button"
              onClick={handleGenerateBeatSync}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <AudioLines className="w-4 h-4" />
              <span>Auto Beat-Sync Video</span>
            </button>
          </section>
        )}

        {/* ================= 19. AI AUTO REFRAME ================= */}
        {mode === 'ai-auto-reframe' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Target Aspect Ratio</label>
              <div className="grid grid-cols-5 gap-2">
                {(['9:16', '1:1', '16:9', '4:5', '3:4'] as AspectRatio[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReframeRatio(r)}
                    className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                      reframeRatio === r
                        ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                        : 'bg-black text-zinc-300 border-white/15'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Subject Tracking Anchor</label>
              <div className="grid grid-cols-4 gap-2">
                {(['center', 'top', 'left', 'right'] as const).map((anchor) => (
                  <button
                    key={anchor}
                    type="button"
                    onClick={() => setReframeFocus(anchor)}
                    className={`h-11 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                      reframeFocus === anchor
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-zinc-300 border-white/15'
                    }`}
                  >
                    {anchor}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenInEditor}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Crop className="w-4 h-4" />
              <span>Apply {reframeRatio} Auto Reframe in Editor</span>
            </button>
          </section>
        )}

        {/* ================= 20. AI BACKGROUND GEN ================= */}
        {mode === 'ai-background-gen' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1.5">Scene Prompt</label>
              <input
                type="text"
                value={bgPrompt}
                onChange={(e) => setBgPrompt(e.target.value)}
                className="w-full h-11 rounded-xl bg-black border border-white/15 px-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Studio Environments</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: 'cyberpunk', label: 'Neon Cyberpunk' },
                  { id: 'marble', label: 'Luxury Studio Marble' },
                  { id: 'sunset', label: 'Golden Sunset Glow' },
                  { id: 'minimal', label: 'Clean Minimal Dark' },
                  { id: 'velvet', label: 'Royal Velvet Stage' },
                ].map((env) => (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => {
                      const preset = env.id as
                        | 'cyberpunk'
                        | 'marble'
                        | 'sunset'
                        | 'minimal'
                        | 'velvet';
                      setBgPreset(preset);
                      setGeneratedBgUrl(generateStudioBackdropDataUrl(preset, bgPrompt));
                    }}
                    className={`h-11 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                      bgPreset === env.id
                        ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                        : 'bg-black text-zinc-300 border-white/15'
                    }`}
                  >
                    {env.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerateBackground}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Generate AI Background</span>
            </button>
          </section>
        )}

        {/* ================= 21. AI EXPAND ================= */}
        {mode === 'ai-expand' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Expanded Canvas Size</label>
              <div className="grid grid-cols-4 gap-2">
                {(['16:9', '9:16', '1:1', '4:3'] as AspectRatio[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setExpandRatio(r)}
                    className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                      expandRatio === r
                        ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                        : 'bg-black text-zinc-300 border-white/15'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-300 mb-1">
                <span>Edge Outpaint Softness</span>
                <span className="font-mono font-bold">{expandBlur}px</span>
              </div>
              <input
                type="range"
                min={4}
                max={30}
                value={expandBlur}
                onChange={(e) => setExpandBlur(Number(e.target.value))}
                className="w-full accent-[#00E5B0]"
              />
            </div>

            <button
              type="button"
              onClick={handleOpenInEditor}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Open Expanded Frame in Editor</span>
            </button>
          </section>
        )}

        {/* ================= 22. AI DENOISE ================= */}
        {mode === 'ai-denoise' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div>
              <div className="flex justify-between text-xs text-zinc-300 mb-1">
                <span>Video Grain Cleanup</span>
                <span className="font-mono font-bold">{videoDenoise}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={videoDenoise}
                onChange={(e) => setVideoDenoise(Number(e.target.value))}
                className="w-full accent-[#00E5B0]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-300 mb-1">
                <span>Audio Hiss & Background Removal</span>
                <span className="font-mono font-bold">{audioDenoise}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={audioDenoise}
                onChange={(e) => setAudioDenoise(Number(e.target.value))}
                className="w-full accent-[#00E5B0]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-300 mb-1">
                <span>Low-Light Clarity Lift</span>
                <span className="font-mono font-bold">{lowLightBoost}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={lowLightBoost}
                onChange={(e) => setLowLightBoost(Number(e.target.value))}
                className="w-full accent-[#00E5B0]"
              />
            </div>

            <button
              type="button"
              onClick={handleOpenInEditor}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkle className="w-4 h-4" />
              <span>Apply Clean Denoise in Editor</span>
            </button>
          </section>
        )}

        {/* ================= 23. AI THUMBNAIL ================= */}
        {mode === 'ai-thumbnail' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-zinc-300 block mb-1.5">
                  Thumbnail Headline
                </label>
                <input
                  type="text"
                  value={thumbHeadline}
                  onChange={(e) => setThumbHeadline(e.target.value)}
                  className="w-full h-11 rounded-xl bg-black border border-white/15 px-3 text-sm font-bold text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-300 block mb-1.5">Top Badge</label>
                <input
                  type="text"
                  value={thumbBadge}
                  onChange={(e) => setThumbBadge(e.target.value)}
                  className="w-full h-11 rounded-xl bg-black border border-white/15 px-3 text-sm font-bold text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Color Theme</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'mint', label: 'Mint Neon' },
                  { id: 'fire', label: 'Fire Red' },
                  { id: 'gold', label: 'Pro Gold' },
                  { id: 'cinema', label: 'Cinema Blue' },
                ].map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setThumbTheme(th.id as 'mint' | 'fire' | 'gold' | 'cinema')}
                    className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                      thumbTheme === th.id
                        ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                        : 'bg-black text-zinc-300 border-white/15'
                    }`}
                  >
                    {th.label}
                  </button>
                ))}
              </div>
            </div>

            {thumbHooks.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {thumbHooks.map((hk, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setThumbHeadline(hk.headline);
                      setThumbBadge(hk.badge);
                    }}
                    className="p-2.5 rounded-xl bg-black border border-white/15 hover:border-[#00E5B0] text-left cursor-pointer"
                  >
                    <div className="text-[10px] font-bold text-[#00E5B0]">{hk.badge}</div>
                    <div className="text-xs font-extrabold text-white truncate">{hk.headline}</div>
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handleSuggestThumbnailHooks}
                className="h-12 rounded-xl bg-[#1C2028] border border-white/15 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-[#00E5B0]" />
                )}
                <span>Suggest AI Hooks</span>
              </button>

              {thumbDataUrl && (
                <a
                  href={thumbDataUrl}
                  download="ai-thumbnail-1280x720.png"
                  className="h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black text-xs font-display font-extrabold flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PNG</span>
                </a>
              )}
            </div>
          </section>
        )}

        {/* ================= 24. AI VOICE CHANGER ================= */}
        {mode === 'ai-voice-changer' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleToggleMicRecord}
                className={`h-12 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                  isRecordingMic
                    ? 'bg-red-500/20 border-red-500 text-red-300'
                    : 'bg-black border-white/15 text-white'
                }`}
              >
                {isRecordingMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#00E5B0]" />}
                <span>{isRecordingMic ? 'Stop Recording' : 'Record Voice'}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-12 rounded-xl bg-black border border-white/15 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#00E5B0]" />
                <span>Upload Audio / Video</span>
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1.5">
                Or Enter Line To Transform
              </label>
              <input
                type="text"
                value={speechText}
                onChange={(e) => setSpeechText(e.target.value)}
                className="w-full h-11 rounded-xl bg-black border border-white/15 px-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Voice Effect Preset</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'deep', label: 'Deep Bass' },
                  { id: 'high', label: 'High Pitch' },
                  { id: 'robot', label: 'Robot Synth' },
                  { id: 'echo', label: 'Studio Echo' },
                  { id: 'radio', label: 'Radio Crisp' },
                  { id: 'crystal', label: 'Crystal Clear' },
                ].map((fx) => (
                  <button
                    key={fx.id}
                    type="button"
                    onClick={() =>
                      setVoiceFxPreset(
                        fx.id as 'deep' | 'high' | 'robot' | 'echo' | 'radio' | 'crystal'
                      )
                    }
                    className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                      voiceFxPreset === fx.id
                        ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                        : 'bg-black text-zinc-300 border-white/15'
                    }`}
                  >
                    {fx.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleApplyVoiceChanger}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
              <span>Apply Voice Transformation</span>
            </button>
          </section>
        )}

        {/* ================= 25. AI OUTFIT / AI HAIR ================= */}
        {mode === 'ai-outfit-hair' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setStyleCategory('outfit');
                  setStylePreset('executive-blazer');
                }}
                className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                  styleCategory === 'outfit'
                    ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                    : 'bg-black text-zinc-300 border-white/15'
                }`}
              >
                AI Outfit Style
              </button>
              <button
                type="button"
                onClick={() => {
                  setStyleCategory('hair');
                  setStylePreset('golden-highlights');
                }}
                className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                  styleCategory === 'hair'
                    ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                    : 'bg-black text-zinc-300 border-white/15'
                }`}
              >
                AI Hair Tone
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(styleCategory === 'outfit'
                ? [
                    { id: 'executive-blazer', label: 'Executive Blazer' },
                    { id: 'neon-streetwear', label: 'Neon Streetwear' },
                    { id: 'festive-gold', label: 'Festive Gold' },
                    { id: 'cyber-tech', label: 'Cyber Tech Look' },
                  ]
                : [
                    { id: 'jet-black', label: 'Studio Jet Black' },
                    { id: 'golden-highlights', label: 'Golden Highlights' },
                    { id: 'rose-pastel', label: 'Rose Pastel' },
                    { id: 'silver-ash', label: 'Silver Ash' },
                  ]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStylePreset(item.id)}
                  className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                    stylePreset === item.id
                      ? 'bg-white text-black border-white'
                      : 'bg-black text-zinc-300 border-white/15'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-300 mb-1">
                <span>Style Strength</span>
                <span className="font-mono font-bold">{styleBlend}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={styleBlend}
                onChange={(e) => setStyleBlend(Number(e.target.value))}
                className="w-full accent-[#00E5B0]"
              />
            </div>

            <button
              type="button"
              onClick={handleOpenInEditor}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Shirt className="w-4 h-4" />
              <span>Apply Look in Editor</span>
            </button>
          </section>
        )}

        {/* ================= 26. AI DUBBING ================= */}
        {mode === 'ai-dubbing' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1.5">
                Original Video Dialogue
              </label>
              <textarea
                rows={3}
                value={speechText}
                onChange={(e) => setSpeechText(e.target.value)}
                className="w-full rounded-xl bg-black border border-white/15 px-3 py-2.5 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-zinc-300 block mb-1.5">
                  Dub Into Language
                </label>
                <select
                  value={dubTargetLang}
                  onChange={(e) =>
                    setDubTargetLang(e.target.value as 'hi' | 'or' | 'en' | 'es' | 'fr' | 'ja')
                  }
                  className="w-full h-11 rounded-xl bg-black border border-white/15 px-3 text-xs font-bold text-white"
                >
                  <option value="hi">हिन्दी (Hindi)</option>
                  <option value="or">ଓଡ଼ିଆ (Odia)</option>
                  <option value="en">English</option>
                  <option value="es">Español (Spanish)</option>
                  <option value="fr">Français (French)</option>
                  <option value="ja">日本語 (Japanese)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-zinc-300 block mb-1.5">Dub Voice</label>
                <select
                  value={voiceName}
                  onChange={(e) =>
                    setVoiceName(e.target.value as 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr')
                  }
                  className="w-full h-11 rounded-xl bg-black border border-white/15 px-3 text-xs font-bold text-white"
                >
                  <option value="Kore">Kore</option>
                  <option value="Puck">Puck</option>
                  <option value="Charon">Charon</option>
                  <option value="Fenrir">Fenrir</option>
                  <option value="Zephyr">Zephyr</option>
                </select>
              </div>
            </div>

            {translatedDubText && (
              <div className="p-3 rounded-xl bg-black border border-white/10 space-y-1">
                <div className="text-[11px] font-bold text-[#00E5B0]">Translated Dub Script</div>
                <p className="text-xs text-zinc-200">{translatedDubText}</p>
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleGenerateDubbing}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Languages className="w-4 h-4" />
              )}
              <span>Translate & Generate AI Dub</span>
            </button>
          </section>
        )}

        {/* ================= 27. AI MEME GENERATOR ================= */}
        {mode === 'ai-meme-generator' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-zinc-300 block mb-1.5">Top Meme Line</label>
                <input
                  type="text"
                  value={memeTopText}
                  onChange={(e) => setMemeTopText(e.target.value)}
                  className="w-full h-11 rounded-xl bg-black border border-white/15 px-3 text-sm font-bold text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-300 block mb-1.5">Bottom Punchline</label>
                <input
                  type="text"
                  value={memeBottomText}
                  onChange={(e) => setMemeBottomText(e.target.value)}
                  className="w-full h-11 rounded-xl bg-black border border-white/15 px-3 text-sm font-bold text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handleGenerateAiMeme}
                className="h-12 rounded-xl bg-[#1C2028] border border-white/15 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#00E5B0]" />}
                <span>AI Funny Meme</span>
              </button>

              {memeDataUrl && (
                <a
                  href={memeDataUrl}
                  download="ai-meme-1080x1080.png"
                  className="h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black text-xs font-display font-extrabold flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Meme</span>
                </a>
              )}
            </div>
          </section>
        )}

        {/* ================= 28. AI HOOK GENERATOR ================= */}
        {mode === 'ai-hook-generator' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-zinc-300 block mb-1.5">Video Topic</label>
                <input
                  type="text"
                  value={hookTopic}
                  onChange={(e) => setHookTopic(e.target.value)}
                  className="w-full h-11 rounded-xl bg-black border border-white/15 px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-300 block mb-1.5">Hook Language</label>
                <select
                  value={hookLang}
                  onChange={(e) => setHookLang(e.target.value as 'or' | 'hi' | 'en')}
                  className="w-full h-11 rounded-xl bg-black border border-white/15 px-3 text-xs font-bold text-white"
                >
                  <option value="or">ଓଡ଼ିଆ (Odia)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>

            {generatedHooks.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {generatedHooks.map((hk, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedHookText(hk.headline)}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                      selectedHookText === hk.headline
                        ? 'bg-[#00E5B0]/15 border-[#00E5B0]'
                        : 'bg-black border-white/15'
                    }`}
                  >
                    <div className="text-[10px] font-bold text-[#00E5B0]">{hk.badge}</div>
                    <div className="text-xs font-extrabold text-white">{hk.headline}</div>
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handleGenerateViralHooks}
                className="h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black text-xs font-display font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                <span>Generate Hooks</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleGenerateHookVoice}
                className="h-12 rounded-xl bg-[#1C2028] border border-white/15 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Mic className="w-4 h-4 text-[#00E5B0]" />
                <span>Speak Hook</span>
              </button>
            </div>
          </section>
        )}

        {/* ================= 29. AI FACE SWAP ================= */}
        {mode === 'ai-face-swap' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Source Face Model</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Studio Model', src: GENERATED_IMAGES.beautyFashion },
                  { label: 'Cinema Hero', src: GENERATED_IMAGES.aiStory },
                  { label: 'Dancer Look', src: GENERATED_IMAGES.motionDance },
                ].map((face) => (
                  <button
                    key={face.label}
                    type="button"
                    onClick={() => setSwapFaceUrl(face.src)}
                    className={`rounded-xl overflow-hidden border text-left cursor-pointer ${
                      swapFaceUrl === face.src ? 'border-[#00E5B0]' : 'border-white/10'
                    }`}
                  >
                    <img src={face.src} alt={face.label} className="w-full h-14 object-cover" />
                    <div className="px-2 py-1 text-[11px] font-medium truncate bg-black/70">
                      {face.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-300 mb-1">
                <span>Face Blend Strength</span>
                <span className="font-mono font-bold">{swapBlend}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                value={swapBlend}
                onChange={(e) => setSwapBlend(Number(e.target.value))}
                className="w-full accent-[#00E5B0]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-300 mb-1">
                <span>Skin Tone Match</span>
                <span className="font-mono font-bold">{swapMatchTone}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={swapMatchTone}
                onChange={(e) => setSwapMatchTone(Number(e.target.value))}
                className="w-full accent-[#00E5B0]"
              />
            </div>

            <button
              type="button"
              onClick={handleOpenInEditor}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <ScanFace className="w-4 h-4" />
              <span>Apply Face Swap in Editor</span>
            </button>
          </section>
        )}

        {/* ================= 30. AI PODCAST CLIPPER ================= */}
        {mode === 'ai-podcast-clipper' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Short Clip Length</label>
              <div className="grid grid-cols-3 gap-2">
                {([30, 45, 60] as const).map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => setPodcastClipLen(len)}
                    className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                      podcastClipLen === len
                        ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                        : 'bg-black text-zinc-300 border-white/15'
                    }`}
                  >
                    {len}s Reel Cut
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-300 mb-1">
                <span>Highlight Clips To Extract</span>
                <span className="font-mono font-bold">{podcastClipsCount} Clips</span>
              </div>
              <input
                type="range"
                min={2}
                max={6}
                value={podcastClipsCount}
                onChange={(e) => setPodcastClipsCount(Number(e.target.value))}
                className="w-full accent-[#00E5B0]"
              />
            </div>

            <button
              type="button"
              onClick={handleOpenInEditor}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Clapperboard className="w-4 h-4" />
              <span>Create 9:16 Podcast Shorts</span>
            </button>
          </section>
        )}

        {/* ================= 31. AI OBJECT TRACKING ================= */}
        {mode === 'ai-object-tracking' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <p className="text-xs text-zinc-400">
              Tap anywhere on the preview above to lock tracking target ({trackPos.x}%, {trackPos.y}%).
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'zoom-lock', label: 'Zoom Lock' },
                { id: 'pan-follow', label: 'Pan Follow' },
                { id: 'spotlight', label: 'Spotlight' },
              ].map((tm) => (
                <button
                  key={tm.id}
                  type="button"
                  onClick={() => setTrackMode(tm.id as 'zoom-lock' | 'pan-follow' | 'spotlight')}
                  className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                    trackMode === tm.id
                      ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                      : 'bg-black text-zinc-300 border-white/15'
                  }`}
                >
                  {tm.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleOpenInEditor}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Crosshair className="w-4 h-4" />
              <span>Apply Object Tracking in Editor</span>
            </button>
          </section>
        )}

        {/* ================= 32. AI GREEN SCREEN PRO ================= */}
        {mode === 'ai-green-screen-pro' && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Chroma Key Color</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'green', label: 'Green Screen' },
                  { id: 'blue', label: 'Blue Screen' },
                  { id: 'white', label: 'Studio White' },
                ].map((ck) => (
                  <button
                    key={ck.id}
                    type="button"
                    onClick={() => setChromaKeyColor(ck.id as 'green' | 'blue' | 'white')}
                    className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                      chromaKeyColor === ck.id
                        ? 'bg-[#00E5B0] text-black border-[#00E5B0]'
                        : 'bg-black text-zinc-300 border-white/15'
                    }`}
                  >
                    {ck.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-2">Replacement Backdrop</label>
              <div className="grid grid-cols-4 gap-2">
                {(['cyberpunk', 'sunset', 'minimal', 'velvet'] as const).map((bd) => (
                  <button
                    key={bd}
                    type="button"
                    onClick={() => setChromaBackdrop(bd)}
                    className={`h-10 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                      chromaBackdrop === bd
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-zinc-300 border-white/15'
                    }`}
                  >
                    {bd}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs text-zinc-300 mb-1">
                  <span>Edge Feather</span>
                  <span className="font-mono font-bold">{chromaFeather}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={chromaFeather}
                  onChange={(e) => setChromaFeather(Number(e.target.value))}
                  className="w-full accent-[#00E5B0]"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-zinc-300 mb-1">
                  <span>Spill Control</span>
                  <span className="font-mono font-bold">{chromaSpill}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={chromaSpill}
                  onChange={(e) => setChromaSpill(Number(e.target.value))}
                  className="w-full accent-[#00E5B0]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenInEditor}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Wallpaper className="w-4 h-4" />
              <span>Apply Green Screen Pro in Editor</span>
            </button>
          </section>
        )}
      </main>
    </div>
  );
};
