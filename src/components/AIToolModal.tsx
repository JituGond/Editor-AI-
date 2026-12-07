import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Play,
  Pause,
  Loader2,
  Mic,
  Volume2,
  Captions,
  FileText,
  Video,
  Image as ImageIcon,
  Wand2,
  Sparkles,
  Scissors,
  Eraser,
  Activity,
  Waves,
  AlertCircle,
  CheckCircle2,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import {
  AppLanguage,
  AspectRatio,
  AudioClip,
  AutoCutLevel,
  AutoCutResult,
  CaptionBlock,
  ProjectDraft,
  TimelineClip,
  ToolId,
} from '../types/editor';
import { TranslationBundle } from '../i18n/translations';
import { apiPostJson } from '../utils/apiClient';
import { createStarterProjectFromCard } from '../data/filmoraCatalog';
import {
  buildAutoCutPlan,
  buildClipsFromAutoCut,
  formatMinutesSeconds,
  FrameSample,
  sampleVideoFrames,
} from '../utils/autoCutAnalyzer';

interface AIToolModalProps {
  mode: ToolId | 'marketing-ad';
  t: TranslationBundle;
  language: AppLanguage;
  defaultRatio: AspectRatio;
  overrideRatio?: AspectRatio;
  onClose: () => void;
  onCreateProject: (project: ProjectDraft) => void;
}

interface UploadedMediaInfo {
  url: string;
  name: string;
  sizeBytes: number;
  durationSec: number;
  width: number;
  height: number;
  kind: 'video' | 'image';
}

const MAX_SIZE_BYTES = 500 * 1024 * 1024; // 500MB
const MAX_DURATION_SEC = 30 * 60; // 30 Min
const SUPPORTED_VIDEO_EXTS = ['mp4', 'mov', 'mkv', '3gp', 'webm', 'm4v'];
const SUPPORTED_IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'gif'];

