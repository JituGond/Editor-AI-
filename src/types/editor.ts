export type AppLanguage = 'en' | 'hi' | 'or';

export type BottomTab = 'home' | 'templates' | 'drafts' | 'my-projects' | 'mine';

export type ToolId =
  | 'image-to-video'
  | 'text-to-video'
  | 'video-gen'
  | 'ai-auto-cut'
  | 'ai-ultra-hd'
  | 'retouch'
  | 'ai-remover'
  | 'ai-captions'
  | 'stabilize'
  | 'ai-voice-cloning'
  | 'text-to-speech'
  | 'optical-flow'
  | 'script-to-video';

export type ExtendedAIToolId =
  | 'ai-talking-photo'
  | 'ai-lip-sync'
  | 'ai-music-gen'
  | 'ai-beat-sync'
  | 'ai-auto-reframe'
  | 'ai-background-gen'
  | 'ai-expand'
  | 'ai-denoise'
  | 'ai-thumbnail'
  | 'ai-voice-changer'
  | 'ai-outfit-hair'
  | 'ai-dubbing'
  | 'ai-meme-generator'
  | 'ai-hook-generator'
  | 'ai-face-swap'
  | 'ai-podcast-clipper'
  | 'ai-object-tracking'
  | 'ai-green-screen-pro';

export type CameraMotion = 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'pulse' | 'static';

export type AutoCutLevel = 'light' | 'medium' | 'strong';

export interface AutoCutSegment {
  id: string;
  start: number;
  end: number;
  kept: boolean;
  reason: string;
  category:
    | 'waste'
    | 'inactive-moment'
    | 'inactive-time'
    | 'silence'
    | 'blurry'
    | 'shaky'
    | 'duplicate'
    | 'no-face'
    | 'long-pause'
    | 'talking'
    | 'action'
    | 'music'
    | 'movement';
}

export interface AutoCutResult {
  level: AutoCutLevel;
  originalDuration: number;
  afterCutDuration: number;
  cutCount: number;
  keptCount: number;
  segments: AutoCutSegment[];
}

export type ClipAnimationType =
  | 'none'
  | 'fade-in'
  | 'zoom-in'
  | 'zoom-out'
  | 'slide-left'
  | 'slide-right'
  | 'bounce'
  | 'pulse';

export interface TimelineClip {
  id: string;
  title: string;
  kind: 'image' | 'video' | 'ai-scene';
  src?: string;
  duration: number; // active duration in seconds
  sourceDuration: number; // full source length
  trimStart: number;
  trimEnd: number;
  speed: number; // 0.5 to 2.0
  cameraMotion: CameraMotion;
  accentHex: string;
  visualPrompt?: string;
  /** Keep original audio track during cut & export */
  preserveAudio?: boolean;
  /** Original pixel dimensions for Original (Auto) aspect ratio & resolution export */
  naturalWidth?: number;
  naturalHeight?: number;
  /** Optional region for AI Remover box in normalized 0..1 coordinates */
  removerBox?: { x: number; y: number; w: number; h: number } | null;
  /** Marks clip as an auto-inserted B-Roll cutaway */
  isBRoll?: boolean;
  /** Trim 19-feature per-clip properties */
  volume?: number; // 0..200 (default 100, Auto 85)
  opacity?: number; // 0..100 (default 100)
  rotate?: number; // 0 | 90 | 180 | 270
  flipX?: boolean;
  reversed?: boolean;
  animation?: ClipAnimationType;
  animationDuration?: number; // seconds
  /** Per-clip filter support when Apply To All is unchecked */
  clipFilterId?: string;
  clipFilterCss?: string;
  clipFilterIntensity?: number;
}

export interface AudioClip {
  id: string;
  title: string;
  kind: 'tts' | 'voice-clone' | 'bgm' | 'imported' | 'sfx' | 'record';
  audioUrl: string; // data URL or object URL
  startTime: number;
  duration: number;
  trimStart?: number;
  voiceName?: string;
  volume: number;
}

