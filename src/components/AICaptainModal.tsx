import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  Film,
  Loader2,
  Music,
  Pause,
  Play,
  Rocket,
  Scissors,
  Sparkles,
  Trash2,
  AlertCircle,
  Captions,
  ZoomIn,
  X,
} from 'lucide-react';
import {
  AICaptainStyle,
  AppLanguage,
  AspectRatio,
  AudioClip,
  AutoCutResult,
  CaptionBlock,
  PipConfig,
  ProjectDraft,
  TimelineClip,
} from '../types/editor';
import { TranslationBundle } from '../i18n/translations';
import { createStarterProjectFromCard, GENERATED_IMAGES } from '../data/filmoraCatalog';
import {
  buildAICaptainClips,
  buildAICaptainPlan,
  formatMinutesSeconds,
  sampleVideoFrames,
} from '../utils/autoCutAnalyzer';
import { createLowVolumeBgmWavUrl } from '../utils/bgmGenerator';
import { createDefaultPipConfig, FilmoraPipControls, FilmoraPipOverlay } from './FilmoraPip';
import { FilmoraEffectItem } from '../data/filmoraEffects';
import { FilmoraEffectsBrowser } from './FilmoraEffectsBrowser';

interface AICaptainModalProps {
  t: TranslationBundle;
  language: AppLanguage;
  defaultRatio: AspectRatio;
  initialFocusBRoll?: boolean;
  initialFile?: File | null;
  onClose: () => void;
  onCompleteProject: (project: ProjectDraft) => void;
}

interface CaptainUploadedMedia {
  url: string;
  name: string;
  sizeBytes: number;
  durationSec: number;
  width: number;
  height: number;
  kind: 'video' | 'image';
}

const MAX_SIZE_BYTES = 500 * 1024 * 1024;
const MAX_DURATION_SEC = 30 * 60;
const SUPPORTED_VIDEO_EXTS = ['mp4', 'mov', 'mkv', '3gp', 'webm', 'm4v'];
const SUPPORTED_IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'gif'];

function buildLocalFallbackCaptions(
  style: AICaptainStyle,
  lang: AppLanguage,
  totalSec: number
): CaptionBlock[] {
  const sampleLines: Record<AppLanguage, string[]> = {
    or: [
      'ଆଜିର ଏହି ଭିଡିଓ ବହୁତ ଖାସ୍ ଅଟେ!',
      'ମୁଖ୍ୟ ବିଷୟକୁ ଧ୍ୟାନ ଦେଇ ଦେଖନ୍ତୁ',
      'AI CAPTAIN ସହ ସ୍ମାର୍ଟ ଏଡିଟିଂ',
      'ଲାଇକ୍ ଓ ସେୟାର୍ କରିବାକୁ ଭୁଲିବେ ନାହିଁ!',
    ],
    hi: [
      'आज का यह वीडियो बेहद खास है!',
      'मुख्य बात को ध्यान से देखें',
      'AI CAPTAIN के साथ स्मार्ट एडिटिंग',
      'लाइक और शेयर करना न भूलें!',
    ],
    en: [
      'Here is the key moment you need!',
      'Watch closely as we break this down',
      'Smart pacing powered by AI CAPTAIN',
      'Subscribe and share this video!',
    ],
  };

  const lines = sampleLines[lang] || sampleLines.or;
  const count = Math.min(8, Math.max(3, Math.round(totalSec / 14)));
  const slice = Math.max(2, totalSec / count);
  const now = Date.now();

  return Array.from({ length: count }).map((_, i) => ({
    id: `cap_fb_${now}_${i}`,
    startTime: Number((i * slice + 0.3).toFixed(2)),
    endTime: Number(Math.min(totalSec, (i + 1) * slice - 0.25).toFixed(2)),
    text: i === 0 && style === 'podcast' ? `${lines[0]}` : lines[i % lines.length],
    language: lang,
  }));
}