const TOOL_SUBTITLES: Record<ToolId | 'marketing-ad', string> = {
  'image-to-video': 'Upload Video OR Upload Photo to animate with AI motion',
  'text-to-video': 'Upload Video to add background video & text scenes',
  'video-gen': 'Upload Video to transform video with AI styles',
  'ai-auto-cut': 'Upload Video — Cut Waste, Silence & Blurry, Keep Action & Talk',
  'ai-ultra-hd': 'Upload Video — Enhance clarity & upscale to 4K',
  retouch: 'Upload Video — Face Beauty & studio glow for video',
  'ai-remover': 'Upload Video — Remove unwanted object from video',
  'ai-captions': 'Upload Video — Auto subtitles in Odia, Hindi & English',
  stabilize: 'Upload Video — Stabilize shaky handheld video',
  'ai-voice-cloning': 'Upload Video — Change voice of video with AI clone',
  'text-to-speech': 'Upload Video — Add AI voiceover to video',
  'optical-flow': 'Upload Video — Smooth 60FPS slow motion interpolation',
  'script-to-video': 'Upload Video — Make video from script + video',
  'marketing-ad': 'Upload Video or Photo — Create Viral Sales Ad',
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const AIToolModal: React.FC<AIToolModalProps> = ({
  mode,
  t,
  language,
  defaultRatio,
  overrideRatio,
  onClose,
  onCreateProject,
}) => {
  const effectiveRatio = overrideRatio || defaultRatio || 'original';
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMediaInfo | null>(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [isCutPreviewActive, setIsCutPreviewActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);

  // AI Auto Cut states
  const [cutLevel, setCutLevel] = useState<AutoCutLevel>('medium');
  const [analyzingCut, setAnalyzingCut] = useState(false);
  const [frameSamples, setFrameSamples] = useState<FrameSample[]>([]);
  const [autoCutPlan, setAutoCutPlan] = useState<AutoCutResult | null>(null);
  const [isRestoredOriginal, setIsRestoredOriginal] = useState(false);

  const [prompt, setPrompt] = useState(
    mode === 'marketing-ad'
      ? 'Luminaire Vitamin C Glow Serum — 20% Off Launch'
      : mode === 'ai-captions'
      ? 'Auto subtitles for uploaded video'
      : mode === 'text-to-speech' || mode === 'ai-voice-cloning'
      ? 'Welcome to Editor AI, let us turn every clip into a viral story.'
      : 'Golden hour cinematic moments with smooth transitions'
  );
  const [offer, setOffer] = useState('20% Off Today');
  const [category, setCategory] = useState('Beauty & Skincare');
  const [targetLang, setTargetLang] = useState<AppLanguage>(language);
  const [voiceName, setVoiceName] = useState<'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr'>('Kore');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const cutSegIdxRef = useRef<number>(0);

  // Note: Do NOT revoke blob URL on unmount if we passed it to EditorWorkspace;
  // only revoke when replacing media or deleting inside this modal.
  const prevBlobRef = useRef<string | null>(null);
  const clearPreviousBlobIfUnused = (urlToFree?: string) => {
    if (urlToFree && urlToFree.startsWith('blob:')) {
      URL.revokeObjectURL(urlToFree);
    }
  };

  // Recompute AI Auto Cut plan whenever uploadedMedia, cutLevel, or frameSamples change
  useEffect(() => {
    if (mode !== 'ai-auto-cut' || !uploadedMedia) return;
    if (isRestoredOriginal) return;
    const plan = buildAutoCutPlan(uploadedMedia.durationSec, cutLevel, frameSamples);
    setAutoCutPlan(plan);
  }, [mode, uploadedMedia, cutLevel, frameSamples, isRestoredOriginal]);

  // Sequential Preview Playback over ONLY Kept segments when Preview Cut Video is active
  useEffect(() => {
    const vid = previewVideoRef.current;
    if (!vid || !isCutPreviewActive || !autoCutPlan) return;

    const kept = autoCutPlan.segments.filter((s) => s.kept);
    if (!kept.length) return;

    const handleTimeUpdate = () => {
      const activeSeg = kept[cutSegIdxRef.current];
      if (!activeSeg) return;
      if (vid.currentTime >= activeSeg.end - 0.08) {
        if (cutSegIdxRef.current + 1 < kept.length) {
          cutSegIdxRef.current += 1;
          vid.currentTime = kept[cutSegIdxRef.current].start;
        } else {
          vid.pause();
          setIsPreviewPlaying(false);
          setIsCutPreviewActive(false);
          cutSegIdxRef.current = 0;
        }
      }
    };

    vid.addEventListener('timeupdate', handleTimeUpdate);
    return () => vid.removeEventListener('timeupdate', handleTimeUpdate);
  }, [isCutPreviewActive, autoCutPlan]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    setValidationNotice(null);
    setError(null);

    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_SIZE_BYTES) {
      setUploadError('File exceeds 500MB maximum size limit.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const isVideo = file.type.startsWith('video/') || SUPPORTED_VIDEO_EXTS.includes(ext);
    const isImage = file.type.startsWith('image/') || SUPPORTED_IMAGE_EXTS.includes(ext);

    if (!isVideo && !isImage) {
      setUploadError('Please select a supported video (MP4, MOV, MKV, 3GP, WebM) or photo.');
      return;
    }

    clearPreviousBlobIfUnused(prevBlobRef.current || undefined);
    const objectUrl = URL.createObjectURL(file);
    prevBlobRef.current = objectUrl;

    if (isVideo) {
      const probe = document.createElement('video');
      probe.preload = 'metadata';
      probe.playsInline = true;
      probe.muted = true;
      probe.src = objectUrl;

      let settled = false;
      const finalizeVideo = async (dur: number, vw: number, vh: number) => {
        if (settled) return;
        settled = true;
        if (dur > MAX_DURATION_SEC) {
          URL.revokeObjectURL(objectUrl);
          prevBlobRef.current = null;
          setUploadError('Video exceeds 30 Min maximum length.');
          return;
        }
        const safeDur = dur > 0 && Number.isFinite(dur) ? dur : 12;
        const safeW = vw > 0 ? vw : 1920;
        const safeH = vh > 0 ? vh : 1080;
        setIsPreviewPlaying(false);
        setIsCutPreviewActive(false);
        setIsRestoredOriginal(false);
        setUploadedMedia({
          url: objectUrl,
          name: file.name,
          sizeBytes: file.size,
          durationSec: safeDur,
          width: safeW,
          height: safeH,
          kind: 'video',
        });

        if (mode === 'ai-auto-cut') {
          setAnalyzingCut(true);
          const samples = await sampleVideoFrames(objectUrl, safeDur);
          setFrameSamples(samples);
          setAutoCutPlan(buildAutoCutPlan(safeDur, cutLevel, samples));
          setAnalyzingCut(false);
        }
      };

      probe.onloadedmetadata = () => {
        void finalizeVideo(probe.duration, probe.videoWidth, probe.videoHeight);
      };
      probe.onerror = () => {
        void finalizeVideo(12, 1920, 1080);
      };
      setTimeout(() => {
        void finalizeVideo(probe.duration || 12, probe.videoWidth || 1920, probe.videoHeight || 1080);
      }, 1500);
    } else {
      const imgProbe = new Image();
      let settledImg = false;
      const finalizeImage = (iw: number, ih: number) => {
        if (settledImg) return;
        settledImg = true;
        setIsPreviewPlaying(false);
        setIsCutPreviewActive(false);
        setIsRestoredOriginal(false);
        setUploadedMedia({
          url: objectUrl,
          name: file.name,
          sizeBytes: file.size,
          durationSec: 5,
          width: iw > 0 ? iw : 1080,
          height: ih > 0 ? ih : 1080,
          kind: 'image',
        });
      };
      imgProbe.onload = () => finalizeImage(imgProbe.naturalWidth, imgProbe.naturalHeight);
      imgProbe.onerror = () => finalizeImage(1080, 1080);
      imgProbe.src = objectUrl;
    }
  };

  const togglePreviewPlay = () => {
    const vid = previewVideoRef.current;
    if (!vid) return;
    setIsCutPreviewActive(false);
    if (vid.paused) {
      vid.play().then(() => setIsPreviewPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPreviewPlaying(false);
    }
  };

  const handleToggleCutPreview = () => {
    const vid = previewVideoRef.current;
    if (!vid || !autoCutPlan) return;
    const kept = autoCutPlan.segments.filter((s) => s.kept);
    if (!kept.length) return;

    if (isCutPreviewActive && !vid.paused) {
      vid.pause();
      setIsPreviewPlaying(false);
      setIsCutPreviewActive(false);
      return;
    }

    cutSegIdxRef.current = 0;
    vid.currentTime = kept[0].start;
    setIsCutPreviewActive(true);
    vid
      .play()
      .then(() => setIsPreviewPlaying(true))
      .catch(() => {});
  };

  const handleUndoAutoCut = () => {
    if (!uploadedMedia) return;
    setIsCutPreviewActive(false);
    setIsPreviewPlaying(false);
    if (previewVideoRef.current) {
      previewVideoRef.current.pause();
      previewVideoRef.current.currentTime = 0;
    }
    setIsRestoredOriginal(true);
    setAutoCutPlan({
      level: cutLevel,
      originalDuration: uploadedMedia.durationSec,
      afterCutDuration: uploadedMedia.durationSec,
      cutCount: 0,
      keptCount: 1,
      segments: [
        {
          id: 'orig_full',
          start: 0,
          end: uploadedMedia.durationSec,
          kept: true,
          reason: 'Original Full Video (Restored)',
          category: 'movement',
        },
      ],
    });
  };

  const buildUploadedClip = (now: number, overrideDuration?: number): TimelineClip => {
    const media = uploadedMedia!;
    const clipDur = overrideDuration ?? Math.max(1, Math.min(MAX_DURATION_SEC, media.durationSec));
    return {
      id: `clip_${now}_upload`,
      title: media.name.replace(/\.[^.]+$/, '') || 'Uploaded Clip',
      kind: media.kind,
      src: media.url,
      duration: clipDur,
      sourceDuration: Math.max(clipDur, media.durationSec),
      trimStart: 0,
      trimEnd: clipDur,
      speed: 1,
      preserveAudio: media.kind === 'video',
      naturalWidth: media.width,
      naturalHeight: media.height,
      cameraMotion: media.kind === 'image' ? 'zoom-in' : 'static',
      accentHex: '#00E5B0',
      visualPrompt: prompt,
    };
  };

  const handleContinue = async () => {
    setError(null);
    setValidationNotice(null);

    if (!uploadedMedia) {
      setValidationNotice('First Upload Video');
      return;
    }

    setIsLoading(true);
    const now = Date.now();
    // Prevent cleanup from revoking blob handed to EditorWorkspace
    prevBlobRef.current = null;

    try {
      if (mode === 'marketing-ad') {
        const data = await apiPostJson<{ adHeadline?: string; scenes?: any[] }>(
          '/api/ai/marketing-ad',
          {
            productName: prompt,
            category,
            offer,
            language: targetLang,
          }
        );

        const scenes = Array.isArray(data.scenes) ? data.scenes : [];
        let cursor = 0;
        const primaryClip = buildUploadedClip(now, Math.min(8, uploadedMedia.durationSec));
        const extraClips: TimelineClip[] = scenes.slice(1).map((sc: any, i: number) => {
          const dur = Math.max(2.5, Math.min(8, Number(sc.duration) || 3.5));
          return {
            id: `mkt_${now}_${i + 1}`,
            title: sc.title || `Ad Scene ${i + 2}`,
            kind: uploadedMedia.kind,
            src: uploadedMedia.url,
            duration: dur,
            sourceDuration: Math.max(10, uploadedMedia.durationSec),
            trimStart: 0,
            trimEnd: dur,
            speed: 1,
            preserveAudio: uploadedMedia.kind === 'video',
            naturalWidth: uploadedMedia.width,
            naturalHeight: uploadedMedia.height,
            cameraMotion: (sc.cameraMotion as TimelineClip['cameraMotion']) || 'zoom-in',
            accentHex: i % 2 === 0 ? '#00E5B0' : '#0099FF',
            visualPrompt: sc.narration,
          };
        });

        const allClips = [primaryClip, ...extraClips];

        onCreateProject({
          id: `proj_${now}`,
          title: data.adHeadline || 'Viral Sales Ad',
          updatedAt: now,
          aspectRatio: effectiveRatio,
          scaleMode: 'fit',
          clips: allClips,
          audioClips: [],
          captions: [],
          effects: {
            ultraHd4K: true,
            ultraHdLevel: 75,
            retouchEnabled: true,
            retouchSmooth: 40,
            retouchGlow: 35,
            stabilizeEnabled: false,
            stabilizeStrength: 70,
            opticalFlowEnabled: false,
            aiRemoverEnabled: false,
          },
        });
        return;
      }

      if (mode === 'script-to-video') {
        const data = await apiPostJson<{ projectTitle?: string }>('/api/ai/script-to-video', {
          topic: prompt,
          language: targetLang,
          sceneCount: 3,
        });

        const primaryClip = buildUploadedClip(now);

        onCreateProject({
          id: `proj_${now}`,
          title: data.projectTitle || 'Script to Video',
          updatedAt: now,
          aspectRatio: effectiveRatio,
          scaleMode: 'fit',
          clips: [primaryClip],
          audioClips: [],
          captions: [],
          effects: createStarterProjectFromCard(undefined, effectiveRatio).effects,
        });
        return;
      }

      if (mode === 'text-to-speech' || mode === 'ai-voice-cloning') {
        const data = await apiPostJson<{ audioBase64?: string }>('/api/ai/tts', {
          text: prompt,
          voiceName,
          style:
            mode === 'ai-voice-cloning'
              ? 'Expressive studio creator voice clone, crisp vocal presence'
              : 'Clear engaging short-video narrator',
        });

        const base = createStarterProjectFromCard(undefined, effectiveRatio);
        const primaryClip = buildUploadedClip(now);
        const audioUrl = `data:audio/wav;base64,${data.audioBase64}`;
        const audioClip: AudioClip = {
          id: `aud_${now}`,
          title: `${mode === 'ai-voice-cloning' ? 'Voice Clone' : 'TTS'} · ${voiceName}`,
          kind: mode === 'ai-voice-cloning' ? 'voice-clone' : 'tts',
          audioUrl,
          startTime: 0,
          duration: Math.min(primaryClip.duration, 10),
          voiceName,
          volume: 1,
        };

        onCreateProject({
          ...base,
          id: `proj_${now}`,
          title: mode === 'ai-voice-cloning' ? 'AI Voice Clone Edit' : 'TTS Voiceover Edit',
          updatedAt: now,
          aspectRatio: effectiveRatio,
          clips: [primaryClip],
          audioClips: [audioClip],
          captions: [],
        });
        return;
      }

      if (mode === 'ai-captions') {
        const data = await apiPostJson<{ captions?: any[] }>('/api/ai/captions', {
          context: prompt || uploadedMedia.name,
          language: targetLang,
          totalDuration: Math.max(6, Math.min(60, uploadedMedia.durationSec)),
        });

        const base = createStarterProjectFromCard(undefined, effectiveRatio);
        const primaryClip = buildUploadedClip(now);
        onCreateProject({
          ...base,
          id: `proj_${now}`,
          title: `AI Captions (${targetLang.toUpperCase()})`,
          updatedAt: now,
          aspectRatio: effectiveRatio,
          captionStyle: 'bold',
          clips: [primaryClip],
          audioClips: [],
          captions: (data.captions || []).map((c: any, idx: number) => ({
            id: `cap_${now}_${idx}`,
            startTime: Number(c.startTime) || idx * 2.5,
            endTime: Number(c.endTime) || (idx + 1) * 2.5 - 0.2,
            text: c.text,
            language: targetLang,
          })),
        });
        return;
      }

      if (mode === 'image-to-video' || mode === 'text-to-video' || mode === 'video-gen') {
        const data = await apiPostJson<{ sequenceTitle?: string }>('/api/ai/video-gen', {
          prompt,
          mode,
          language: targetLang,
        });

        const primaryClip = buildUploadedClip(now);

        onCreateProject({
          id: `proj_${now}`,
          title:
            overrideRatio === '16:9'
              ? 'Long Video Edit'
              : overrideRatio === '9:16'
              ? 'Short Video Edit'
              : data.sequenceTitle || t.tools[mode],
          updatedAt: now,
          aspectRatio: effectiveRatio,
          scaleMode: 'fit',
          clips: [
            {
              ...primaryClip,
              cameraMotion: mode === 'image-to-video' ? 'zoom-in' : primaryClip.cameraMotion,
            },
          ],
          audioClips: [],
          captions: [],
          effects: createStarterProjectFromCard(undefined, effectiveRatio).effects,
        });
        return;
      }

      // Direct editing/enhancement tools (AI Auto Cut, AI Ultra HD, Retouch, AI Remover, Stabilize, Optical Flow)
      const starter = createStarterProjectFromCard(undefined, effectiveRatio);
      starter.id = `proj_${now}`;
      starter.updatedAt = now;
      starter.aspectRatio = effectiveRatio;
      starter.scaleMode = 'fit';
      starter.title = t.tools[mode];
      starter.audioClips = [];
      starter.captions = [];

      const baseClip = buildUploadedClip(now);

      if (mode === 'ai-auto-cut') {
        const plan = autoCutPlan || buildAutoCutPlan(baseClip.duration, cutLevel, frameSamples);
        const cutClips = isRestoredOriginal
          ? [baseClip]
          : buildClipsFromAutoCut(baseClip, plan);
        starter.clips = cutClips;
        starter.originalClipsBackup = [baseClip];
        starter.autoCutMeta = plan;
      } else {
        starter.clips = [baseClip];
        if (mode === 'ai-ultra-hd') {
          starter.effects.ultraHd4K = true;
        } else if (mode === 'retouch') {
          starter.effects.retouchEnabled = true;
        } else if (mode === 'ai-remover') {
          starter.effects.aiRemoverEnabled = true;
          starter.clips[0].removerBox = { x: 0.65, y: 0.12, w: 0.25, h: 0.12 };
        } else if (mode === 'stabilize') {
          starter.effects.stabilizeEnabled = true;
        } else if (mode === 'optical-flow') {
          starter.effects.opticalFlowEnabled = true;
          starter.clips[0].speed = 0.5;
        }
      }

      onCreateProject(starter);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setIsLoading(false);
    }
  };

  const modalTitle = mode === 'marketing-ad' ? t.marketingVideo : t.tools[mode];
  const toolDesc = TOOL_SUBTITLES[mode];

  const renderToolIcon = () => {
    switch (mode) {
      case 'text-to-speech':
        return <Volume2 className="w-5 h-5" />;
      case 'ai-voice-cloning':
        return <Mic className="w-5 h-5" />;
      case 'ai-captions':
        return <Captions className="w-5 h-5" />;
      case 'script-to-video':
        return <FileText className="w-5 h-5" />;
      case 'image-to-video':
        return <ImageIcon className="w-5 h-5" />;
      case 'retouch':
        return <Wand2 className="w-5 h-5" />;
      case 'ai-auto-cut':
        return <Scissors className="w-5 h-5" />;
      case 'ai-ultra-hd':
        return <Sparkles className="w-5 h-5" />;
      case 'ai-remover':
        return <Eraser className="w-5 h-5" />;
      case 'stabilize':
        return <Activity className="w-5 h-5" />;
      case 'optical-flow':
        return <Waves className="w-5 h-5" />;
      default:
        return <Video className="w-5 h-5" />;
    }
  };

  const needsPromptInput =
    mode === 'marketing-ad' ||
    mode === 'script-to-video' ||
    mode === 'text-to-speech' ||
    mode === 'ai-voice-cloning' ||
    mode === 'text-to-video' ||
    mode === 'video-gen' ||
    mode === 'image-to-video' ||
    mode === 'ai-captions';

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-y-auto">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-black/95 backdrop-blur-md border-b border-white/10 px-4 h-14 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              clearPreviousBlobIfUnused(prevBlobRef.current || undefined);
              onClose();
            }}
            aria-label="Back"
            className="w-10 h-10 rounded-xl bg-[#14161A] border border-white/10 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-display font-bold text-white truncate">{modalTitle}</h1>
            <p className="text-[11px] text-zinc-400 truncate">{toolDesc}</p>
          </div>
        </div>
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#00E5B0] to-[#0099FF] text-black flex items-center justify-center shrink-0">
          {renderToolIcon()}
        </div>
      </header>

      {/* Main Upload & Configuration Body */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-5 space-y-4">
        {/* Mobile Chrome India compatible file inputs (accept="video/*,image/*" on ALL tools) */}
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*,image/*"
          onChange={handleFileChange}
          className="sr-only"
        />
        <input
          ref={photoInputRef}
          type="file"
          accept="video/*,image/*"
          onChange={handleFileChange}
          className="sr-only"
        />

        {/* Upload Buttons Section */}
        <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-3">
          {/* Top Big Button: "📹 Upload Video from Gallery" */}
          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            className="w-full h-14 rounded-2xl bg-gradient-to-r from-[#00E5B0] via-[#00B8D9] to-[#0080FF] text-black font-display font-bold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-[#00E5B0]/15 active:scale-[0.98] transition-transform cursor-pointer px-4"
          >
            <span aria-hidden="true">📹</span>
            <span>Upload Video from Gallery</span>
          </button>

          {/* Second Button: "🖼️ Upload Photo" */}
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="w-full h-12 rounded-2xl bg-[#1A1D24] hover:bg-[#232730] border border-white/15 text-white font-display font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer px-4"
          >
            <span aria-hidden="true">🖼️</span>
            <span>Upload Photo</span>
          </button>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-zinc-400 pt-1">
            <span>MP4, MOV, MKV, 3GP, WebM</span>
            <span aria-hidden="true">·</span>
            <span>Max: 30 Min Video</span>
            <span aria-hidden="true">·</span>
            <span>500MB</span>
          </div>
        </section>

        {/* Validation Warning ("First Upload Video") or Upload Error */}
        {(validationNotice || uploadError) && (
          <div
            role="alert"
            className="rounded-2xl bg-red-500/15 border border-red-500/40 px-4 py-3 flex items-center gap-2.5 text-sm font-semibold text-red-200"
          >
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <span>{uploadError || validationNotice}</span>
          </div>
        )}

        {/* Uploaded Video / Photo Preview Card (Preserves Original Video Aspect Ratio — No 9:16 crop) */}
        {uploadedMedia && (
          <section className="rounded-2xl bg-[#111318] border border-[#00E5B0]/40 p-3.5 space-y-3">
            <div
              style={{
                aspectRatio: `${uploadedMedia.width} / ${uploadedMedia.height}`,
              }}
              className={`relative rounded-xl overflow-hidden bg-black flex items-center justify-center mx-auto ${
                uploadedMedia.width >= uploadedMedia.height ? 'w-full' : 'max-h-[320px] w-auto'
              }`}
            >
              {uploadedMedia.kind === 'video' ? (
                <>
                  <video
                    ref={previewVideoRef}
                    src={uploadedMedia.url}
                    playsInline
                    onEnded={() => {
                      setIsPreviewPlaying(false);
                      setIsCutPreviewActive(false);
                    }}
                    onClick={togglePreviewPlay}
                    className="w-full h-full object-contain cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={togglePreviewPlay}
                    aria-label={isPreviewPlaying ? 'Pause video' : 'Play video'}
                    className={`absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/60 backdrop-blur-md border border-white/30 flex items-center justify-center text-white transition-opacity cursor-pointer ${
                      isPreviewPlaying ? 'opacity-0 hover:opacity-100' : 'opacity-100'
                    }`}
                  >
                    {isPreviewPlaying ? (
                      <Pause className="w-6 h-6 fill-white" />
                    ) : (
                      <Play className="w-6 h-6 fill-white ml-0.5" />
                    )}
                  </button>
                  {isCutPreviewActive && (
                    <span className="absolute top-2 left-2 px-2 py-1 rounded-lg bg-[#00E5B0] text-black text-[10px] font-bold">
                      AI Auto Cut Preview
                    </span>
                  )}
                </>
              ) : (
                <img
                  src={uploadedMedia.url}
                  alt={uploadedMedia.name}
                  className="w-full h-full object-contain"
                />
              )}
            </div>

            {/* Video Name + Size + Duration + Original Resolution */}
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#00E5B0]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="truncate text-white">{uploadedMedia.name}</span>
                </div>
                <p className="text-xs text-zinc-400 font-mono-tabular mt-1">
                  {uploadedMedia.width}×{uploadedMedia.height} · Size: {formatFileSize(uploadedMedia.sizeBytes)} · Duration:{' '}
                  {formatMinutesSeconds(uploadedMedia.durationSec)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsPreviewPlaying(false);
                  setIsCutPreviewActive(false);
                  clearPreviousBlobIfUnused(prevBlobRef.current || undefined);
                  prevBlobRef.current = null;
                  setUploadedMedia(null);
                  setAutoCutPlan(null);
                }}
                aria-label="Remove uploaded media"
                className="w-10 h-10 rounded-xl bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* AI AUTO CUT SMART SETTINGS & BEFORE/AFTER PANEL */}
        {mode === 'ai-auto-cut' && uploadedMedia && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-display font-bold text-[#00E5B0]">
                {t.autoCut.cutLevel}
              </span>
              {analyzingCut && (
                <span className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00E5B0]" />
                  <span>Analyzing audio & frames...</span>
                </span>
              )}
            </div>

            {/* Cut Level: Light / Medium / Strong */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'light', label: t.autoCut.light, desc: t.autoCut.lightDesc },
                  { id: 'medium', label: t.autoCut.medium, desc: t.autoCut.mediumDesc },
                  { id: 'strong', label: t.autoCut.strong, desc: t.autoCut.strongDesc },
                ] as const
              ).map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => {
                    setIsRestoredOriginal(false);
                    setIsCutPreviewActive(false);
                    setCutLevel(lvl.id);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    !isRestoredOriginal && cutLevel === lvl.id
                      ? 'bg-[#00E5B0]/15 border-[#00E5B0] text-white'
                      : 'bg-black/60 border-white/10 text-zinc-300 hover:border-white/25'
                  }`}
                >
                  <p className="text-xs font-bold">{lvl.label}</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5 leading-tight">{lvl.desc}</p>
                </button>
              ))}
            </div>

            {/* Before / After Duration + Cut/Kept Summary */}
            {autoCutPlan && (
              <div className="space-y-3">
                <div className="rounded-xl bg-black/70 border border-white/10 p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-zinc-400">
                      {t.autoCut.original} {formatMinutesSeconds(autoCutPlan.originalDuration)} →{' '}
                      <span className="text-[#00E5B0] font-semibold">
                        {t.autoCut.afterCut} {formatMinutesSeconds(autoCutPlan.afterCutDuration)}
                      </span>
                    </p>
                    <p className="text-xs font-mono-tabular font-bold text-white mt-0.5">
                      {t.autoCut.cutLabel} {autoCutPlan.cutCount} {t.autoCut.parts},{' '}
                      {t.autoCut.keptLabel} {autoCutPlan.keptCount} {t.autoCut.parts}
                    </p>
                  </div>
                </div>

                {/* Preview & Undo Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  {uploadedMedia.kind === 'video' && (
                    <button
                      type="button"
                      onClick={handleToggleCutPreview}
                      className="h-10 rounded-xl bg-white text-black font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isCutPreviewActive ? (
                        <>
                          <Pause className="w-3.5 h-3.5 fill-black" />
                          <span>{t.autoCut.stopPreview}</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-black" />
                          <span>{t.autoCut.previewCut}</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleUndoAutoCut}
                    className={`h-10 rounded-xl bg-[#1A1D24] hover:bg-[#232730] border border-white/15 text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                      uploadedMedia.kind !== 'video' ? 'col-span-2' : ''
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t.autoCut.undoRestore}</span>
                  </button>
                </div>

                {/* Segment Breakdown List */}
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                  {autoCutPlan.segments.map((seg) => (
                    <div
                      key={seg.id}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between gap-2 border ${
                        seg.kept
                          ? 'bg-[#00E5B0]/5 border-[#00E5B0]/20 text-zinc-200'
                          : 'bg-red-500/5 border-red-500/20 text-zinc-400 line-through'
                      }`}
                    >
                      <span className="truncate">
                        {seg.kept ? '✓ Kept' : '✕ Cut'} · {seg.reason}
                      </span>
                      <span className="font-mono-tabular shrink-0">
                        {formatMinutesSeconds(seg.start)}–{formatMinutesSeconds(seg.end)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Tool Options (Prompt / Script / Voice / Language) */}
        {needsPromptInput && (
          <section className="rounded-2xl bg-[#111318] border border-white/10 p-4 space-y-3">
            <div>
              <label className="text-xs font-medium text-zinc-300 block mb-1.5">
                {mode === 'marketing-ad'
                  ? 'Product or Brand Name'
                  : mode === 'text-to-speech' || mode === 'ai-voice-cloning'
                  ? 'Voiceover Script (Odia / Hindi / English)'
                  : mode === 'ai-captions'
                  ? 'Subtitle Context / Topic'
                  : 'Prompt / Script'}
              </label>
              <textarea
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full rounded-xl bg-black/70 border border-white/15 p-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00E5B0]"
                placeholder="Describe what to add to your video..."
              />
            </div>

            {mode === 'marketing-ad' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-medium text-zinc-400 block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-10 rounded-xl bg-black/70 border border-white/15 px-3 text-xs text-white"
                  >
                    <option>Beauty & Skincare</option>
                    <option>Fashion & Apparel</option>
                    <option>Food & Beverage</option>
                    <option>Tech & Gadgets</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-400 block mb-1">Promo Offer</label>
                  <input
                    type="text"
                    value={offer}
                    onChange={(e) => setOffer(e.target.value)}
                    className="w-full h-10 rounded-xl bg-black/70 border border-white/15 px-3 text-xs text-white"
                  />
                </div>
              </div>
            )}

            {(mode === 'text-to-speech' || mode === 'ai-voice-cloning') && (
              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1.5">AI Voice Profile</label>
                <div className="flex flex-wrap gap-1.5">
                  {(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVoiceName(v)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        voiceName === v
                          ? 'bg-[#00E5B0] text-black'
                          : 'bg-black/60 text-zinc-300 border border-white/10'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">
                Language (Odia / Hindi / English)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { code: 'en', label: 'English' },
                    { code: 'hi', label: 'हिन्दी' },
                    { code: 'or', label: 'ଓଡ଼ିଆ' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setTargetLang(item.code)}
                    className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                      targetLang === item.code
                        ? 'bg-white text-black border-white'
                        : 'bg-black/60 text-zinc-300 border-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Continue Button to open Editor */}
        <button
          type="button"
          onClick={handleContinue}
          disabled={isLoading}
          className={`w-full h-14 rounded-2xl font-display font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 ${
            uploadedMedia
              ? 'bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black shadow-lg shadow-[#00E5B0]/20'
              : 'bg-[#1C1F26] text-zinc-300 border border-white/15 hover:border-white/30'
          }`}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Opening Editor...</span>
            </>
          ) : (
            <span>Continue</span>
          )}
        </button>
      </main>
    </div>
  );
};