export type OverlayTrackType = 'Text' | 'Sticker' | 'Effect' | 'PIP' | 'AI Image';

export interface OverlayTrackClip {
  id: string;
  type: OverlayTrackType;
  icon: string;
  label: string;
  color: string;
  startTime: number;
  duration: number;
  linkedAudioId?: string;
  textValue?: string;
  stickerEmoji?: string;
  stickerImageUrl?: string;
  stickerX?: number; // 0..100 %
  stickerY?: number; // 0..100 %
  stickerScale?: number; // 0.35..3.0
  stickerRotation?: number; // degrees
  effectFilter?: string;
  effectRawFilter?: string;
  effectIntensity?: number;
  effectId?: string;
  effectOverlay?: VideoEffects['customEffectOverlay'];
  effectAccent?: string;
  aiImagePrompt?: string;
  linkedPip?: boolean;
}

export type SelectedTimelineTarget =
  | { kind: 'video'; id: string }
  | { kind: 'audio'; id: string }
  | { kind: 'overlay'; id: string };

export interface CaptionBlock {
  id: string;
  startTime: number;
  endTime: number;
  text: string;
  language: AppLanguage;
}

export type TrimFilterPreset =
  | 'none'
  | 'cinematic'
  | 'vivid'
  | 'bw'
  | 'vintage'
  | 'warm-gold'
  | 'cool-teal'
  | 'drama';

export type WatermarkPosition = 'tl' | 'tr' | 'bl' | 'br' | 'center';

export interface VideoEffects {
  ultraHd4K: boolean;
  ultraHdLevel: number; // 0..100
  retouchEnabled: boolean;
  retouchSmooth: number; // 0..100
  retouchGlow: number; // 0..100
  stabilizeEnabled: boolean;
  stabilizeStrength: number; // 0..100
  opticalFlowEnabled: boolean;
  aiRemoverEnabled: boolean;
  // Trim 19-Feature settings
  aiRetouchEnabled?: boolean;
  aiRetouchStrength?: number; // 0..100
  aiAudioClarity?: number; // 0..100
  aiAudioBass?: number; // 0..100
  aiAudioAutoDuck?: boolean;
  aiCameraZoom?: number; // 1.0..1.5
  aiCameraSmooth?: number; // 0..100
  cutoutMode?: 'none' | 'person' | 'chroma';
  cutoutFeather?: number; // 0..30
  cutoutThreshold?: number; // 0..100
  maskShape?: 'none' | 'circle' | 'rectangle' | 'split' | 'vignette';
  maskSize?: number; // 20..100
  maskFeather?: number; // 0..40
  maskInvert?: boolean;
  aiBackgroundMode?: 'original' | 'blur' | 'studio-dark' | 'neon-gradient' | 'sunset' | 'solid-black';
  aiBackgroundBlur?: number; // 0..30
  smartMaskTarget?: 'none' | 'subject' | 'sky' | 'center-object' | 'vignette';
  smartMaskStrength?: number; // 0..100
  smartMaskFeather?: number; // 0..40
  noiseReductionEnabled?: boolean;
  noiseReductionLevel?: number; // 0..100
  noiseHissFilter?: 'low' | 'medium' | 'high';
  filterPreset?: TrimFilterPreset;
  filterIntensity?: number; // 0..100
  // Dedicated Filters Page (15 categories + Presets + Intensity 0-100 + Apply To All)
  proFilterId?: string;
  proFilterCategory?: string;
  proFilterCss?: string;
  proFilterIntensity?: number; // 0..100
  proFilterApplyAll?: boolean;
  // 13 Adjust Sliders
  adjustExposure?: number; // -50..50
  adjustContrast?: number; // -50..50
  adjustBrightness?: number; // -50..50
  adjustSaturation?: number; // -50..50
  adjustSharpness?: number; // 0..100
  adjustHighlight?: number; // -50..50
  adjustShadow?: number; // -50..50
  adjustTemp?: number; // -50..50
  adjustTone?: number; // -50..50
  adjustVignette?: number; // 0..100
  adjustHslHue?: number; // -180..180
  adjustPaletteTint?: 'none' | 'warm' | 'cool' | 'rose' | 'emerald' | 'amber' | 'violet';
  adjustColorCorrection?: number; // 0..100
  // Canvas Background (Color / Blur / Image)
  bgMode?: 'none' | 'color' | 'blur' | 'image';
  bgColor?: string;
  bgBlur?: number; // 0..30
  bgImageUrl?: string;
  // User Custom Watermark (Text / Logo + Position Control)
  customWatermarkEnabled?: boolean;
  customWatermarkType?: 'text' | 'logo';
  customWatermarkText?: string;
  customWatermarkLogoUrl?: string;
  customWatermarkPosition?: WatermarkPosition;
  customWatermarkOpacity?: number; // 10..100
  customWatermarkSize?: number; // 12..48
  trimFeatureModes?: Record<string, 'manual' | 'auto'>;
  customEffectId?: string;
  customEffectFilter?: string;
  customEffectIntensity?: number;
  customEffectOverlay?:
    | 'none'
    | 'vignette'
    | 'scanlines'
    | 'glow'
    | 'leak'
    | 'neon'
    | 'grain'
    | 'prism'
    | 'letterbox'
    | 'shake'
    | 'rain'
    | 'snow'
    | 'rgb'
    | 'mirror';
  customEffectAccent?: string;
}