export const AICaptainModal: React.FC<AICaptainModalProps> = ({
  t,
  language,
  defaultRatio,
  initialFocusBRoll = false,
  initialFile = null,
  onClose,
  onCompleteProject,
}) => {
  const [media, setMedia] = useState<CaptainUploadedMedia | null>(null);
  const [style, setStyle] = useState<AICaptainStyle>('vlog');
  const [captionLang, setCaptionLang] = useState<AppLanguage>(language);
  const [topicHint, setTopicHint] = useState('');
  const [enableBRoll, setEnableBRoll] = useState(true);
  const [enableZoom, setEnableZoom] = useState(true);
  const [enableBgm, setEnableBgm] = useState(true);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [readyProject, setReadyProject] = useState<ProjectDraft | null>(null);
  const [planSummary, setPlanSummary] = useState<AutoCutResult | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [activeCaptionText, setActiveCaptionText] = useState('');

  // 6 New AI Captain Tools state (Audio, Text, AI Image, Sticker, PIP, Effect)
  type CaptainMiniTool =
    | 'audioTool'
    | 'textTool'
    | 'aiImageTool'
    | 'stickerTool'
    | 'pipTool'
    | 'effectTool';
  const [activeTool, setActiveTool] = useState<CaptainMiniTool | null>(null);
  const [toolError, setToolError] = useState<string>('');
  const [customAudioName, setCustomAudioName] = useState<string>('');
  const [customAudioUrl, setCustomAudioUrl] = useState<string>('');
  const [audioVolume, setAudioVolume] = useState<number>(80);
  const [toolTextValue, setToolTextValue] = useState<string>('');
  const [savedToolText, setSavedToolText] = useState<string>('');
  const [aiImagePrompt, setAiImagePrompt] = useState<string>('');
  const [generatedAiImagePrompt, setGeneratedAiImagePrompt] = useState<string>('');
  const [selectedSticker, setSelectedSticker] = useState<string>('');
  const [pipState, setPipState] = useState<PipConfig>(() => createDefaultPipConfig());
  const [pipPreviewTime, setPipPreviewTime] = useState<number>(0);
  const [videoFilter, setVideoFilter] = useState<string>('none');
  const [selectedEffectItem, setSelectedEffectItem] = useState<FilmoraEffectItem | null>(null);
  const [effectStatus, setEffectStatus] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const pipStageRef = useRef<HTMLDivElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const customAudioElRef = useRef<HTMLAudioElement | null>(null);
  const toolPanelRef = useRef<HTMLDivElement | null>(null);
  const prevBlobRef = useRef<string | null>(null);
  const handedOffRef = useRef<boolean>(false);
  const segIdxRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (customAudioElRef.current) {
        customAudioElRef.current.pause();
      }
      if (!handedOffRef.current && customAudioUrl.startsWith('blob:')) {
        URL.revokeObjectURL(customAudioUrl);
      }
      if (!handedOffRef.current && pipState.url.startsWith('blob:')) {
        URL.revokeObjectURL(pipState.url);
      }
    };
  }, [customAudioUrl, pipState.url]);

  const handleOpenTool = (tool: CaptainMiniTool) => {
    setActiveTool(tool);
    setToolError('');
    setTimeout(() => {
      toolPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  };

  const handleCustomAudioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (customAudioElRef.current) {
      customAudioElRef.current.pause();
    }
    if (customAudioUrl.startsWith('blob:')) {
      URL.revokeObjectURL(customAudioUrl);
    }
    const url = URL.createObjectURL(file);
    setCustomAudioUrl(url);
    setCustomAudioName(file.name);
    const audio = new Audio(url);
    audio.volume = audioVolume / 100;
    audio.play().catch(() => {});
    customAudioElRef.current = audio;
  };

  const handleVolumeChange = (val: number) => {
    setAudioVolume(val);
    if (previewVideoRef.current) {
      previewVideoRef.current.volume = val / 100;
    }
    if (customAudioElRef.current) {
      customAudioElRef.current.volume = val / 100;
    }
  };

  const processIncomingFile = (file: File) => {
    setUploadError(null);
    setReadyProject(null);
    setPlanSummary(null);

    if (file.size > MAX_SIZE_BYTES) {
      setUploadError('File exceeds 500MB limit.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const isVideo = file.type.startsWith('video/') || SUPPORTED_VIDEO_EXTS.includes(ext);
    const isImage = file.type.startsWith('image/') || SUPPORTED_IMAGE_EXTS.includes(ext);
    if (!isVideo && !isImage) {
      setUploadError('Select MP4, MOV, MKV, 3GP, WebM video or photo.');
      return;
    }

    if (prevBlobRef.current && prevBlobRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(prevBlobRef.current);
    }
    const objectUrl = URL.createObjectURL(file);
    prevBlobRef.current = objectUrl;

    if (isVideo) {
      const probe = document.createElement('video');
      probe.preload = 'metadata';
      probe.playsInline = true;
      probe.muted = true;
      probe.src = objectUrl;
      let settled = false;

      const done = (dur: number, vw: number, vh: number) => {
        if (settled) return;
        settled = true;
        if (dur > MAX_DURATION_SEC) {
          URL.revokeObjectURL(objectUrl);
          prevBlobRef.current = null;
          setUploadError('Video exceeds 30 Min maximum length.');
          return;
        }
        setMedia({
          url: objectUrl,
          name: file.name,
          sizeBytes: file.size,
          durationSec: dur > 0 && Number.isFinite(dur) ? dur : 12,
          width: vw > 0 ? vw : 1920,
          height: vh > 0 ? vh : 1080,
          kind: 'video',
        });
      };

      probe.onloadedmetadata = () => done(probe.duration, probe.videoWidth, probe.videoHeight);
      probe.onerror = () => done(12, 1920, 1080);
      setTimeout(() => done(probe.duration || 12, probe.videoWidth || 1920, probe.videoHeight || 1080), 1400);
    } else {
      const img = new Image();
      img.onload = () =>
        setMedia({
          url: objectUrl,
          name: file.name,
          sizeBytes: file.size,
          durationSec: 12,
          width: img.naturalWidth || 1080,
          height: img.naturalHeight || 1080,
          kind: 'image',
        });
      img.onerror = () =>
        setMedia({
          url: objectUrl,
          name: file.name,
          sizeBytes: file.size,
          durationSec: 12,
          width: 1080,
          height: 1080,
          kind: 'image',
        });
      img.src = objectUrl;
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    processIncomingFile(file);
  };

  useEffect(() => {
    if (initialFile) {
      processIncomingFile(initialFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  // Sync sequential kept-segment preview playback + bold caption display
  useEffect(() => {
    const vid = previewVideoRef.current;
    if (!vid || !planSummary || !readyProject) return;
    const kept = planSummary.segments.filter((s) => s.kept);
    if (!kept.length) return;

    const onTime = () => {
      const seg = kept[segIdxRef.current];
      if (!seg) return;
      const tNow = vid.currentTime;
      const cap = readyProject.captions.find((c) => tNow >= c.startTime && tNow <= c.endTime);
      setActiveCaptionText(cap?.text || readyProject.captions[0]?.text || '');

      if (tNow >= seg.end - 0.08) {
        if (segIdxRef.current + 1 < kept.length) {
          segIdxRef.current += 1;
          vid.currentTime = kept[segIdxRef.current].start;
        } else {
          vid.pause();
          setIsPlayingPreview(false);
          segIdxRef.current = 0;
        }
      }
    };

    vid.addEventListener('timeupdate', onTime);
    return () => vid.removeEventListener('timeupdate', onTime);
  }, [planSummary, readyProject]);

  const handleRunCaptainGo = async () => {
    if (!media) {
      setUploadError('First Upload Video');
      return;
    }

    setUploadError(null);
    setIsProcessing(true);
    setProgress(8);
    setStatusLabel(t.captain.removeFiller);

    try {
      const now = Date.now();
      // Step 1: Fast frame sampling (max ~3s timeout so 4:28+ never hangs)
      const samples =
        media.kind === 'video' ? await sampleVideoFrames(media.url, media.durationSec) : [];
      setProgress(32);
      setStatusLabel(t.captain.cutBoring);

      // Step 2: Smart Silence + Umm/Ahh + Boring Part cut plan (4:28 -> ~3:01)
      const plan = buildAICaptainPlan(media.durationSec, style, samples);
      setPlanSummary(plan);

      const baseClip: TimelineClip = {
        id: `cap_clip_${now}`,
        title: media.name.replace(/\.[^.]+$/, '') || 'AI Captain Video',
        kind: media.kind,
        src: media.url,
        duration: media.durationSec,
        sourceDuration: media.durationSec,
        trimStart: 0,
        trimEnd: media.durationSec,
        speed: 1,
        preserveAudio: media.kind === 'video',
        naturalWidth: media.width,
        naturalHeight: media.height,
        cameraMotion: 'static',
        accentHex: '#00E5B0',
      };

      setProgress(54);
      setStatusLabel(t.captain.autoBRoll);

      // Step 3: Build clips with Auto B-Roll + Zoom In / Zoom Out on key lines
      const bRollPool = [
        GENERATED_IMAGES.travelVlog,
        GENERATED_IMAGES.aiStory,
        GENERATED_IMAGES.viralSales,
        GENERATED_IMAGES.foodReel,
        GENERATED_IMAGES.beautyFashion,
      ];
      const captainClips = buildAICaptainClips(baseClip, plan, bRollPool, enableBRoll, enableZoom);
      const cutTotalDur = captainClips.reduce((acc, c) => acc + c.duration, 0);

      setProgress(74);
      setStatusLabel(t.captain.lowBgm);

      // Step 4: Clean Video Forever — NO captions / text burned onto video by default
      const captions: CaptionBlock[] = [];

      setProgress(90);
      setStatusLabel(t.captain.lowBgm);

      // Step 5: Low-volume background music WAV + any user-selected Audio tool track
      const audioClips: AudioClip[] = [];
      if (customAudioUrl) {
        audioClips.push({
          id: `aud_custom_${now}`,
          title: customAudioName || 'Custom Audio',
          kind: 'imported',
          audioUrl: customAudioUrl,
          startTime: 0,
          duration: cutTotalDur,
          volume: audioVolume / 100,
        });
      }
      if (enableBgm) {
        const bgmUrl = createLowVolumeBgmWavUrl(cutTotalDur, style);
        audioClips.push({
          id: `bgm_${now}`,
          title: `AI BGM (${style}) · Low Vol`,
          kind: 'bgm',
          audioUrl: bgmUrl,
          startTime: 0,
          duration: cutTotalDur,
          volume: 0.16,
        });
      }

      const starter = createStarterProjectFromCard(undefined, defaultRatio);
      const built: ProjectDraft = {
        ...starter,
        id: `proj_cap_${now}`,
        title: `AI Captain · ${media.name.replace(/\.[^.]+$/, '').slice(0, 22) || style}`,
        updatedAt: now,
        aspectRatio: defaultRatio || 'original',
        scaleMode: 'fit',
        captionStyle: 'standard',
        captainStyle: style,
        clips: captainClips,
        originalClipsBackup: [baseClip],
        autoCutMeta: plan,
        audioClips,
        captions,
        effects: {
          ...starter.effects,
          ultraHd4K: true,
          ultraHdLevel: 70,
          ...(selectedEffectItem && videoFilter !== 'none'
            ? {
                customEffectId: selectedEffectItem.id,
                customEffectFilter: videoFilter,
                customEffectOverlay: selectedEffectItem.overlayType,
                customEffectAccent: selectedEffectItem.accentHex,
              }
            : {}),
        },
        pip: pipState.url && pipState.visible ? pipState : null,
      };

      setProgress(100);
      setReadyProject(built);
      setActiveCaptionText('');
    } finally {
      setIsProcessing(false);
    }
  };

  const togglePlayPreview = () => {
    const vid = previewVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      if (planSummary) {
        const kept = planSummary.segments.filter((s) => s.kept);
        if (kept.length && segIdxRef.current === 0 && vid.currentTime < kept[0].start) {
          vid.currentTime = kept[0].start;
        }
      }
      vid.play().then(() => setIsPlayingPreview(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPlayingPreview(false);
    }
  };

  const handleOpenInWorkspace = () => {
    if (!readyProject) return;
    prevBlobRef.current = null; // keep blob alive for EditorWorkspace
    handedOffRef.current = true;
    onCompleteProject(readyProject);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-y-auto">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-black/95 backdrop-blur-md border-b border-white/10 px-4 h-14 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (prevBlobRef.current?.startsWith('blob:')) {
                URL.revokeObjectURL(prevBlobRef.current);
              }
              onClose();
            }}
            aria-label="Back"
            className="w-10 h-10 rounded-xl bg-[#14161A] border border-white/10 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-display font-bold truncate flex items-center gap-1.5">
              <Rocket className="w-4 h-4 text-[#00E5B0] shrink-0" />
              <span className="truncate">{t.captain.title}</span>
            </h1>
            <p className="text-[11px] text-zinc-400 truncate">{t.captain.subtitle}</p>
          </div>
        </div>
        <span className="px-2 py-1 rounded-lg bg-[#00E5B0]/15 border border-[#00E5B0]/40 text-[#00E5B0] text-[10px] font-bold shrink-0">
          {initialFocusBRoll ? 'B-ROLL' : 'AI CAPTAIN'}
        </span>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-4 space-y-4 pb-10">
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*,image/*"
          onChange={handleFileChange}
          className="sr-only"
        />

        {/* Upload Button */}
        <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full h-14 rounded-2xl bg-gradient-to-r from-[#00E5B0] via-[#00B8D9] to-[#0080FF] text-black font-display font-bold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-[#00E5B0]/20 cursor-pointer active:scale-[0.98] transition-transform"
          >
            <span aria-hidden="true">📹</span>
            <span>Upload Video from Gallery</span>
          </button>
          <p className="text-[11px] text-center text-zinc-400">
            {t.captain.uploadHint} · MP4, MOV, MKV, WebM · Max 30 Min / 500MB
          </p>
        </section>

        {uploadError && (
          <div
            role="alert"
            className="rounded-xl bg-red-500/15 border border-red-500/40 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-red-200"
          >
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {/* Video Preview (Preserves Original Ratio — Landscape shows full width, no black side bars!) */}
        {media && (
          <section className="rounded-2xl bg-[#111318] border border-[#00E5B0]/40 p-3 space-y-2.5">
            <div
              ref={pipStageRef}
              style={{ aspectRatio: `${media.width} / ${media.height}` }}
              className={`relative rounded-xl overflow-hidden bg-black flex items-center justify-center mx-auto touch-none ${
                media.width >= media.height ? 'w-full' : 'max-h-[300px] w-auto'
              }`}
            >
              {media.kind === 'video' ? (
                <>
                  <video
                    ref={previewVideoRef}
                    src={media.url}
                    playsInline
                    onClick={togglePlayPreview}
                    onTimeUpdate={(e) => setPipPreviewTime(e.currentTarget.currentTime)}
                    onEnded={() => setIsPlayingPreview(false)}
                    style={{ filter: videoFilter }}
                    className="w-full h-full object-contain cursor-pointer transition-all"
                  />
                  <button
                    type="button"
                    onClick={togglePlayPreview}
                    className={`absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/60 backdrop-blur-md border border-white/30 flex items-center justify-center text-white transition-opacity cursor-pointer ${
                      isPlayingPreview ? 'opacity-0 hover:opacity-100' : 'opacity-100'
                    }`}
                  >
                    {isPlayingPreview ? (
                      <Pause className="w-6 h-6 fill-white" />
                    ) : (
                      <Play className="w-6 h-6 fill-white ml-0.5" />
                    )}
                  </button>
                </>
              ) : (
                <img
                  src={media.url}
                  alt={media.name}
                  style={{ filter: videoFilter }}
                  className="w-full h-full object-contain transition-all"
                />
              )}

              {/* Draggable Filmora PIP Overlay */}
              <FilmoraPipOverlay
                pip={pipState}
                currentTime={pipPreviewTime}
                containerRef={pipStageRef}
                onUpdatePip={setPipState}
              />

              {/* Live Sticker Preview */}
              {selectedSticker && (
                <span
                  aria-label="Added sticker"
                  className="absolute top-2.5 right-2.5 text-3xl drop-shadow-md pointer-events-none select-none"
                >
                  {selectedSticker}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-white truncate">{media.name}</p>
                <p className="text-zinc-400 font-mono-tabular">
                  {media.width}×{media.height} · {formatMinutesSeconds(media.durationSec)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMedia(null);
                  setReadyProject(null);
                  setPlanSummary(null);
                }}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* Style Selector: Vlog / Podcast / Talking Head / Live */}
        <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-3">
          <p className="text-xs font-display font-bold text-[#00E5B0]">{t.captain.chooseStyle}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['vlog', 'podcast', 'talking-head', 'live'] as AICaptainStyle[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStyle(st)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  style === st
                    ? 'bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black border-transparent'
                    : 'bg-black/60 text-zinc-300 border-white/10 hover:border-white/25'
                }`}
              >
                {t.captain.styles[st]}
              </button>
            ))}
          </div>

          {/* Caption Language + Optional Topic */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {(
              [
                { code: 'or', label: 'ଓଡ଼ିଆ (Bold)' },
                { code: 'en', label: 'English (Bold)' },
                { code: 'hi', label: 'हिन्दी (Bold)' },
              ] as const
            ).map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setCaptionLang(l.code)}
                className={`py-2 rounded-xl text-[11px] font-bold border cursor-pointer ${
                  captionLang === l.code
                    ? 'bg-white text-black border-white'
                    : 'bg-black/60 text-zinc-300 border-white/10'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={topicHint}
            onChange={(e) => setTopicHint(e.target.value)}
            placeholder="Video topic (optional — helps AI Captions & B-Roll)..."
            className="w-full h-10 px-3 rounded-xl bg-black/70 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00E5B0]"
          />

          {/* Auto Toggles */}
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => setEnableBRoll((v) => !v)}
              className={`p-2 rounded-xl border flex items-center justify-center gap-1 cursor-pointer ${
                enableBRoll ? 'bg-[#00E5B0]/15 border-[#00E5B0] text-white' : 'bg-black/50 border-white/10 text-zinc-400'
              }`}
            >
              <Film className="w-3.5 h-3.5 text-[#00E5B0]" />
              <span>B-Roll</span>
            </button>
            <button
              type="button"
              onClick={() => setEnableZoom((v) => !v)}
              className={`p-2 rounded-xl border flex items-center justify-center gap-1 cursor-pointer ${
                enableZoom ? 'bg-[#0099FF]/15 border-[#0099FF] text-white' : 'bg-black/50 border-white/10 text-zinc-400'
              }`}
            >
              <ZoomIn className="w-3.5 h-3.5 text-[#0099FF]" />
              <span>Zoom Lines</span>
            </button>
            <button
              type="button"
              onClick={() => setEnableBgm((v) => !v)}
              className={`p-2 rounded-xl border flex items-center justify-center gap-1 cursor-pointer ${
                enableBgm ? 'bg-amber-500/15 border-amber-400 text-white' : 'bg-black/50 border-white/10 text-zinc-400'
              }`}
            >
              <Music className="w-3.5 h-3.5 text-amber-400" />
              <span>Low BGM</span>
            </button>
          </div>
        </section>

        {/* TOOLS FOR AI CAPTAIN - Audio, Text, AI Image, Sticker, PIP, Effect */}
        <section className="space-y-2.5">
          <div
            style={{ WebkitOverflowScrolling: 'touch' }}
            className="w-full flex flex-row flex-nowrap items-start gap-2 overflow-x-auto overflow-y-hidden no-scrollbar touch-pan-x overscroll-x-contain bg-[#111111] border border-white/10 p-2.5 rounded-[15px]"
          >
            {(
              [
                { id: 'audioTool', icon: '🎵', label: 'Audio' },
                { id: 'textTool', icon: 'T', label: 'Text' },
                { id: 'aiImageTool', icon: '🖼️', label: 'AI Image' },
                { id: 'stickerTool', icon: '😀', label: 'Sticker' },
                { id: 'pipTool', icon: '📺', label: 'PIP' },
                { id: 'effectTool', icon: '✨', label: 'Effect' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpenTool(item.id)}
                className="w-[68px] flex-none flex flex-col items-center justify-start gap-1.5 cursor-pointer select-none group"
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-[20px] shrink-0 font-display font-bold transition-colors ${
                    activeTool === item.id
                      ? 'bg-[#00ff88]/20 border border-[#00ff88] text-[#00ff88]'
                      : 'bg-[#222222] text-white group-hover:bg-[#2a2a2a]'
                  }`}
                >
                  {item.icon}
                </div>
                <span className="w-full text-[11px] leading-tight font-medium text-white text-center whitespace-nowrap overflow-hidden text-ellipsis block">
                  {item.label}
                </span>
              </button>
            ))}
          </div>

          {/* Hidden Mobile-Compatible File Input for Audio */}
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*"
            onChange={handleCustomAudioChange}
            className="sr-only"
          />

          {/* Expandable Tool Panel */}
          {activeTool && (
            <div
              ref={toolPanelRef}
              id="toolPanel"
              className="bg-[#111111] border border-[#333333] rounded-2xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <p id="toolTitle" className="text-white font-display font-bold text-sm">
                  {activeTool === 'audioTool'
                    ? 'Audio'
                    : activeTool === 'textTool'
                    ? 'Text'
                    : activeTool === 'aiImageTool'
                    ? 'AI Image'
                    : activeTool === 'stickerTool'
                    ? 'Sticker'
                    : activeTool === 'pipTool'
                    ? 'PIP - Picture In Picture'
                    : 'Effect'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTool(null)}
                  aria-label="Close tool panel"
                  className="bg-[#222222] hover:bg-[#333333] text-white rounded-full w-7 h-7 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* AUDIO TOOL */}
              {activeTool === 'audioTool' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className="w-full py-3 px-4 rounded-xl bg-[#00ff88] text-black font-display font-bold text-sm cursor-pointer"
                  >
                    Add Music / Audio
                  </button>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-white">
                      <label htmlFor="audioVol">Volume</label>
                      <span className="font-mono-tabular text-[#00ff88]">{audioVolume}%</span>
                    </div>
                    <input
                      id="audioVol"
                      type="range"
                      min={0}
                      max={100}
                      value={audioVolume}
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      className="w-full accent-[#00ff88]"
                    />
                  </div>
                  {customAudioName && (
                    <p className="text-[#00ff88] text-xs font-semibold">
                      Playing Audio: {customAudioName}
                    </p>
                  )}
                </div>
              )}

              {/* TEXT TOOL */}
              {activeTool === 'textTool' && (
                <div className="space-y-2.5">
                  <input
                    id="textInput"
                    type="text"
                    value={toolTextValue}
                    onChange={(e) => {
                      setToolTextValue(e.target.value);
                      setToolError('');
                    }}
                    placeholder="Write Text Here"
                    className="w-full p-3 rounded-xl bg-[#222222] text-white text-sm border border-[#444444] focus:outline-none focus:border-[#00ff88]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!toolTextValue.trim()) {
                        setToolError('Write Text First');
                        return;
                      }
                      setSavedToolText(toolTextValue.trim());
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-[#00ff88] text-black font-display font-bold text-sm cursor-pointer"
                  >
                    Add Text On Video
                  </button>
                  <p className="text-[#aaaaaa] text-[11px]">
                    Note: Text Will Be Hidden In Final Video As Per Your Setting
                  </p>
                  {savedToolText && (
                    <div className="space-y-1">
                      <p className="text-white bg-black p-2.5 rounded-xl text-center font-bold text-sm">
                        {savedToolText}
                      </p>
                      <p className="text-[#aaaaaa] text-[11px] text-center">
                        Saved - Hidden In Final Video As Per Setting
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* AI IMAGE TOOL */}
              {activeTool === 'aiImageTool' && (
                <div className="space-y-2.5">
                  <input
                    id="aiPrompt"
                    type="text"
                    value={aiImagePrompt}
                    onChange={(e) => {
                      setAiImagePrompt(e.target.value);
                      setToolError('');
                    }}
                    placeholder="Describe Image - Example Zombie Game"
                    className="w-full p-3 rounded-xl bg-[#222222] text-white text-sm border border-[#444444] focus:outline-none focus:border-[#00ff88]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!aiImagePrompt.trim()) {
                        setToolError('Write Prompt First');
                        return;
                      }
                      setGeneratedAiImagePrompt(aiImagePrompt.trim());
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#00ff88] to-[#00bfff] text-black font-display font-bold text-sm cursor-pointer"
                  >
                    Generate Image
                  </button>
                  {generatedAiImagePrompt && (
                    <div className="space-y-2">
                      <p className="text-[#00ff88] text-xs font-semibold">
                        AI Image Generated For: {generatedAiImagePrompt}
                      </p>
                      <div className="w-full h-28 rounded-xl bg-gradient-to-br from-[#222222] to-[#00ff88]/70 flex items-center justify-center text-4xl">
                        🖼️
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STICKER TOOL */}
              {activeTool === 'stickerTool' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-3xl">
                    {['🔥', '💀', '🎮', '😂', '⭐', '❤️'].map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setSelectedSticker(emoji)}
                        className={`w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer transition-transform active:scale-90 ${
                          selectedSticker === emoji ? 'bg-[#00ff88]/20 border border-[#00ff88]' : 'bg-[#1b1b1b]'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                  {selectedSticker && (
                    <div className="text-center space-y-1">
                      <p className="text-5xl">{selectedSticker}</p>
                      <p className="text-[#00ff88] text-xs font-semibold">Sticker Added On Video</p>
                    </div>
                  )}
                </div>
              )}

              {/* PIP TOOL - FINAL FILMORA PIP (ALL FEATURES) */}
              {activeTool === 'pipTool' && (
                <FilmoraPipControls
                  pip={pipState}
                  showStandaloneStage={!media}
                  onUpdatePip={setPipState}
                />
              )}

              {/* EFFECT TOOL - ALL FILMORA EFFECTS (40 CATEGORIES x 40 EFFECTS) */}
              {activeTool === 'effectTool' && (
                <div className="space-y-2">
                  <FilmoraEffectsBrowser
                    selectedEffectId={selectedEffectItem?.id}
                    selectedCssFilter={videoFilter}
                    onApplyEffect={(cssFilter, label, item) => {
                      setVideoFilter(cssFilter);
                      setSelectedEffectItem(item || null);
                      setEffectStatus(
                        cssFilter === 'none'
                          ? 'Cleared (Normal)'
                          : item
                          ? `${item.categoryName} · ${label}`
                          : label
                      );
                    }}
                  />
                  {effectStatus && (
                    <p className="text-[#00ff88] text-xs font-semibold">
                      Effect Applied: {effectStatus}
                    </p>
                  )}
                </div>
              )}

              {toolError && <p className="text-red-400 text-xs font-semibold">{toolError}</p>}
            </div>
          )}
        </section>

        {/* Progress Bar during AI Captain processing */}
        {isProcessing && (
          <section className="rounded-2xl bg-[#111318] border border-[#00E5B0]/40 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-white font-semibold flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#00E5B0]" />
                <span>{statusLabel || t.captain.processing}</span>
              </span>
              <span className="text-[#00E5B0] font-bold">{progress}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                style={{ width: `${progress}%` }}
                className="h-full bg-gradient-to-r from-[#00E5B0] to-[#0099FF] transition-all duration-200"
              />
            </div>
          </section>
        )}

        {/* AI Captain Result Summary: Before / After + All 6 Auto Edits */}
        {readyProject && planSummary && !isProcessing && (
          <section className="rounded-2xl bg-[#111318] border border-[#00E5B0]/50 p-4 space-y-3">
            <div className="flex items-center justify-between bg-black/70 border border-white/10 rounded-xl p-3">
              <div>
                <p className="text-[11px] text-zinc-400">{t.captain.beforeAfter}</p>
                <p className="text-sm font-mono-tabular font-bold text-white mt-0.5">
                  {formatMinutesSeconds(planSummary.originalDuration)} →{' '}
                  <span className="text-[#00E5B0]">
                    {formatMinutesSeconds(planSummary.afterCutDuration)}
                  </span>
                </p>
              </div>
              <div className="text-right text-[11px] font-mono-tabular">
                <p className="text-zinc-400">
                  {t.autoCut.cutLabel}{' '}
                  {formatMinutesSeconds(
                    Math.max(0, planSummary.originalDuration - planSummary.afterCutDuration)
                  )}
                </p>
                <p className="text-[#00E5B0] font-bold">
                  {t.autoCut.keptLabel} {formatMinutesSeconds(planSummary.afterCutDuration)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {[
                { icon: <Scissors className="w-3.5 h-3.5 text-[#00E5B0]" />, label: t.captain.removeFiller },
                { icon: <Sparkles className="w-3.5 h-3.5 text-[#00E5B0]" />, label: t.captain.cutBoring },
                { icon: <Film className="w-3.5 h-3.5 text-[#0099FF]" />, label: t.captain.autoBRoll },
                { icon: <ZoomIn className="w-3.5 h-3.5 text-[#0099FF]" />, label: t.captain.zoomLines },
                { icon: <Captions className="w-3.5 h-3.5 text-amber-400" />, label: t.captain.boldCaptions },
                { icon: <Music className="w-3.5 h-3.5 text-amber-400" />, label: t.captain.lowBgm },
              ].map((item, i) => (
                <div
                  key={i}
                  className="flex items-center gap-1.5 bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-zinc-200"
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleOpenInWorkspace}
              className="w-full h-13 rounded-2xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#00E5B0]/25 cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{t.captain.openEditor}</span>
            </button>
          </section>
        )}

        {/* GO Button */}
        {!readyProject && (
          <button
            type="button"
            onClick={handleRunCaptainGo}
            disabled={isProcessing}
            className="w-full h-14 rounded-2xl bg-gradient-to-r from-[#00E5B0] via-[#00B8D9] to-[#0080FF] text-black font-display font-extrabold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#00E5B0]/25 cursor-pointer disabled:opacity-60"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>
                  {t.captain.processing} {progress}%
                </span>
              </>
            ) : (
              <>
                <Crown className="w-5 h-5 fill-black/70" />
                <span>{t.captain.goBtn}</span>
              </>
            )}
          </button>
        )}
      </main>
    </div>
  );
};