export type AspectRatio = 'original' | '16:9' | '9:16' | '1:1' | '4:5' | '4:3' | '3:4';

export type ScaleMode = 'fit' | 'fill';

export type ExportResolution = '720p' | '1080p' | '4k';

export type AICaptainStyle = 'vlog' | 'podcast' | 'talking-head' | 'live';

export type PlanTier = 'free' | 'pro-monthly' | 'pro-yearly';

export interface SubscriptionState {
  tier: PlanTier;
  isPro: boolean;
  activatedAt?: number;
  paymentMethod?: string;
  monthlyExportsUsed: number;
  monthKey: string; // YYYY-MM
}

export interface PipConfig {
  url: string;
  name: string;
  kind: 'video' | 'image';
  visible: boolean;
  sizePx: number;
  opacity: number;
  rotate: number;
  whiteBorder: boolean;
  shape: 'square' | 'circle';
  preset: 'tl' | 'tc' | 'tr' | 'bl' | 'bc' | 'br' | 'custom';
  customPos: { leftPct: number; topPct: number } | null;
  startSec: number;
  endSec: number;
  applied: boolean;
  statusMsg?: string;
}

export interface ProjectDraft {
  id: string;
  title: string;
  updatedAt: number;
  aspectRatio: AspectRatio;
  scaleMode?: ScaleMode;
  captionStyle?: 'standard' | 'bold';
  captainStyle?: AICaptainStyle;
  clips: TimelineClip[];
  /** Snapshot of original unedited clips for 1-tap Undo in AI Auto Cut */
  originalClipsBackup?: TimelineClip[];
  autoCutMeta?: AutoCutResult;
  audioClips: AudioClip[];
  captions: CaptionBlock[];
  effects: VideoEffects;
  pip?: PipConfig | null;
  templateTag?: string;
}

export interface SavedExport {
  id: string;
  title: string;
  resolution: ExportResolution;
  fps: 60 | 30;
  duration: number;
  originalDuration?: number;
  cutDuration?: number;
  verifiedDuration?: number;
  sizeBytes?: number;
  thumbnailUrl?: string;
  mimeType?: string;
  createdAt: number;
  noWatermark: boolean;
  downloadUrl?: string;
}

export interface CatalogCardItem {
  id: string;
  titleKey: string;
  fallbackTitle: string;
  subtitle: string;
  category:
    | 'entertainment'
    | 'marketing'
    | 'trending'
    | 'autocut'
    | 'ads'
    | 'travel-vlogs'
    | 'daily-life'
    | 'product-ads'
    | 'beauty'
    | 'fashion';
  image?: string;
  gradient: string;
  durationSec: number;
  toolTrigger?: ToolId;
  defaultTopic: string;
}
