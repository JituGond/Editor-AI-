import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Play,
  Pause,
  SkipBack,
  Upload,
  Scissors,
  SlidersHorizontal,
  Merge,
  Sparkles,
  Wand2,
  Eraser,
  Captions,
  Activity,
  Volume2,
  VolumeX,
  Mic,
  Waves,
  FileText,
  Download,
  Trash2,
  Check,
  Loader2,
  Film,
  X,
  Plus,
  RotateCcw,
  Maximize2,
  Minimize2,
  ZoomIn,
  AlertTriangle,
  FolderDown,
  Image as ImageIcon,
  Crown,
  Share2,
  Undo2,
  Redo2,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  AppLanguage,
  AspectRatio,
  AudioClip,
  AutoCutLevel,
  CaptionBlock,
  ExportResolution,
  OverlayTrackClip,
  OverlayTrackType,
  PipConfig,
  ProjectDraft,
  SavedExport,
  ScaleMode,
  SelectedTimelineTarget,
  TimelineClip,
  VideoEffects,
} from '../types/editor';
import { TranslationBundle } from '../i18n/translations';
import { GENERATED_IMAGES } from '../data/filmoraCatalog';
import {
  buildAutoCutPlan,
  buildClipsFromAutoCut,
  formatMinutesSeconds,
  sampleVideoFrames,
} from '../utils/autoCutAnalyzer';
import {
  exportTimelineToMp4,
  verifyAndThumbnailExportedBlob,
  VerifiedExportResult,
} from '../utils/videoExporter';
import { SharePayload } from './ShareModal';
import { apiPostJson } from '../utils/apiClient';
import {
  CommonToolPanel,
  CommonToolType,
} from './CommonToolPanel';
import { createDefaultPipConfig, FilmoraPipOverlay } from './FilmoraPip';
import { FilmoraEffectsBrowser } from './FilmoraEffectsBrowser';
import { FilmoraEffectItem } from '../data/filmoraEffects';
import { FilmoraStickerBrowser } from './FilmoraStickerBrowser';
import { InteractiveStickerOverlay } from './InteractiveStickerOverlay';
import { FilmoraStickerItem } from '../data/filmoraStickers';
import { TrimToolsPanel } from './TrimToolsPanel';
import { FiltersAdjustPanel } from './FiltersAdjustPanel';
import { FormatBgWatermarkPanel } from './FormatBgWatermarkPanel';
import { AudioLibraryPanel } from './AudioLibraryPanel';
import { CapCutTimeline } from './CapCutTimeline';
import { VideoToScriptModal } from './VideoToScriptModal';
import {
  applyCanvasMaskClip,
  buildCanvasFilterString,
  computeClipAnimationTransform,
  getEffectiveClipSourceTime,
  renderClipBackdrop,
  renderCustomWatermark,
  renderPostMaskOverlays,
} from '../utils/canvasEffects';

interface EditorWorkspaceProps {
  project: ProjectDraft;
  initialLaunchAction?:
    | 'filters'
    | 'adjust'
    | 'format'
    | 'export'
    | 'trim'
    | 'background'
    | 'ultra-hd'
    | null;
  t: TranslationBundle;
  language: AppLanguage;
  defaultRes: ExportResolution;
  noWatermark: boolean;
  isPro: boolean;
  freeExportsRemaining: number;
  onOpenProModal: (reason?: string) => void;
  onShareVideo: (payload: SharePayload) => void;
  onUpdateProject: (updated: ProjectDraft) => void;
  onExit: () => void;
  onExportSaved: (exp: SavedExport) => void;
}

type ActivePanel =
  | 'none'
  | 'trim'
  | 'filters'
  | 'adjust'
  | 'format'
  | 'background'
  | 'watermark'
  | 'audio-library'
  | 'ai-autocut'
  | 'ultra-hd'
  | 'ai-remover'
  | 'stabilize'
  | 'tts'
  | 'optical-flow'
  | 'script-to-video'
  | 'ai-meme'
  | 'ai-hook'
  | 'ai-faceswap'
  | 'ai-clipper'
  | 'ai-broll'
  | 'ai-tracking'
  | 'ai-greenscreen'
  | 'volume';

const MAX_TIMELINE_SECONDS = 1800; // 30 minutes support

export const EditorWorkspace: React.FC<EditorWorkspaceProps> = ({
  project,
  initialLaunchAction = null,
  t,
  language,
  defaultRes,
  noWatermark,
  isPro,
  freeExportsRemaining,
  onOpenProModal,
  onShareVideo,
  onUpdateProject,
  onExit,
  onExportSaved,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedClipId, setSelectedClipId] = useState<string>(project.clips[0]?.id ?? '');
  const [activePanel, setActivePanel] = useState<ActivePanel>(() =>
    initialLaunchAction === 'filters' ||
    initialLaunchAction === 'adjust' ||
    initialLaunchAction === 'format' ||
    initialLaunchAction === 'trim' ||
    initialLaunchAction === 'background' ||
    initialLaunchAction === 'ultra-hd'
      ? initialLaunchAction
      : 'none'
  );
  const [showExportModal, setShowExportModal] = useState(
    () => initialLaunchAction === 'export'
  );

  // Export modal state (Default: 1080p, 30FPS, faststart MP4, Clean Video: No Watermark)
  const [exportRes, setExportRes] = useState<ExportResolution>(defaultRes || '1080p');
  const [exportFps, setExportFps] = useState<60 | 30>(30);
  const [exportNoWatermark, setExportNoWatermark] = useState<boolean>(true);
  const effectiveNoWatermark = true;
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportResult, setExportResult] = useState<VerifiedExportResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isVerifyingDownload, setIsVerifyingDownload] = useState(false);
  const [savedSummary, setSavedSummary] = useState<{
    savedLabel: string;
    cutKeptLabel: string;
  } | null>(null);

  // AI Auto Cut panel state
  const [autoCutLevel, setAutoCutLevel] = useState<AutoCutLevel>(
    project.autoCutMeta?.level || 'medium'
  );
  const [autoCutBusy, setAutoCutBusy] = useState(false);

  // AI tool panel states
  const [captionLang, setCaptionLang] = useState<AppLanguage>(language);
  const [captionContext, setCaptionContext] = useState('');
  const [ttsText, setTtsText] = useState('Discover effortless beauty and studio-grade clarity in every frame.');
  const [ttsVoice, setTtsVoice] = useState<'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr'>('Kore');
  const [scriptPrompt, setScriptPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Pinch-to-Zoom & reactive media dimension tracking
  const [pinchZoom, setPinchZoom] = useState(1);
  const [mediaMetaTick, setMediaMetaTick] = useState(0);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);

  // 6 Common Tools inside Editor (Audio, Text, AI Image, Sticker, PIP, Effect)
  const [activeCommonTool, setActiveCommonTool] = useState<CommonToolType | null>(null);
  const [editorFilter, setEditorFilter] = useState<string>('none');
  const [liveEffectFilter, setLiveEffectFilter] = useState<string | null>(null);
  const [draftEffectPreview, setDraftEffectPreview] = useState<{
    effectId: string;
    label: string;
    filter: string;
    rawFilter: string;
    intensity: number;
    overlayType: NonNullable<VideoEffects['customEffectOverlay']>;
    accentHex: string;
    cleared?: boolean;
  } | null>(null);
  const [editingEffectClipId, setEditingEffectClipId] = useState<string | null>(null);
  const activeEffectOverlayRef = useRef<{
    overlayType: NonNullable<VideoEffects['customEffectOverlay']>;
    accentHex: string;
  } | null>(null);
  const [editorSticker, setEditorSticker] = useState<string>('');
  const [lastPickedStickerId, setLastPickedStickerId] = useState<string>('');
  const [editorTextPreview, setEditorTextPreview] = useState<string>('');
  const [showPlaceholderPip, setShowPlaceholderPip] = useState<boolean>(false);
  const [pipState, setPipState] = useState<PipConfig>(
    () => project.pip ?? createDefaultPipConfig()
  );

  // "ONLY ADDED ITEMS SHOW BELOW" Timeline + Add Popup State
  type AddedItemType = OverlayTrackType | 'Music' | 'Audio';
  const [isMuted, setIsMuted] = useState(false);
  const [showRatioMenu, setShowRatioMenu] = useState(false);
  const [showResMenu, setShowResMenu] = useState(false);
  const [undoStack, setUndoStack] = useState<ProjectDraft[]>([]);
  const [redoStack, setRedoStack] = useState<ProjectDraft[]>([]);

  const [addedItems, setAddedItems] = useState<OverlayTrackClip[]>([]);
  const [selectedTarget, setSelectedTarget] = useState<SelectedTimelineTarget | null>(() =>
    project.clips[0] ? { kind: 'video', id: project.clips[0].id } : null
  );
  const [addPopupTarget, setAddPopupTarget] = useState<{ type: AddedItemType; icon: string } | null>(null);
  const [addInputValue, setAddInputValue] = useState<string>('');
  const [addPendingFile, setAddPendingFile] = useState<File | null>(null);

  // 8 New Editor AI Tools State
  const [showCommentaryModal, setShowCommentaryModal] = useState(false);
  const [memeTopText, setMemeTopText] = useState('WHEN THE BEAT DROPS 🔥');
  const [memeBottomText, setMemeBottomText] = useState('WAIT FOR THE END 😂');
  const [memeTopic, setMemeTopic] = useState('');
  const [hookLang, setHookLang] = useState<AppLanguage>(language);
  const [hookText, setHookText] = useState('WAIT! Don’t skip the next 3 seconds ⚡');
  const [hookSuggestions, setHookSuggestions] = useState<string[]>([]);
  const [faceSwapPhotoUrl, setFaceSwapPhotoUrl] = useState<string>(GENERATED_IMAGES.aiStory);
  const [faceSwapBlend, setFaceSwapBlend] = useState<number>(80);
  const [clipperLengthSec, setClipperLengthSec] = useState<15 | 30 | 60>(30);
  const [clipperVertical, setClipperVertical] = useState<boolean>(true);
  const [brollPrompt, setBrollPrompt] = useState('Cinematic sunset slow-motion B-Roll');
  const [trackingX, setTrackingX] = useState<number>(50);
  const [trackingY, setTrackingY] = useState<number>(45);
  const [hasTappedClip, setHasTappedClip] = useState<boolean>(false);
  const [selectedVolumeAudioId, setSelectedVolumeAudioId] = useState<string>('');

  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastValidFrameRef = useRef<HTMLCanvasElement | null>(null);
  const isExportingCanvasRef = useRef<boolean>(false);
  const mediaCacheRef = useRef<Map<string, HTMLImageElement | HTMLVideoElement>>(new Map());
  const audioElementsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const connectedMediaRef = useRef<WeakSet<HTMLMediaElement>>(new WeakSet());
  const mediaGainMapRef = useRef<WeakMap<HTMLMediaElement, GainNode>>(new WeakMap());
  const lastNonZeroClipVolRef = useRef<Map<string, number>>(new Map());
  const lastNonZeroAudioVolRef = useRef<Map<string, number>>(new Map());
  const volumeBtnRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const addFileInputRef = useRef<HTMLInputElement | null>(null);
  const faceSwapFileInputRef = useRef<HTMLInputElement | null>(null);
  const brollFileInputRef = useRef<HTMLInputElement | null>(null);

  const ADDED_ITEM_COLORS: Record<OverlayTrackType, string> = {
    Text: '#00aaff',
    Sticker: '#ff66aa',
    PIP: '#aa66ff',
    'AI Image': '#00ffcc',
    Effect: '#00e676',
  };

  const handleUpdatePip = (updater: (prev: PipConfig) => PipConfig) => {
    setPipState((prev) => {
      const next = updater(prev);
      if (next.url && next.visible) {
        setShowPlaceholderPip(false);
      }
      onUpdateProject({
        ...project,
        updatedAt: Date.now(),
        pip: next,
      });
      return next;
    });
  };

  const projectRef = useRef(project);
  projectRef.current = project;
  const onUpdateProjectRef = useRef(onUpdateProject);
  onUpdateProjectRef.current = onUpdateProject;

  const totalDurationRef = useRef(8);
  const currentTimeRef = useRef(0);
  currentTimeRef.current = currentTime;

  const handleOpenEffectsBrowser = useCallback(
    (selectedTargetOverlayId?: string) => {
      const targetClip = selectedTargetOverlayId
        ? addedItems.find((x) => x.id === selectedTargetOverlayId && x.type === 'Effect')
        : null;
      if (targetClip) {
        setEditingEffectClipId(targetClip.id);
        setDraftEffectPreview({
          effectId: targetClip.effectId || '',
          label: targetClip.label,
          filter: targetClip.effectFilter || 'none',
          rawFilter: targetClip.effectRawFilter || targetClip.effectFilter || 'none',
          intensity: targetClip.effectIntensity ?? 85,
          overlayType: targetClip.effectOverlay || 'none',
          accentHex: targetClip.effectAccent || '#00e676',
          cleared: false,
        });
      } else {
        setEditingEffectClipId(null);
        setDraftEffectPreview(null);
      }
      setActivePanel('none');
      setActiveCommonTool('effect');
    },
    [addedItems]
  );

  const handleCancelEffectsBrowser = useCallback(() => {
    setDraftEffectPreview(null);
    setEditingEffectClipId(null);
    setActiveCommonTool(null);
  }, []);

  const handlePreviewFilmoraEffect = useCallback(
    (filter: string, label: string, item?: FilmoraEffectItem, intensity = 85) => {
      setEditorFilter('none');
      const isClearing = filter === 'none' || !item;
      if (isClearing) {
        setDraftEffectPreview({
          effectId: '',
          label: 'Normal',
          filter: 'none',
          rawFilter: 'none',
          intensity,
          overlayType: 'none',
          accentHex: '#00e676',
          cleared: true,
        });
      } else {
        setDraftEffectPreview({
          effectId: item.id,
          label,
          filter,
          rawFilter: item.cssFilter,
          intensity,
          overlayType: item.overlayType,
          accentHex: item.accentHex,
          cleared: false,
        });
      }
    },
    []
  );

  const handleCommitFilmoraEffect = useCallback(() => {
    if (!draftEffectPreview) {
      setEditingEffectClipId(null);
      setActiveCommonTool(null);
      return;
    }

    const latestProj = projectRef.current;

    if (draftEffectPreview.cleared || !draftEffectPreview.effectId) {
      let nextEffectsList = addedItems;
      if (editingEffectClipId) {
        nextEffectsList = addedItems.filter((x) => x.id !== editingEffectClipId);
        setAddedItems(nextEffectsList);
      } else {
        nextEffectsList = addedItems.filter((x) => x.type !== 'Effect');
        setAddedItems(nextEffectsList);
      }
      const hasAnyRemaining = nextEffectsList.some((x) => x.type === 'Effect');
      if (!hasAnyRemaining) {
        setLiveEffectFilter('none');
        onUpdateProjectRef.current({
          ...latestProj,
          updatedAt: Date.now(),
          effects: {
            ...latestProj.effects,
            customEffectId: undefined,
            customEffectFilter: undefined,
            customEffectIntensity: undefined,
            customEffectOverlay: 'none',
            customEffectAccent: undefined,
          },
        });
      }
      setDraftEffectPreview(null);
      setEditingEffectClipId(null);
      setActiveCommonTool(null);
      return;
    }

    setLiveEffectFilter(draftEffectPreview.filter);
    onUpdateProjectRef.current({
      ...latestProj,
      updatedAt: Date.now(),
      effects: {
        ...latestProj.effects,
        customEffectId: draftEffectPreview.effectId,
        customEffectFilter: draftEffectPreview.filter,
        customEffectIntensity: draftEffectPreview.intensity,
        customEffectOverlay: draftEffectPreview.overlayType,
        customEffectAccent: draftEffectPreview.accentHex,
      },
    });

    if (editingEffectClipId) {
      setAddedItems((prev) =>
        prev.map((x) =>
          x.id === editingEffectClipId
            ? {
                ...x,
                label: draftEffectPreview.label,
                color: '#00e676',
                effectId: draftEffectPreview.effectId,
                effectFilter: draftEffectPreview.filter,
                effectRawFilter: draftEffectPreview.rawFilter,
                effectIntensity: draftEffectPreview.intensity,
                effectOverlay: draftEffectPreview.overlayType,
                effectAccent: draftEffectPreview.accentHex,
              }
            : x
        )
      );
      setSelectedTarget({ kind: 'overlay', id: editingEffectClipId });
    } else {
      const totalDur = Math.max(1, totalDurationRef.current);
      const rawStart = currentTimeRef.current < 0.15 ? 0 : Number(currentTimeRef.current.toFixed(2));
      const startT = rawStart >= totalDur - 0.5 ? Math.max(0, Number((totalDur - 1).toFixed(2))) : rawStart;
      const dur = Math.min(3, Math.max(1, Number((totalDur - startT).toFixed(2))));
      const fxId = `added_fx_${Date.now()}`;
      setAddedItems((prev) => [
        ...prev,
        {
          id: fxId,
          type: 'Effect',
          icon: '✨',
          label: draftEffectPreview.label,
          color: '#00e676',
          startTime: startT,
          duration: dur,
          effectId: draftEffectPreview.effectId,
          effectFilter: draftEffectPreview.filter,
          effectRawFilter: draftEffectPreview.rawFilter,
          effectIntensity: draftEffectPreview.intensity,
          effectOverlay: draftEffectPreview.overlayType,
          effectAccent: draftEffectPreview.accentHex,
        },
      ]);
      setSelectedTarget({ kind: 'overlay', id: fxId });
    }

    setDraftEffectPreview(null);
    setEditingEffectClipId(null);
    setActiveCommonTool(null);
  }, [addedItems, draftEffectPreview, editingEffectClipId]);

  const pushAddedOverlayItem = (
    type: OverlayTrackType,
    icon: string,
    label: string,
    extras?: Partial<OverlayTrackClip>
  ) => {
    const id = `added_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const startT = currentTime < 0.15 ? 0 : Number(currentTime.toFixed(2));
    const defaultDur = Math.max(2, Number((totalDuration - startT).toFixed(2)));
    const newClip: OverlayTrackClip = {
      id,
      type,
      icon,
      label,
      color: ADDED_ITEM_COLORS[type] || '#00E5B0',
      startTime: startT,
      duration: extras?.duration ?? defaultDur,
      ...extras,
    };
    setAddedItems((prev) => [...prev, newClip]);
    setSelectedTarget({ kind: 'overlay', id });
    return id;
  };

  const handleAddFilmoraSticker = useCallback(
    (sticker: FilmoraStickerItem) => {
      const id = `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const startT = currentTime < 0.15 ? 0 : Number(currentTime.toFixed(2));
      const remaining = Math.max(1.0, Number((totalDurationRef.current - startT).toFixed(2)));
      const dur = Math.min(2.0, remaining);
      setLastPickedStickerId(sticker.id);
      setEditorSticker(sticker.symbol);
      const newClip: OverlayTrackClip = {
        id,
        type: 'Sticker',
        icon: sticker.symbol,
        label: sticker.name,
        color: '#ff66aa',
        startTime: startT,
        duration: dur,
        stickerEmoji: sticker.symbol,
        stickerImageUrl: sticker.imageUrl,
        stickerX: 50,
        stickerY: 45,
        stickerScale: 1,
        stickerRotation: 0,
      };
      setAddedItems((prev) => [...prev, newClip]);
      setSelectedTarget({ kind: 'overlay', id });
      showToast(`Sticker Added: ${sticker.name}`);
    },
    [currentTime]
  );

  const handleUpdateStickerTransform = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<OverlayTrackClip, 'stickerX' | 'stickerY' | 'stickerScale' | 'stickerRotation'>
      >
    ) => {
      setAddedItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    []
  );

  const handleDuplicateStickerClip = useCallback((item: OverlayTrackClip) => {
    const dupId = `stk_dup_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const dupClip: OverlayTrackClip = {
      ...item,
      id: dupId,
      stickerX: Math.min(90, (item.stickerX ?? 50) + 6),
      stickerY: Math.min(90, (item.stickerY ?? 45) + 6),
    };
    setAddedItems((prev) => [...prev, dupClip]);
    setSelectedTarget({ kind: 'overlay', id: dupId });
    showToast(`Duplicated Sticker: ${item.label}`);
  }, []);

  const handleOpenAddPopup = (type: AddedItemType, icon: string) => {
    setAddPopupTarget({ type, icon });
    setAddInputValue('');
    setAddPendingFile(null);
  };

  const handleUndo = () => {
    if (undoStack.length > 0) {
      const prev = undoStack[undoStack.length - 1];
      setUndoStack((s) => s.slice(0, -1));
      setRedoStack((r) => [...r, project]);
      onUpdateProject(prev);
      showToast('Undid last change');
    } else if (project.originalClipsBackup && project.originalClipsBackup.length > 0) {
      handleRestoreOriginalClips();
    } else {
      showToast('Nothing to undo');
    }
  };

  const handleRedo = () => {
    if (redoStack.length === 0) {
      showToast('Nothing to redo');
      return;
    }
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, project]);
    onUpdateProject(next);
    showToast('Redid change');
  };

  const handleTakeSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `Editor_AI_Frame_${Math.floor(currentTime)}s.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('Frame Snapshot Saved!');
    } catch {
      showToast('Snapshot Captured');
    }
  };

  const handleConfirmDoAdd = () => {
    if (!addPopupTarget) return;
    const { type, icon } = addPopupTarget;
    const val = addInputValue.trim() || type;
    const now = Date.now();
    const startT = currentTime < 0.15 ? 0 : Number(currentTime.toFixed(2));
    const remDur = Math.max(2, Number((totalDuration - startT).toFixed(2)));
    setUndoStack((s) => [...s.slice(-9), project]);

    if (type === 'Music' || type === 'Audio') {
      const url = addPendingFile ? URL.createObjectURL(addPendingFile) : '';
      const audioId = `aud_add_${now}`;
      const newAudio: AudioClip = {
        id: audioId,
        title: val,
        kind: type === 'Music' ? 'bgm' : 'imported',
        audioUrl: url,
        startTime: startT,
        duration: remDur,
        trimStart: 0,
        volume: type === 'Music' ? 0.35 : 1,
      };
      onUpdateProject({
        ...project,
        updatedAt: now,
        audioClips: [...project.audioClips, newAudio],
      });
      setSelectedTarget({ kind: 'audio', id: audioId });
    } else if (type === 'Text') {
      setEditorTextPreview(val);
      pushAddedOverlayItem('Text', 'T', val, { textValue: val });
    } else if (type === 'PIP') {
      if (addPendingFile) {
        const url = URL.createObjectURL(addPendingFile);
        const isImg =
          addPendingFile.type.startsWith('image/') ||
          /\.(png|jpe?g|webp|gif|heic)$/i.test(addPendingFile.name);
        handleUpdatePip((prev) => ({
          ...prev,
          url,
          name: val,
          kind: isImg ? 'image' : 'video',
          visible: true,
        }));
      } else {
        setShowPlaceholderPip(true);
      }
      pushAddedOverlayItem('PIP', '📺', val, { linkedPip: true });
    } else if (type === 'Sticker') {
      const emojiMatch = val.match(/\p{Extended_Pictographic}/u);
      const emoji = emojiMatch ? emojiMatch[0] : '😀';
      setEditorSticker(emoji);
      pushAddedOverlayItem('Sticker', '😀', emoji, { stickerEmoji: emoji });
    } else if (type === 'Effect') {
      const lower = val.toLowerCase();
      const fxFilter =
        lower.includes('black') || lower.includes('bw') || lower.includes('gray')
          ? 'grayscale(1)'
          : lower.includes('vintage') || lower.includes('sepia')
          ? 'sepia(0.8)'
          : 'contrast(1.35) saturate(1.4)';
      setEditorFilter('none');
      onUpdateProject({
        ...project,
        updatedAt: now,
        effects: {
          ...project.effects,
          customEffectFilter: fxFilter,
          customEffectOverlay: 'none',
        },
      });
      pushAddedOverlayItem('Effect', '✨', val, {
        effectFilter: fxFilter,
        effectOverlay: 'none',
      });
    } else {
      pushAddedOverlayItem(type, icon, val, { aiImagePrompt: val });
    }

    setAddPopupTarget(null);
    setAddInputValue('');
    setAddPendingFile(null);
    showToast(`Added ${type}: ${val}`);
  };

  const handleRemoveOverlayItem = (item: OverlayTrackClip) => {
    const remaining = addedItems.filter((x) => x.id !== item.id);
    setAddedItems(remaining);
    if (item.type === 'Text' && !remaining.some((x) => x.type === 'Text')) {
      setEditorTextPreview('');
    }
    if (item.type === 'Sticker' && !remaining.some((x) => x.type === 'Sticker')) {
      setEditorSticker('');
    }
    if (item.type === 'Effect' && !remaining.some((x) => x.type === 'Effect')) {
      setEditorFilter('none');
      setLiveEffectFilter('none');
      onUpdateProject({
        ...project,
        updatedAt: Date.now(),
        effects: {
          ...project.effects,
          customEffectId: undefined,
          customEffectFilter: undefined,
          customEffectOverlay: 'none',
          customEffectAccent: undefined,
        },
      });
    }
    if (item.type === 'PIP' && !remaining.some((x) => x.type === 'PIP')) {
      setShowPlaceholderPip(false);
      if (pipState.url) {
        handleUpdatePip((prev) => ({ ...prev, visible: false, url: '' }));
      }
    }
    if (selectedTarget?.kind === 'overlay' && selectedTarget.id === item.id) {
      setSelectedTarget(project.clips[0] ? { kind: 'video', id: project.clips[0].id } : null);
    }
  };

  // Compute clip start/end offsets
  const clipRanges = useMemo(() => {
    let cursor = 0;
    return project.clips.map((clip) => {
      const effectiveDur = Math.max(0.3, clip.duration / (clip.speed || 1));
      const start = cursor;
      const end = cursor + effectiveDur;
      cursor = end;
      return { clip, start, end, effectiveDur };
    });
  }, [project.clips]);

  const totalDuration = useMemo(() => {
    const videoDur = clipRanges.length ? clipRanges[clipRanges.length - 1].end : 0;
    const audioDur = project.audioClips.reduce(
      (max, a) => Math.max(max, a.startTime + a.duration),
      0
    );
    const overlayDur = addedItems.reduce(
      (max, o) => Math.max(max, o.startTime + o.duration),
      0
    );
    return Math.min(MAX_TIMELINE_SECONDS, Math.max(0.3, videoDur, audioDur, overlayDur));
  }, [clipRanges, project.audioClips, addedItems]);
  totalDurationRef.current = totalDuration;

  const selectedClip = useMemo(
    () => project.clips.find((c) => c.id === selectedClipId) || project.clips[0] || null,
    [project.clips, selectedClipId]
  );

  const ensureAudioGraph = () => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const dest = ctx.createMediaStreamDestination();
      // Keep an ultra-quiet audio stream alive so MP4 muxer always has a valid audio track
      const osc = ctx.createOscillator();
      const silentGain = ctx.createGain();
      silentGain.gain.value = 0.00001;
      osc.connect(silentGain);
      silentGain.connect(dest);
      osc.start();
      audioCtxRef.current = ctx;
      audioDestRef.current = dest;
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return { ctx: audioCtxRef.current, dest: audioDestRef.current! };
  };

  const attachMediaToAudioGraph = (el: HTMLMediaElement) => {
    if (connectedMediaRef.current.has(el)) return;
    const graph = ensureAudioGraph();
    if (!graph) return;
    try {
      const srcNode = graph.ctx.createMediaElementSource(el);
      const gainNode = graph.ctx.createGain();
      gainNode.gain.value = 1;
      srcNode.connect(gainNode);
      gainNode.connect(graph.ctx.destination);
      gainNode.connect(graph.dest);
      mediaGainMapRef.current.set(el, gainNode);
      connectedMediaRef.current.add(el);
    } catch {
      // Ignore if already attached or cross-origin restricted
    }
  };

  // Preload media assets for canvas drawing (preserving original video audio & capturing natural dimensions!)
  useEffect(() => {
    project.clips.forEach((clip) => {
      if (!clip.src || mediaCacheRef.current.has(clip.src)) return;
      if (clip.kind === 'video') {
        const video = document.createElement('video');
        video.src = clip.src;
        video.muted = false;
        video.volume = 1;
        video.playsInline = true;
        video.preload = 'auto';
        video.onloadedmetadata = () => {
          setMediaMetaTick((n) => n + 1);
          if (video.readyState < 2 && video.currentTime === 0) {
            try {
              video.currentTime = 0.01;
            } catch {
              // ignore
            }
          }
        };
        video.onloadeddata = () => setMediaMetaTick((n) => n + 1);
        video.oncanplay = () => setMediaMetaTick((n) => n + 1);
        video.onseeked = () => setMediaMetaTick((n) => n + 1);
        video.load();
        mediaCacheRef.current.set(clip.src, video);
      } else {
        const img = new Image();
        if (/^https?:\/\//i.test(clip.src) && !clip.src.startsWith(window.location.origin)) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = () => setMediaMetaTick((n) => n + 1);
        img.src = clip.src;
        if (img.complete && img.naturalWidth > 0) {
          setMediaMetaTick((n) => n + 1);
        }
        mediaCacheRef.current.set(clip.src, img);
      }
    });

    [project.effects.bgImageUrl, project.effects.customWatermarkLogoUrl]
      .filter((u): u is string => Boolean(u))
      .forEach((url) => {
        if (mediaCacheRef.current.has(url)) return;
        const img = new Image();
        if (/^https?:\/\//i.test(url) && !url.startsWith(window.location.origin)) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = () => setMediaMetaTick((n) => n + 1);
        img.src = url;
        if (img.complete && img.naturalWidth > 0) {
          setMediaMetaTick((n) => n + 1);
        }
        mediaCacheRef.current.set(url, img);
      });
  }, [project.clips, project.effects.bgImageUrl, project.effects.customWatermarkLogoUrl]);

  // Sync video & audio elements cleanly during Play / Pause
  useEffect(() => {
    const activeRange =
      clipRanges.find((r) => currentTime >= r.start && currentTime < r.end) || clipRanges[0];

    // Pause non-active videos & play active video so original audio + 0..200% volume/reverse stay synced
    mediaCacheRef.current.forEach((media, src) => {
      if (!(media instanceof HTMLVideoElement)) return;
      const clipVolPct =
        activeRange && activeRange.clip.src === src
          ? activeRange.clip.preserveAudio === false
            ? 0
            : (activeRange.clip.volume ?? 100)
          : 100;
      const clipGainVal = Math.max(
        0,
        Math.min(2, (clipVolPct / 100) * (project.effects.noiseReductionEnabled ? 0.92 : 1))
      );
      const isClipMuted = isMuted || Boolean(activeRange?.clip.reversed) || clipGainVal <= 0.001;
      media.muted = isClipMuted;
      const webGainNode = mediaGainMapRef.current.get(media);
      if (webGainNode) {
        webGainNode.gain.value = isClipMuted ? 0 : clipGainVal;
        media.volume = 1;
      } else {
        media.volume = Math.max(0, Math.min(1, clipGainVal));
      }
      const isActiveSrc = activeRange && activeRange.clip.kind === 'video' && activeRange.clip.src === src;
      if (isPlaying && isActiveSrc && activeRange) {
        attachMediaToAudioGraph(media);
        const attachedGain = mediaGainMapRef.current.get(media);
        if (attachedGain) {
          attachedGain.gain.value = isClipMuted ? 0 : clipGainVal;
          media.volume = 1;
        }
        media.playbackRate = activeRange.clip.speed || 1;
        const targetVideoTime = getEffectiveClipSourceTime(
          activeRange.clip,
          Math.max(0, currentTime - activeRange.start)
        );
        if (activeRange.clip.reversed || Math.abs(media.currentTime - targetVideoTime) > 0.45) {
          media.currentTime = Math.min(media.duration || targetVideoTime, Math.max(0, targetVideoTime));
        }
        if (activeRange.clip.reversed) {
          if (!media.paused) media.pause();
        } else if (media.paused) {
          media.play().catch(() => {});
        }
      } else if (!media.paused) {
        media.pause();
      }
    });

    project.audioClips.forEach((aud) => {
      if (!aud.audioUrl) return;
      let el = audioElementsRef.current.get(aud.id);
      if (!el) {
        el = new Audio(aud.audioUrl);
        audioElementsRef.current.set(aud.id, el);
      }
      const audGainVal = Math.max(0, Math.min(2, aud.volume ?? 1));
      const isAudMuted = isMuted || audGainVal <= 0.001;
      el.loop = aud.kind === 'bgm';
      el.muted = isAudMuted;
      const webAudioGain = mediaGainMapRef.current.get(el);
      if (webAudioGain) {
        webAudioGain.gain.value = isAudMuted ? 0 : audGainVal;
        el.volume = 1;
      } else {
        el.volume = Math.max(0, Math.min(1, audGainVal));
      }
      if (isPlaying) {
        attachMediaToAudioGraph(el);
        const attachedGain = mediaGainMapRef.current.get(el);
        if (attachedGain) {
          attachedGain.gain.value = isAudMuted ? 0 : audGainVal;
          el.volume = 1;
        }
        const offset = currentTime - aud.startTime;
        if (offset >= 0 && offset < aud.duration) {
          const audTrim = aud.trimStart || 0;
          const targetOffset =
            aud.kind === 'bgm' && el.duration > 0
              ? (audTrim + offset) % el.duration
              : audTrim + offset;
          if (Math.abs(el.currentTime - targetOffset) > 0.45) {
            el.currentTime = targetOffset;
          }
          if (el.paused) {
            el.play().catch(() => {});
          }
        } else if (!el.paused) {
          el.pause();
        }
      } else if (!el.paused) {
        el.pause();
      }
    });
  }, [isPlaying, isMuted, currentTime, clipRanges, project.audioClips, project.effects.noiseReductionEnabled]);

  useEffect(() => {
    return () => {
      audioElementsRef.current.forEach((el) => el.pause());
      mediaCacheRef.current.forEach((m) => {
        if (m instanceof HTMLVideoElement) m.pause();
      });
    };
  }, []);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration]);

  const currentScaleMode: ScaleMode = project.scaleMode || 'fit';
  const currentAspectRatio: AspectRatio = project.aspectRatio || 'original';

  const getClipNaturalSize = (clip?: TimelineClip | null): { sw: number; sh: number } => {
    const cached = clip?.src ? mediaCacheRef.current.get(clip.src) : undefined;
    if (cached instanceof HTMLVideoElement && cached.videoWidth > 0 && cached.videoHeight > 0) {
      return { sw: cached.videoWidth, sh: cached.videoHeight };
    }
    if (cached instanceof HTMLImageElement && cached.naturalWidth > 0 && cached.naturalHeight > 0) {
      return { sw: cached.naturalWidth, sh: cached.naturalHeight };
    }
    if (clip?.naturalWidth && clip?.naturalHeight) {
      return { sw: clip.naturalWidth, sh: clip.naturalHeight };
    }
    // Check first clip with valid dimensions before falling back to 16:9 landscape
    for (const c of project.clips) {
      const m = c.src ? mediaCacheRef.current.get(c.src) : undefined;
      if (m instanceof HTMLVideoElement && m.videoWidth > 0 && m.videoHeight > 0) {
        return { sw: m.videoWidth, sh: m.videoHeight };
      }
      if (m instanceof HTMLImageElement && m.naturalWidth > 0 && m.naturalHeight > 0) {
        return { sw: m.naturalWidth, sh: m.naturalHeight };
      }
      if (c.naturalWidth && c.naturalHeight) {
        return { sw: c.naturalWidth, sh: c.naturalHeight };
      }
    }
    return { sw: 1920, sh: 1080 };
  };

  const makeEven = (n: number) => Math.max(2, Math.round(n / 2) * 2);

  const computeCanvasDimensions = (
    ratio: AspectRatio,
    baseShort: number,
    clip?: TimelineClip | null,
    preserveNativeOriginal = false
  ): { w: number; h: number } => {
    if (ratio === 'original') {
      const { sw, sh } = getClipNaturalSize(clip);
      if (preserveNativeOriginal) {
        // Export Original with exact uploaded video width & height (capped safely at 3840)
        const maxSide = Math.max(sw, sh);
        if (maxSide > 3840) {
          const factor = 3840 / maxSide;
          return { w: makeEven(sw * factor), h: makeEven(sh * factor) };
        }
        return { w: makeEven(sw), h: makeEven(sh) };
      }
      if (sw >= sh) {
        const w = Math.min(1280, makeEven((baseShort * sw) / Math.max(1, sh)));
        const h = makeEven((w * sh) / Math.max(1, sw));
        return { w, h };
      } else {
        const h = Math.min(1280, makeEven((baseShort * sh) / Math.max(1, sw)));
        const w = makeEven((h * sw) / Math.max(1, sh));
        return { w, h };
      }
    }
    if (ratio === '16:9') {
      return { w: makeEven((baseShort * 16) / 9), h: makeEven(baseShort) };
    }
    if (ratio === '9:16') {
      return { w: makeEven(baseShort), h: makeEven((baseShort * 16) / 9) };
    }
    if (ratio === '4:3') {
      return { w: makeEven((baseShort * 4) / 3), h: makeEven(baseShort) };
    }
    if (ratio === '3:4') {
      return { w: makeEven(baseShort), h: makeEven((baseShort * 4) / 3) };
    }
    if (ratio === '4:5') {
      return { w: makeEven(baseShort), h: makeEven((baseShort * 5) / 4) };
    }
    return { w: makeEven(baseShort), h: makeEven(baseShort) };
  };

  const activeRangeForAspect = useMemo(
    () => clipRanges.find((r) => currentTime >= r.start && currentTime < r.end) || clipRanges[0],
    [clipRanges, currentTime]
  );

  const activePreviewDims = useMemo(
    () => computeCanvasDimensions(currentAspectRatio, 540, activeRangeForAspect?.clip, false),
    [currentAspectRatio, activeRangeForAspect, mediaMetaTick, project.clips]
  );

  const exportPreviewDims = useMemo(() => {
    const scaleBase = exportRes === '4k' ? 2160 : exportRes === '720p' ? 720 : 1080;
    return computeCanvasDimensions(currentAspectRatio, scaleBase, clipRanges[0]?.clip, true);
  }, [currentAspectRatio, exportRes, clipRanges, mediaMetaTick]);

  // Render current frame onto Canvas (with lastValidFrame buffer so cuts NEVER flash black!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const activeRange =
      clipRanges.find((r) => currentTime >= r.start && currentTime < r.end) || clipRanges[0];

    const scaleBase = isExportingCanvasRef.current
      ? exportRes === '4k'
        ? 2160
        : exportRes === '720p'
        ? 720
        : 1080
      : 540;

    const dims = computeCanvasDimensions(
      currentAspectRatio,
      scaleBase,
      activeRange?.clip,
      isExportingCanvasRef.current
    );

    if (canvas.width !== dims.w || canvas.height !== dims.h) {
      canvas.width = dims.w;
      canvas.height = dims.h;
    }

    if (!activeRange) {
      ctx.fillStyle = '#050608';
      ctx.fillRect(0, 0, dims.w, dims.h);
    } else {
      const { clip, start, effectiveDur } = activeRange;
      const elapsedInClip = Math.max(0, currentTime - start);
      const localProgress = Math.min(1, Math.max(0, elapsedInClip / Math.max(0.1, effectiveDur)));
      const media = clip.src ? mediaCacheRef.current.get(clip.src) : undefined;

      const visualSource =
        media instanceof HTMLVideoElement && media.readyState >= 2 && media.videoWidth > 0
          ? media
          : media instanceof HTMLImageElement && media.complete && media.naturalWidth > 0
          ? media
          : undefined;

      const customBgMedia =
        project.effects.bgMode === 'image' && project.effects.bgImageUrl
          ? mediaCacheRef.current.get(project.effects.bgImageUrl)
          : undefined;
      const validBgImg =
        customBgMedia instanceof HTMLImageElement &&
        customBgMedia.complete &&
        customBgMedia.naturalWidth > 0
          ? customBgMedia
          : null;

      // Render stylized Background / AI Background / Cutout backdrop before foreground clip
      renderClipBackdrop(ctx, dims, project.effects, visualSource, validBgImg);

      // Apply canvas visual filters (custom Filmora CSS filter runs live via canvas CSS style so every browser previews instantly)
      ctx.filter = buildCanvasFilterString(project.effects, {
        includeCustomEffect: false,
        clip,
      });

      // Motion math (Ken Burns + Stabilize crop + AI Camera Zoom + Clip Animation)
      const animTx = computeClipAnimationTransform(clip, elapsedInClip, dims);
      let scale =
        (project.effects.stabilizeEnabled ? 1.06 : 1.0) *
        (project.effects.aiCameraZoom ?? 1) *
        animTx.scale;
      let tx = animTx.tx;
      let ty = animTx.ty;
      if (clip.cameraMotion === 'zoom-in') {
        scale += localProgress * 0.12;
      } else if (clip.cameraMotion === 'zoom-out') {
        scale += (1 - localProgress) * 0.12;
      } else if (clip.cameraMotion === 'pan-left') {
        scale += 0.08;
        tx += (0.5 - localProgress) * dims.w * 0.06;
      } else if (clip.cameraMotion === 'pan-right') {
        scale += 0.08;
        tx += (localProgress - 0.5) * dims.w * 0.06;
      } else if (clip.cameraMotion === 'pulse') {
        scale += Math.sin(localProgress * Math.PI * 2) * 0.03 + 0.03;
      }

      const clipOpacity = Math.max(0.05, Math.min(1, ((clip.opacity ?? 100) / 100) * animTx.alpha));
      const clipRotateRad = ((clip.rotate || 0) * Math.PI) / 180;
      const flipSign = clip.flipX ? -1 : 1;

      const drawVisual = (source: CanvasImageSource, sw: number, sh: number) => {
        if (!sw || !sh) return;
        const fitOrFill =
          currentScaleMode === 'fill'
            ? Math.max(dims.w / sw, dims.h / sh)
            : Math.min(dims.w / sw, dims.h / sh);
        const zoomFactor = isExportingCanvasRef.current ? 1 : pinchZoom;
        const finalScale = fitOrFill * scale * zoomFactor;
        const dw = sw * finalScale;
        const dh = sh * finalScale;

        ctx.save();
        ctx.globalAlpha = clipOpacity;
        applyCanvasMaskClip(ctx, dims, project.effects);
        ctx.translate(dims.w / 2 + tx, dims.h / 2 + ty);
        if (clipRotateRad !== 0) ctx.rotate(clipRotateRad);
        if (flipSign !== 1) ctx.scale(flipSign, 1);
        ctx.drawImage(source, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();

        // Save valid non-black frame into buffer
        if (!lastValidFrameRef.current) {
          lastValidFrameRef.current = document.createElement('canvas');
        }
        lastValidFrameRef.current.width = dims.w;
        lastValidFrameRef.current.height = dims.h;
        lastValidFrameRef.current.getContext('2d')?.drawImage(canvas, 0, 0);
      };

      if (media instanceof HTMLVideoElement) {
        const targetVideoTime = getEffectiveClipSourceTime(clip, elapsedInClip);
        if (!isPlaying && Math.abs(media.currentTime - targetVideoTime) > 0.12) {
          media.currentTime = Math.min(media.duration || targetVideoTime, Math.max(0, targetVideoTime));
        }
        if (media.readyState >= 2 && media.videoWidth > 0) {
          drawVisual(media, media.videoWidth, media.videoHeight);
        } else if (lastValidFrameRef.current) {
          ctx.drawImage(lastValidFrameRef.current, 0, 0, dims.w, dims.h);
        } else {
          const grad = ctx.createLinearGradient(0, 0, dims.w, dims.h);
          grad.addColorStop(0, '#182230');
          grad.addColorStop(1, '#090D16');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, dims.w, dims.h);
        }
      } else if (media instanceof HTMLImageElement && media.complete && media.naturalWidth > 0) {
        drawVisual(media, media.naturalWidth, media.naturalHeight);
      } else if (lastValidFrameRef.current) {
        ctx.drawImage(lastValidFrameRef.current, 0, 0, dims.w, dims.h);
      } else {
        const grad = ctx.createLinearGradient(0, 0, dims.w, dims.h);
        grad.addColorStop(0, clip.accentHex || '#00E5B0');
        grad.addColorStop(1, '#090D16');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, dims.w, dims.h);
      }

      ctx.filter = 'none';

      // Smart Mask vignette / spotlight & time-scoped Filmora Effect overlay
      const scopedFx = activeEffectOverlayRef.current;
      renderPostMaskOverlays(
        ctx,
        dims,
        scopedFx
          ? {
              ...project.effects,
              customEffectOverlay: scopedFx.overlayType,
              customEffectAccent: scopedFx.accentHex,
            }
          : {
              ...project.effects,
              customEffectOverlay: 'none',
            }
      );

      // Retouch soft glow pass
      if (project.effects.retouchEnabled && project.effects.retouchSmooth > 0) {
        ctx.save();
        ctx.globalAlpha = (project.effects.retouchSmooth / 100) * 0.14;
        ctx.fillStyle = '#FFE8D6';
        ctx.fillRect(0, 0, dims.w, dims.h);
        ctx.restore();
      }

      // AI Remover region inpaint simulation
      if (project.effects.aiRemoverEnabled && clip.removerBox) {
        const rx = clip.removerBox.x * dims.w;
        const ry = clip.removerBox.y * dims.h;
        const rw = clip.removerBox.w * dims.w;
        const rh = clip.removerBox.h * dims.h;
        ctx.save();
        ctx.filter = 'blur(14px)';
        ctx.drawImage(canvas, Math.max(0, rx - 12), ry, rw, rh, rx, ry, rw, rh);
        ctx.filter = 'none';
        ctx.strokeStyle = 'rgba(0, 229, 176, 0.75)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.restore();
      }
    }

    // Forever Hide Captions & Watermark when defaults are OFF (No Text in Any Video Forever)
    const captionsAllowed =
      typeof window !== 'undefined' &&
      window.localStorage?.getItem('caption_default') === 'ON';
    const watermarkAllowed =
      typeof window !== 'undefined' &&
      window.localStorage?.getItem('watermark_default') === 'ON';

    const activeCaption = captionsAllowed
      ? project.captions.find((c) => currentTime >= c.startTime && currentTime <= c.endTime)
      : undefined;
    if (activeCaption) {
      const isBold = project.captionStyle === 'bold';
      const scrim = ctx.createLinearGradient(0, dims.h * 0.7, 0, dims.h);
      scrim.addColorStop(0, 'rgba(0,0,0,0)');
      scrim.addColorStop(1, isBold ? 'rgba(0,0,0,0.88)' : 'rgba(0,0,0,0.82)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, dims.h * 0.7, dims.w, dims.h * 0.3);

      ctx.save();
      const fontSize = Math.round(Math.min(dims.w, dims.h) * (isBold ? 0.062 : 0.052));
      ctx.font = `${isBold ? 900 : 700} ${fontSize}px "Plus Jakarta Sans", "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const maxWidth = dims.w * 0.86;
      const words = activeCaption.text.split(' ');
      const lines: string[] = [];
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);

      const lineHeight = fontSize * 1.32;
      const startY = dims.h * 0.85 - ((lines.length - 1) * lineHeight) / 2;

      lines.forEach((ln, i) => {
        const y = startY + i * lineHeight;
        if (isBold) {
          const textW = ctx.measureText(ln).width;
          const padX = fontSize * 0.45;
          const padY = fontSize * 0.24;
          ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
          ctx.beginPath();
          ctx.roundRect(
            dims.w / 2 - textW / 2 - padX,
            y - fontSize / 2 - padY,
            textW + padX * 2,
            fontSize + padY * 2,
            10
          );
          ctx.fill();
        }
        ctx.lineWidth = isBold ? 8 : 6;
        ctx.strokeStyle = 'rgba(0,0,0,0.92)';
        ctx.strokeText(ln, dims.w / 2, y);
        ctx.fillStyle = isBold && i === 0 ? '#FFE600' : '#FFFFFF';
        ctx.fillText(ln, dims.w / 2, y);
      });
      ctx.restore();
    }

    if (watermarkAllowed && !effectiveNoWatermark) {
      ctx.save();
      ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillText('Editor AI', 20, 32);
      ctx.restore();
    }

    const wmLogoMedia =
      project.effects.customWatermarkEnabled &&
      project.effects.customWatermarkType === 'logo' &&
      project.effects.customWatermarkLogoUrl
        ? mediaCacheRef.current.get(project.effects.customWatermarkLogoUrl)
        : undefined;
    const validWmLogo =
      wmLogoMedia instanceof HTMLImageElement && wmLogoMedia.complete && wmLogoMedia.naturalWidth > 0
        ? wmLogoMedia
        : null;
    renderCustomWatermark(ctx, dims, project.effects, validWmLogo);
  }, [
    currentTime,
    clipRanges,
    currentAspectRatio,
    currentScaleMode,
    pinchZoom,
    mediaMetaTick,
    project.captions,
    project.captionStyle,
    project.effects,
    effectiveNoWatermark,
    draftEffectPreview,
    addedItems,
    activeCommonTool,
  ]);

  const showToast = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 2600);
  };

  // Format mm:ss.ms
  const formatTimecode = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    const wholeSec = Math.floor(rem);
    const centis = Math.floor((rem - wholeSec) * 100);
    return `${String(mins).padStart(2, '0')}:${String(wholeSec).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
  };

  // Import Video / Image / Audio from user device (supports up to 30 min clips)
  const handleImportFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    files.forEach((file, idx) => {
      const url = URL.createObjectURL(file);
      const now = Date.now() + idx;

      if (file.type.startsWith('audio/')) {
        const audioEl = new Audio(url);
        audioEl.onloadedmetadata = () => {
          const dur = Math.min(MAX_TIMELINE_SECONDS, audioEl.duration || 10);
          const newAudio: AudioClip = {
            id: `aud_${now}`,
            title: file.name.replace(/\.[^.]+$/, ''),
            kind: 'imported',
            audioUrl: url,
            startTime: 0,
            duration: dur,
            volume: 1,
          };
          onUpdateProject({
            ...project,
            updatedAt: Date.now(),
            audioClips: [...project.audioClips, newAudio],
          });
          showToast(`Imported audio: ${newAudio.title}`);
        };
      } else if (file.type.startsWith('video/')) {
        const videoEl = document.createElement('video');
        videoEl.src = url;
        videoEl.onloadedmetadata = () => {
          const dur = Math.min(MAX_TIMELINE_SECONDS, Math.max(1, videoEl.duration || 8));
          const vw = videoEl.videoWidth || 1920;
          const vh = videoEl.videoHeight || 1080;
          const newClip: TimelineClip = {
            id: `clip_${now}`,
            title: file.name.replace(/\.[^.]+$/, ''),
            kind: 'video',
            src: url,
            duration: dur,
            sourceDuration: dur,
            trimStart: 0,
            trimEnd: dur,
            speed: 1,
            preserveAudio: true,
            naturalWidth: vw,
            naturalHeight: vh,
            cameraMotion: 'static',
            accentHex: '#00E5B0',
          };
          onUpdateProject({
            ...project,
            updatedAt: Date.now(),
            clips: [...project.clips, newClip],
          });
          setSelectedClipId(newClip.id);
          showToast(`Imported video (${vw}×${vh}, ${Math.round(dur)}s)`);
        };
      } else if (file.type.startsWith('image/')) {
        const imgProbe = new Image();
        imgProbe.onload = () => {
          const iw = imgProbe.naturalWidth || 1080;
          const ih = imgProbe.naturalHeight || 1080;
          const newClip: TimelineClip = {
            id: `clip_${now}`,
            title: file.name.replace(/\.[^.]+$/, ''),
            kind: 'image',
            src: url,
            duration: 4,
            sourceDuration: 15,
            trimStart: 0,
            trimEnd: 4,
            speed: 1,
            naturalWidth: iw,
            naturalHeight: ih,
            cameraMotion: 'zoom-in',
            accentHex: '#0099FF',
          };
          onUpdateProject({
            ...project,
            updatedAt: Date.now(),
            clips: [...project.clips, newClip],
          });
          setSelectedClipId(newClip.id);
          showToast(`Imported image: ${newClip.title}`);
        };
        imgProbe.src = url;
      }
    });

    e.target.value = '';
  };

  // Cut / Split video clip at playhead (0.15s precision for 0.5s / 1s splits)
  const handleSplitAtPlayhead = () => {
    const active = clipRanges.find((r) => currentTime > r.start + 0.15 && currentTime < r.end - 0.15);
    if (!active) {
      showToast('Move white playhead inside the clip to split');
      return;
    }
    const splitOffset = (currentTime - active.start) * (active.clip.speed || 1);
    const firstPart: TimelineClip = {
      ...active.clip,
      duration: Number(splitOffset.toFixed(2)),
      trimEnd: Number((active.clip.trimStart + splitOffset).toFixed(2)),
    };
    const secondPart: TimelineClip = {
      ...active.clip,
      id: `${active.clip.id}_split_${Date.now()}`,
      title: `${active.clip.title} (2)`,
      duration: Number((active.clip.duration - splitOffset).toFixed(2)),
      trimStart: Number((active.clip.trimStart + splitOffset).toFixed(2)),
    };

    const nextClips = project.clips.flatMap((c) =>
      c.id === active.clip.id ? [firstPart, secondPart] : [c]
    );
    setUndoStack((s) => [...s.slice(-9), project]);
    onUpdateProject({ ...project, updatedAt: Date.now(), clips: nextClips });
    setSelectedClipId(secondPart.id);
    setSelectedTarget({ kind: 'video', id: secondPart.id });
    showToast(`Video split at ${currentTime.toFixed(1)}s`);
  };

  // Universal Split for ANY selected item: Video, Music/Audio, Text, Sticker, Effect, PIP, AI Image
  const handleUniversalSplit = () => {
    if (selectedTarget?.kind === 'audio') {
      const aud = project.audioClips.find((a) => a.id === selectedTarget.id);
      if (!aud) {
        handleSplitAtPlayhead();
        return;
      }
      const end = aud.startTime + aud.duration;
      if (currentTime <= aud.startTime + 0.15 || currentTime >= end - 0.15) {
        showToast('Move white playhead inside the selected music clip to split');
        return;
      }
      const offset = Number((currentTime - aud.startTime).toFixed(2));
      const leftAudio: AudioClip = {
        ...aud,
        duration: offset,
      };
      const rightAudio: AudioClip = {
        ...aud,
        id: `${aud.id}_split_${Date.now()}`,
        title: `${aud.title} (2)`,
        startTime: Number(currentTime.toFixed(2)),
        duration: Number((aud.duration - offset).toFixed(2)),
        trimStart: Number(((aud.trimStart || 0) + offset).toFixed(2)),
      };
      setUndoStack((s) => [...s.slice(-9), project]);
      onUpdateProject({
        ...project,
        updatedAt: Date.now(),
        audioClips: project.audioClips.flatMap((a) =>
          a.id === aud.id ? [leftAudio, rightAudio] : [a]
        ),
      });
      setSelectedTarget({ kind: 'audio', id: rightAudio.id });
      showToast(`Music split at ${currentTime.toFixed(1)}s`);
      return;
    }

    if (selectedTarget?.kind === 'overlay') {
      const item = addedItems.find((o) => o.id === selectedTarget.id);
      if (!item) {
        handleSplitAtPlayhead();
        return;
      }
      const end = item.startTime + item.duration;
      if (currentTime <= item.startTime + 0.15 || currentTime >= end - 0.15) {
        showToast(`Move white playhead inside the selected ${item.type} clip to split`);
        return;
      }
      const offset = Number((currentTime - item.startTime).toFixed(2));
      const leftPart: OverlayTrackClip = {
        ...item,
        duration: offset,
      };
      const rightPart: OverlayTrackClip = {
        ...item,
        id: `${item.id}_split_${Date.now()}`,
        label: `${item.label} (2)`,
        startTime: Number(currentTime.toFixed(2)),
        duration: Number((item.duration - offset).toFixed(2)),
      };
      setAddedItems((prev) =>
        prev.flatMap((o) => (o.id === item.id ? [leftPart, rightPart] : [o]))
      );
      setSelectedTarget({ kind: 'overlay', id: rightPart.id });
      showToast(`${item.type} split at ${currentTime.toFixed(1)}s`);
      return;
    }

    handleSplitAtPlayhead();
  };

  const handleUniversalDeleteSelected = () => {
    if (selectedTarget?.kind === 'audio') {
      const targetAudio = project.audioClips.find((a) => a.id === selectedTarget.id);
      if (!targetAudio) return;
      setUndoStack((s) => [...s.slice(-9), project]);
      onUpdateProject({
        ...project,
        updatedAt: Date.now(),
        audioClips: project.audioClips.filter((a) => a.id !== targetAudio.id),
      });
      setSelectedTarget(project.clips[0] ? { kind: 'video', id: project.clips[0].id } : null);
      showToast(`Deleted audio part: ${targetAudio.title}`);
      return;
    }

    if (selectedTarget?.kind === 'overlay') {
      const targetOverlay = addedItems.find((o) => o.id === selectedTarget.id);
      if (!targetOverlay) return;
      handleRemoveOverlayItem(targetOverlay);
      showToast(`Deleted ${targetOverlay.type} part: ${targetOverlay.label}`);
      return;
    }

    if (selectedTarget?.kind === 'video') {
      handleDeleteClip(selectedTarget.id);
      showToast('Deleted video clip');
    }
  };

  const handleUniversalMoveSelected = (deltaSec: number) => {
    if (selectedTarget?.kind === 'audio') {
      const target = project.audioClips.find((a) => a.id === selectedTarget.id);
      if (!target) return;
      const newStart = Math.max(0, Number((target.startTime + deltaSec).toFixed(2)));
      onUpdateProject({
        ...project,
        updatedAt: Date.now(),
        audioClips: project.audioClips.map((a) =>
          a.id === target.id ? { ...a, startTime: newStart } : a
        ),
      });
      return;
    }
    if (selectedTarget?.kind === 'overlay') {
      setAddedItems((prev) =>
        prev.map((o) =>
          o.id === selectedTarget.id
            ? { ...o, startTime: Math.max(0, Number((o.startTime + deltaSec).toFixed(2))) }
            : o
        )
      );
      return;
    }
    if (selectedTarget?.kind === 'video') {
      handleMoveClipOrder(deltaSec < 0 ? 'left' : 'right');
    }
  };

  const handleTrimVideoClip = (clipId: string, edge: 'left' | 'right', deltaSec: number) => {
    onUpdateProject({
      ...projectRef.current,
      updatedAt: Date.now(),
      clips: projectRef.current.clips.map((c) => {
        if (c.id !== clipId) return c;
        const speed = c.speed || 1;
        const srcDelta = deltaSec * speed;
        if (edge === 'left') {
          const maxShift = c.duration - 0.3;
          const minShift = -c.trimStart;
          const clamped = Math.max(minShift, Math.min(maxShift, srcDelta));
          return {
            ...c,
            trimStart: Math.max(0, Number((c.trimStart + clamped).toFixed(2))),
            duration: Math.max(0.3, Number((c.duration - clamped).toFixed(2))),
          };
        } else {
          const maxDur = c.kind === 'video' ? Math.max(c.duration, c.sourceDuration - c.trimStart) : MAX_TIMELINE_SECONDS;
          const nextDur = Math.max(0.3, Math.min(maxDur, Number((c.duration + srcDelta).toFixed(2))));
          return {
            ...c,
            duration: nextDur,
            trimEnd: Number((c.trimStart + nextDur).toFixed(2)),
          };
        }
      }),
    });
  };

  const handleTrimAudioClip = (
    audioId: string,
    newStart: number,
    newDuration: number,
    newTrimStart: number
  ) => {
    onUpdateProject({
      ...projectRef.current,
      updatedAt: Date.now(),
      audioClips: projectRef.current.audioClips.map((a) =>
        a.id === audioId
          ? { ...a, startTime: newStart, duration: newDuration, trimStart: newTrimStart }
          : a
      ),
    });
  };

  const handleMoveAudioClip = (audioId: string, newStart: number) => {
    onUpdateProject({
      ...projectRef.current,
      updatedAt: Date.now(),
      audioClips: projectRef.current.audioClips.map((a) =>
        a.id === audioId ? { ...a, startTime: newStart } : a
      ),
    });
  };

  const handleTrimOverlayClip = (overlayId: string, newStart: number, newDuration: number) => {
    setAddedItems((prev) =>
      prev.map((o) => (o.id === overlayId ? { ...o, startTime: newStart, duration: newDuration } : o))
    );
  };

  const handleMoveOverlayClip = (overlayId: string, newStart: number) => {
    setAddedItems((prev) =>
      prev.map((o) => (o.id === overlayId ? { ...o, startTime: newStart } : o))
    );
  };

  // Merge selected clip with next clip
  const handleMergeWithNext = () => {
    if (project.clips.length < 2) {
      showToast('Need at least 2 clips to merge');
      return;
    }
    const idx = project.clips.findIndex((c) => c.id === selectedClipId);
    const targetIdx = idx >= 0 && idx < project.clips.length - 1 ? idx : 0;
    const a = project.clips[targetIdx];
    const b = project.clips[targetIdx + 1];
    const merged: TimelineClip = {
      ...a,
      title: `${a.title} + ${b.title}`,
      duration: Math.min(MAX_TIMELINE_SECONDS, a.duration + b.duration),
      trimEnd: a.trimStart + a.duration + b.duration,
    };
    const nextClips = [
      ...project.clips.slice(0, targetIdx),
      merged,
      ...project.clips.slice(targetIdx + 2),
    ];
    onUpdateProject({ ...project, updatedAt: Date.now(), clips: nextClips });
    setSelectedClipId(merged.id);
    setSelectedTarget({ kind: 'video', id: merged.id });
    showToast('Clips merged cleanly');
  };

  // Delete selected clip
  const handleDeleteClip = (id: string) => {
    if (project.clips.length <= 1) {
      showToast('Timeline requires at least 1 clip');
      return;
    }
    const nextClips = project.clips.filter((c) => c.id !== id);
    onUpdateProject({ ...project, updatedAt: Date.now(), clips: nextClips });
    setSelectedClipId(nextClips[0].id);
    setSelectedTarget({ kind: 'video', id: nextClips[0].id });
  };

  // Intelligent AI Auto Cut inside Workspace (Light / Medium / Strong + Undo)
  const handleApplySmartAutoCut = async (level: AutoCutLevel) => {
    setAutoCutLevel(level);
    setAutoCutBusy(true);
    try {
      const backupClips =
        project.originalClipsBackup && project.originalClipsBackup.length > 0
          ? project.originalClipsBackup
          : project.clips;

      const sourceClip = backupClips[0];
      if (!sourceClip) return;

      const totalOrig = backupClips.reduce((acc, c) => acc + c.duration, 0);
      const samples =
        sourceClip.kind === 'video' && sourceClip.src
          ? await sampleVideoFrames(sourceClip.src, totalOrig)
          : [];

      const plan = buildAutoCutPlan(totalOrig, level, samples);
      const newClips =
        backupClips.length === 1
          ? buildClipsFromAutoCut(sourceClip, plan)
          : backupClips.slice(0, Math.max(1, Math.round(backupClips.length * (plan.afterCutDuration / Math.max(1, totalOrig)))));

      onUpdateProject({
        ...project,
        updatedAt: Date.now(),
        originalClipsBackup: backupClips,
        autoCutMeta: plan,
        clips: newClips,
      });
      setSelectedClipId(newClips[0]?.id || '');
      setCurrentTime(0);
      showToast(
        `${t.autoCut.original} ${formatMinutesSeconds(plan.originalDuration)} → ${t.autoCut.afterCut} ${formatMinutesSeconds(plan.afterCutDuration)}`
      );
    } finally {
      setAutoCutBusy(false);
    }
  };

  const handleRestoreOriginalClips = () => {
    if (!project.originalClipsBackup || !project.originalClipsBackup.length) {
      showToast('Already at original video');
      return;
    }
    const restored = project.originalClipsBackup;
    onUpdateProject({
      ...project,
      updatedAt: Date.now(),
      clips: restored,
      autoCutMeta: undefined,
    });
    setSelectedClipId(restored[0].id);
    setCurrentTime(0);
    showToast(t.autoCut.undoRestore);
  };

  // Generate AI Captions (Odia / Hindi / English) inside Trim
  const handleGenerateCaptions = async (mode: 'manual' | 'auto' = 'auto') => {
    setAiError(null);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('caption_default', 'ON');
    }
    if (mode === 'manual' && captionContext.trim()) {
      const manualCap: CaptionBlock = {
        id: `cap_manual_${Date.now()}`,
        startTime: Math.max(0, currentTime),
        endTime: Math.min(totalDuration, currentTime + 3.5),
        text: captionContext.trim(),
        language: captionLang,
      };
      onUpdateProject({
        ...project,
        updatedAt: Date.now(),
        captionStyle: 'bold',
        captions: [...project.captions, manualCap],
      });
      showToast(`Added Caption: ${manualCap.text}`);
      return;
    }

    setAiBusy(true);
    try {
      const data = await apiPostJson<{ captions?: any[] }>('/api/ai/captions', {
        context: captionContext || project.title,
        language: captionLang,
        totalDuration,
        existingCaptions: project.captions.length ? project.captions : undefined,
      });

      const nextCaps: CaptionBlock[] = (data.captions || []).map((c: any, idx: number) => ({
        id: `cap_${Date.now()}_${idx}`,
        startTime: Number(c.startTime) || 0,
        endTime: Number(c.endTime) || 3,
        text: c.text,
        language: captionLang,
      }));
      onUpdateProject({
        ...project,
        updatedAt: Date.now(),
        captionStyle: 'bold',
        captions: nextCaps,
      });
      showToast(`AI Captions Auto Applied (${captionLang.toUpperCase()})`);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Caption error');
    } finally {
      setAiBusy(false);
    }
  };

  // Freeze Frame at Playhead (Trim Feature #15)
  const handleFreezeAtPlayhead = (freezeSec: number) => {
    const canvas = canvasRef.current;
    const dataUrl = canvas ? canvas.toDataURL('image/jpeg', 0.9) : selectedClip?.src || '';
    const active = clipRanges.find((r) => currentTime >= r.start && currentTime <= r.end) || clipRanges[0];
    if (!active) return;

    const now = Date.now();
    const freezeClip: TimelineClip = {
      id: `freeze_${now}`,
      title: `❄️ Freeze (${freezeSec.toFixed(1)}s)`,
      kind: 'image',
      src: dataUrl,
      duration: freezeSec,
      sourceDuration: freezeSec,
      trimStart: 0,
      trimEnd: freezeSec,
      speed: 1,
      naturalWidth: active.clip.naturalWidth,
      naturalHeight: active.clip.naturalHeight,
      cameraMotion: 'static',
      accentHex: '#00bfff',
    };

    const splitOffset = (currentTime - active.start) * (active.clip.speed || 1);
    const canSplit = splitOffset > 0.3 && active.clip.duration - splitOffset > 0.3;
    const nextClips = project.clips.flatMap((c) => {
      if (c.id !== active.clip.id) return [c];
      if (!canSplit) return [c, freezeClip];
      const part1: TimelineClip = { ...c, duration: splitOffset, trimEnd: c.trimStart + splitOffset };
      const part2: TimelineClip = {
        ...c,
        id: `${c.id}_postfreeze_${now}`,
        title: `${c.title} (2)`,
        duration: c.duration - splitOffset,
        trimStart: c.trimStart + splitOffset,
      };
      return [part1, freezeClip, part2];
    });

    onUpdateProject({ ...project, updatedAt: now, clips: nextClips });
    setSelectedClipId(freezeClip.id);
    showToast(`Freeze Frame (${freezeSec.toFixed(1)}s) Inserted!`);
  };

  // Track Switching (Trim Feature #19)
  const handleMoveClipOrder = (direction: 'left' | 'right' | 'swap-main') => {
    if (project.clips.length < 2) {
      showToast('Import or split another clip to switch tracks');
      return;
    }
    const idx = project.clips.findIndex((c) => c.id === selectedClipId);
    if (idx < 0) return;
    const arr = [...project.clips];
    if (direction === 'left' && idx > 0) {
      [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
    } else if (direction === 'right' && idx < arr.length - 1) {
      [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
    } else if (direction === 'swap-main' && idx !== 0) {
      [arr[0], arr[idx]] = [arr[idx], arr[0]];
    } else if (direction === 'swap-main' && idx === 0 && arr.length > 1) {
      [arr[0], arr[1]] = [arr[1], arr[0]];
    }
    onUpdateProject({ ...project, updatedAt: Date.now(), clips: arr });
    showToast('Track Order Switched!');
  };

  const handleSendClipToPip = () => {
    if (!selectedClip?.src) {
      showToast('Select a video or image clip first');
      return;
    }
    handleUpdatePip((prev) => ({
      ...prev,
      url: selectedClip.src!,
      name: selectedClip.title,
      kind: selectedClip.kind === 'video' ? 'video' : 'image',
      visible: true,
      applied: true,
      startSec: 0,
      endSec: Math.max(3, Math.round(totalDuration)),
    }));
    showToast(`Switched "${selectedClip.title}" to PIP Track`);
  };

  // Generate Gemini TTS / Voice Clone WAV onto Audio Track
  const handleGenerateTTS = async () => {
    setAiError(null);
    setAiBusy(true);
    try {
      const data = await apiPostJson<{ audioBase64?: string }>('/api/ai/tts', {
        text: ttsText,
        voiceName: ttsVoice,
        style: 'Clear studio video voiceover',
      });

      const audioUrl = `data:audio/wav;base64,${data.audioBase64}`;
      const newAudio: AudioClip = {
        id: `aud_${Date.now()}`,
        title: `AI Voice · ${ttsVoice}`,
        kind: 'tts',
        audioUrl,
        startTime: currentTime,
        duration: Math.max(3, Math.min(15, ttsText.split(' ').length * 0.48)),
        voiceName: ttsVoice,
        volume: 1,
      };
      onUpdateProject({
        ...project,
        updatedAt: Date.now(),
        audioClips: [...project.audioClips, newAudio],
      });
      showToast('AI Voiceover added to Audio Track');
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'TTS error');
    } finally {
      setAiBusy(false);
    }
  };

  // Script to Video inside Workspace
  const handleAppendScriptScenes = async () => {
    if (!scriptPrompt.trim()) return;
    setAiError(null);
    setAiBusy(true);
    try {
      const data = await apiPostJson<{ scenes?: any[] }>('/api/ai/script-to-video', {
        topic: scriptPrompt,
        language: captionLang,
        sceneCount: 3,
      });

      const imgs = [GENERATED_IMAGES.aiStory, GENERATED_IMAGES.travelVlog, GENERATED_IMAGES.viralSales];
      const now = Date.now();
      let cursor = totalDuration;
      const addedClips: TimelineClip[] = (data.scenes || []).map((sc: any, i: number) => ({
        id: `sc_${now}_${i}`,
        title: sc.title || `AI Scene ${i + 1}`,
        kind: 'image',
        src: imgs[i % imgs.length],
        duration: Math.max(2.5, Math.min(6, Number(sc.duration) || 3.5)),
        sourceDuration: 10,
        trimStart: 0,
        trimEnd: Math.max(2.5, Math.min(6, Number(sc.duration) || 3.5)),
        speed: 1,
        cameraMotion: (sc.cameraMotion as TimelineClip['cameraMotion']) || 'zoom-in',
        accentHex: sc.accentHex || '#00E5B0',
        visualPrompt: sc.visualPrompt,
      }));

      const addedCaps: CaptionBlock[] = (data.scenes || []).map((sc: any, i: number) => {
        const dur = addedClips[i]?.duration || 3.5;
        const start = cursor;
        cursor += dur;
        return {
          id: `cap_${now}_${i}`,
          startTime: start,
          endTime: cursor - 0.15,
          text: sc.caption || sc.title,
          language: captionLang,
        };
      });

      onUpdateProject({
        ...project,
        updatedAt: now,
        clips: [...project.clips, ...addedClips],
        captions: [...project.captions, ...addedCaps],
      });
      setScriptPrompt('');
      showToast('Added AI Script scenes to timeline');
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Script error');
    } finally {
      setAiBusy(false);
    }
  };

  const originalDurationSec = project.autoCutMeta?.originalDuration ?? totalDuration;
  const keptDurationSec = totalDuration;
  const cutDurationSec = Math.max(0, originalDurationSec - keptDurationSec);

  const formatSizeMb = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Full-duration faststart MP4 Export (NEVER stops at 60s or 0:01; verifies output duration + 2s thumbnail)
  const handleRunExport = async (retryAttempt = 0) => {
    if (!isPro && freeExportsRemaining <= 0) {
      onOpenProModal(t.pro.limitReached);
      return;
    }

    setIsExporting(true);
    setExportProgress(0);
    setExportError(null);
    setSavedSummary(null);
    setExportResult(null);
    setIsPlaying(false);
    setCurrentTime(0);

    try {
      const graph = ensureAudioGraph();
      const firstRange = clipRanges[0];
      const scaleBase = exportRes === '4k' ? 2160 : exportRes === '720p' ? 720 : 1080;
      const expDims = computeCanvasDimensions(
        currentAspectRatio,
        scaleBase,
        firstRange?.clip,
        true
      );

      const res = await exportTimelineToMp4({
        project,
        clipRanges,
        totalDuration,
        dims: expDims,
        fps: exportFps,
        resolution: exportRes,
        scaleMode: currentScaleMode,
        noWatermark: effectiveNoWatermark,
        audioCtxGraph: graph,
        onProgress: ({ percent }) => setExportProgress(percent),
      });

      // Verify full exported video duration (reject truncated 0:01 or 0:59 exports)
      if (!res.isValidDuration) {
        URL.revokeObjectURL(res.blobUrl);
        if (retryAttempt < 1) {
          setExportError(`${t.autoCut.downloadFailedRetry} (${formatMinutesSeconds(res.verifiedDuration)} / ${formatMinutesSeconds(totalDuration)}) · Auto Retrying...`);
          setIsExporting(false);
          return handleRunExport(retryAttempt + 1);
        }
        setExportError(
          `${t.autoCut.downloadFailedRetry} (${formatMinutesSeconds(res.verifiedDuration)} < ${formatMinutesSeconds(totalDuration)})`
        );
        setExportProgress(0);
        return;
      }

      setExportProgress(100);
      setExportResult(res);

      onExportSaved({
        id: `exp_${Date.now()}`,
        title: project.title,
        resolution: exportRes,
        fps: exportFps,
        duration: keptDurationSec,
        originalDuration: originalDurationSec,
        cutDuration: cutDurationSec,
        verifiedDuration: res.verifiedDuration,
        sizeBytes: res.sizeBytes,
        thumbnailUrl: res.thumbnailUrl,
        mimeType: res.mimeType,
        createdAt: Date.now(),
        noWatermark: effectiveNoWatermark,
        downloadUrl: res.blobUrl,
      });

      showToast(
        `${t.autoCut.savedSuccessfully}: ${formatMinutesSeconds(res.verifiedDuration)} (${formatSizeMb(res.sizeBytes)})`
      );
    } catch (err) {
      console.error(err);
      if (retryAttempt < 1) {
        setExportError(`${t.autoCut.downloadFailedRetry} · Auto Retrying...`);
        setIsExporting(false);
        return handleRunExport(retryAttempt + 1);
      }
      setExportError(t.autoCut.downloadFailedRetry);
      setExportProgress(0);
    } finally {
      isExportingCanvasRef.current = false;
      setIsExporting(false);
    }
  };

  // Verified Blob + URL.createObjectURL download for Save to Gallery & Save to File
  const handleSaveTarget = async (target: 'gallery' | 'file') => {
    if (!exportResult || isExporting || exportProgress < 100) return;

    setIsVerifyingDownload(true);
    setExportError(null);

    try {
      // Verify saved file duration from the Blob itself before saving
      const verified = await verifyAndThumbnailExportedBlob(exportResult.blob, totalDuration);

      if (!verified.isValidDuration) {
        URL.revokeObjectURL(verified.blobUrl);
        setExportError(
          `${t.autoCut.downloadFailedRetry} (${formatMinutesSeconds(verified.verifiedDuration)} < ${formatMinutesSeconds(totalDuration)})`
        );
        showToast(t.autoCut.downloadFailedRetry);
        setIsVerifyingDownload(false);
        // Auto Retry full export
        void handleRunExport(1);
        return;
      }

      const ext = verified.mimeType.includes('webm') ? 'webm' : 'mp4';
      const safeTitle = (project.title || 'Editor_AI_Video').replace(/[^\w\-]+/g, '_');
      const fileName =
        target === 'gallery'
          ? `${safeTitle}_Gallery_${exportRes}_${exportFps}fps.${ext}`
          : `${safeTitle}_${exportRes}_${exportFps}fps.${ext}`;

      const downloadObjectUrl = URL.createObjectURL(verified.blob);
      const a = document.createElement('a');
      a.href = downloadObjectUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(downloadObjectUrl), 15000);
      URL.revokeObjectURL(verified.blobUrl);

      const savedDurText = formatMinutesSeconds(verified.verifiedDuration);
      const origDurText = formatMinutesSeconds(originalDurationSec);
      const cutDurText = formatMinutesSeconds(cutDurationSec);

      setSavedSummary({
        savedLabel: `${t.autoCut.savedSuccessfully}: ${savedDurText} / ${origDurText} ${t.autoCut.original}`,
        cutKeptLabel: `${t.autoCut.cutLabel} ${cutDurText}, ${t.autoCut.keptLabel} ${savedDurText}`,
      });
      showToast(`${t.autoCut.savedSuccessfully}: ${savedDurText} / ${origDurText}`);
    } finally {
      setIsVerifyingDownload(false);
    }
  };

  const activeOverlayTextClip = useMemo(() => {
    const textClips = addedItems.filter((i) => i.type === 'Text');
    if (textClips.length === 0) return null;
    return (
      textClips.find((i) => currentTime >= i.startTime && currentTime < i.startTime + i.duration) ||
      null
    );
  }, [addedItems, currentTime]);

  const hasTimedTextClips = useMemo(
    () => addedItems.some((i) => i.type === 'Text'),
    [addedItems]
  );

  const activeOverlayStickerClips = useMemo(() => {
    const stickerClips = addedItems.filter((i) => i.type === 'Sticker');
    if (stickerClips.length === 0) return [];
    return stickerClips.filter(
      (i) => currentTime >= i.startTime && currentTime < i.startTime + i.duration
    );
  }, [addedItems, currentTime]);

  const hasTimedStickerClips = useMemo(
    () => addedItems.some((i) => i.type === 'Sticker'),
    [addedItems]
  );

  const activeOverlayEffectClip = useMemo(() => {
    const fxClips = addedItems.filter((i) => i.type === 'Effect');
    if (fxClips.length === 0) return null;
    return (
      fxClips.find((i) => currentTime >= i.startTime && currentTime < i.startTime + i.duration) ||
      null
    );
  }, [addedItems, currentTime]);

  const hasTimedEffectClips = useMemo(
    () => addedItems.some((i) => i.type === 'Effect'),
    [addedItems]
  );

  const activeOverlayPipClip = useMemo(() => {
    const pipClips = addedItems.filter((i) => i.type === 'PIP');
    if (pipClips.length === 0) return null;
    return (
      pipClips.find((i) => currentTime >= i.startTime && currentTime < i.startTime + i.duration) ||
      null
    );
  }, [addedItems, currentTime]);

  const hasTimedPipClips = useMemo(
    () => addedItems.some((i) => i.type === 'PIP'),
    [addedItems]
  );

  const isEffectBrowserOpen = activeCommonTool === 'effect';
  const activeEffectVisual = isEffectBrowserOpen && draftEffectPreview
    ? draftEffectPreview.cleared
      ? null
      : draftEffectPreview
    : hasTimedEffectClips
    ? activeOverlayEffectClip
      ? {
          effectId: activeOverlayEffectClip.effectId || '',
          label: activeOverlayEffectClip.label,
          filter: activeOverlayEffectClip.effectFilter || 'none',
          overlayType: activeOverlayEffectClip.effectOverlay || 'none',
          accentHex: activeOverlayEffectClip.effectAccent || '#00e676',
          intensity: activeOverlayEffectClip.effectIntensity ?? 85,
        }
      : null
    : project.effects.customEffectId
    ? {
        effectId: project.effects.customEffectId,
        label: 'Effect',
        filter: project.effects.customEffectFilter || 'none',
        overlayType: project.effects.customEffectOverlay || 'none',
        accentHex: project.effects.customEffectAccent || '#00e676',
        intensity: project.effects.customEffectIntensity ?? 85,
      }
    : null;

  activeEffectOverlayRef.current = activeEffectVisual
    ? {
        overlayType: activeEffectVisual.overlayType,
        accentHex: activeEffectVisual.accentHex,
      }
    : null;

  const displayedCanvasFilter =
    isEffectBrowserOpen && draftEffectPreview
      ? draftEffectPreview.cleared
        ? 'none'
        : draftEffectPreview.filter
      : hasTimedEffectClips
      ? activeOverlayEffectClip?.effectFilter || 'none'
      : liveEffectFilter !== null
      ? liveEffectFilter
      : project.effects.customEffectFilter || editorFilter || 'none';

  const displayedText = hasTimedTextClips
    ? activeOverlayTextClip?.textValue || activeOverlayTextClip?.label || ''
    : editorTextPreview;

  const isPipVisibleAtCurrentTime = !hasTimedPipClips || Boolean(activeOverlayPipClip);

  return (
    <div className="fixed inset-0 h-[100dvh] z-50 bg-black text-white flex flex-col overflow-hidden">
      {/* Mobile Chrome compatible File Input for Import Video / Photo */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,image/*"
        multiple
        onChange={handleImportFiles}
        className="sr-only"
      />

      {/* TOP BAR - LIKE 2ND PHOTO (NO TOP RED BOX) */}
      <header className="h-12 px-3 sm:px-4 bg-[#0a0a0a] flex items-center justify-between gap-2 shrink-0 relative z-30">
        <button
          type="button"
          onClick={onExit}
          aria-label={t.workspace.back}
          className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/10 text-xl font-medium cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 shrink-0 relative">
          <button
            type="button"
            onClick={() => setShowResMenu((v) => !v)}
            className="px-3.5 py-1.5 rounded-full bg-white text-black font-display font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            <span>{exportRes.toUpperCase()}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {showResMenu && (
            <div className="absolute right-20 top-10 bg-[#1a1a1a] border border-white/15 rounded-xl p-1.5 flex flex-col gap-1 shadow-xl z-40">
              {(['720p', '1080p', '4k'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setExportRes(r);
                    setShowResMenu(false);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold uppercase cursor-pointer text-left ${
                    exportRes === r ? 'bg-white text-black' : 'text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="px-4 py-1.5 rounded-full bg-white text-black font-display font-bold text-xs cursor-pointer"
          >
            {t.workspace.exportBtn}
          </button>
        </div>
      </header>

      {/* STATUS TOAST */}
      {statusNotice && activeCommonTool !== 'effect' && activeCommonTool !== 'sticker' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-xl bg-[#1C1F26] border border-[#00E5B0]/40 text-xs font-medium text-white shadow-xl">
          {statusNotice}
        </div>
      )}

      {/* PREVIEW STAGE - ALWAYS VISIBLE ON TOP */}
      <div
        className={`flex flex-col items-center justify-center bg-[#0a0a0a] relative overflow-hidden ${
          activeCommonTool === 'effect' || activeCommonTool === 'sticker'
            ? 'h-[39dvh] min-h-[210px] sm:h-[43dvh] shrink-0'
            : 'flex-1 min-h-[200px]'
        }`}
      >
        {/* Optional Ratio / Fit-Fill Overlay Menu toggled from ⛶ */}
        {showRatioMenu && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 bg-black/85 backdrop-blur-md border border-white/15 rounded-xl px-2 py-1 max-w-[95%] overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'original', label: 'Original' },
                { id: '16:9', label: '16:9' },
                { id: '9:16', label: '9:16' },
                { id: '1:1', label: '1:1' },
                { id: '4:3', label: '4:3' },
                { id: '3:4', label: '3:4' },
                { id: '4:5', label: '4:5' },
              ] as { id: AspectRatio; label: string }[]
            ).map((ar) => (
              <button
                key={ar.id}
                type="button"
                onClick={() => {
                  onUpdateProject({ ...project, updatedAt: Date.now(), aspectRatio: ar.id });
                }}
                className={`px-2 py-1 rounded-lg text-[11px] font-mono-tabular font-semibold whitespace-nowrap cursor-pointer ${
                  currentAspectRatio === ar.id
                    ? 'bg-white text-black'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {ar.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                onUpdateProject({
                  ...project,
                  updatedAt: Date.now(),
                  scaleMode: currentScaleMode === 'fit' ? 'fill' : 'fit',
                })
              }
              className="px-2 py-1 rounded-lg bg-[#222] text-[11px] font-semibold text-[#00E5B0] whitespace-nowrap cursor-pointer"
            >
              {currentScaleMode === 'fit' ? 'Fit' : 'Fill'}
            </button>
            {pinchZoom > 1.02 && (
              <button
                type="button"
                onClick={() => setPinchZoom(1)}
                className="px-2 py-1 rounded-lg bg-[#00E5B0]/20 text-[11px] font-mono-tabular text-[#00E5B0] whitespace-nowrap cursor-pointer"
              >
                {pinchZoom.toFixed(1)}x
              </button>
            )}
          </div>
        )}

        {/* Dynamic Aspect Container */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center bg-black">
          <div
            ref={previewStageRef}
            onTouchStart={(e) => {
              if (e.touches.length === 2) {
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                pinchStartDistRef.current = Math.hypot(dx, dy);
                pinchStartZoomRef.current = pinchZoom;
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 2 && pinchStartDistRef.current) {
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                const dist = Math.hypot(dx, dy);
                const nextZoom = Math.min(
                  3,
                  Math.max(1, pinchStartZoomRef.current * (dist / pinchStartDistRef.current))
                );
                setPinchZoom(nextZoom);
              }
            }}
            onTouchEnd={() => {
              pinchStartDistRef.current = null;
            }}
            onWheel={(e) => {
              if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                setPinchZoom((z) => Math.min(3, Math.max(1, z - e.deltaY * 0.004)));
              }
            }}
            style={{
              aspectRatio: `${activePreviewDims.w} / ${activePreviewDims.h}`,
              maxHeight: '100%',
              maxWidth: '100%',
            }}
            className={`relative bg-black overflow-hidden flex items-center justify-center touch-none ${
              activePreviewDims.w >= activePreviewDims.h
                ? 'w-full max-w-2xl max-h-full'
                : 'h-full max-h-full max-w-full'
            }`}
          >
            <canvas
              ref={canvasRef}
              onClick={() => {
                if (
                  selectedTarget?.kind === 'overlay' &&
                  addedItems.some((i) => i.id === selectedTarget.id && i.type === 'Sticker')
                ) {
                  setSelectedTarget(project.clips[0] ? { kind: 'video', id: project.clips[0].id } : null);
                } else if (activeRangeForAspect?.clip) {
                  setSelectedClipId(activeRangeForAspect.clip.id);
                  setSelectedTarget({ kind: 'video', id: activeRangeForAspect.clip.id });
                  setHasTappedClip(true);
                  window.setTimeout(() => {
                    volumeBtnRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
                  }, 40);
                }
              }}
              style={{
                filter: displayedCanvasFilter,
              }}
              className={`w-full h-full block bg-black ${
                activeEffectVisual?.overlayType === 'shake' && (isPlaying || isEffectBrowserOpen)
                  ? 'fx-shake-live'
                  : ''
              }`}
            />
            {activeEffectVisual?.overlayType === 'rain' && (
              <div
                style={{
                  opacity: Math.max(0.15, (activeEffectVisual.intensity ?? 85) / 100),
                  backgroundImage:
                    'repeating-linear-gradient(106deg, rgba(186,230,253,0.42) 0px, rgba(186,230,253,0.42) 1.5px, transparent 1.5px, transparent 14px)',
                  backgroundSize: '36px 64px',
                }}
                className="absolute inset-0 pointer-events-none z-10 fx-precip-live"
              />
            )}
            {activeEffectVisual?.overlayType === 'snow' && (
              <div
                style={{
                  opacity: Math.max(0.2, (activeEffectVisual.intensity ?? 85) / 100),
                  backgroundImage:
                    'radial-gradient(rgba(255,255,255,0.88) 1.6px, transparent 1.6px), radial-gradient(rgba(255,255,255,0.55) 1px, transparent 1px)',
                  backgroundSize: '28px 28px, 19px 19px',
                  backgroundPosition: '0 0, 9px 14px',
                }}
                className="absolute inset-0 pointer-events-none z-10 fx-precip-live"
              />
            )}
            {activeEffectVisual?.overlayType === 'rgb' && (
              <div
                style={{ opacity: Math.max(0.2, (activeEffectVisual.intensity ?? 85) / 100) }}
                className="absolute inset-0 pointer-events-none z-10 ring-4 ring-inset ring-rose-500/45 bg-gradient-to-r from-cyan-400/18 via-transparent to-fuchsia-500/22 mix-blend-screen"
              />
            )}
            {activeEffectVisual?.overlayType === 'mirror' && (
              <div
                style={{ opacity: Math.max(0.2, (activeEffectVisual.intensity ?? 85) / 100) }}
                className="absolute inset-0 pointer-events-none z-10 border-x-4 border-purple-400/50 bg-[linear-gradient(90deg,rgba(192,132,252,0.16)_0%,transparent_48%,rgba(192,132,252,0.16)_100%)]"
              />
            )}
            {isPipVisibleAtCurrentTime && (
              <FilmoraPipOverlay
                pip={pipState}
                currentTime={currentTime}
                containerRef={previewStageRef}
                onUpdatePip={handleUpdatePip}
              />
            )}
            {isPipVisibleAtCurrentTime &&
              showPlaceholderPip &&
              !(pipState.url && pipState.visible) && (
                <div
                  id="pipBox"
                  style={{
                    position: 'absolute',
                    top: '15px',
                    right: '15px',
                    width: '120px',
                    height: '80px',
                    border: '2px solid #fff',
                    borderRadius: '8px',
                    background: '#444444',
                  }}
                  className="flex items-center justify-center text-white text-[11px] font-semibold shadow-lg z-20"
                >
                  PIP
                </div>
              )}
            {displayedText && (
              <div
                id="textPreview"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  textShadow: '2px 2px 5px black',
                }}
                className="text-white text-[24px] font-bold pointer-events-none select-none z-20 text-center px-3"
              >
                {displayedText}
              </div>
            )}
            <InteractiveStickerOverlay
              stickers={
                hasTimedStickerClips
                  ? activeOverlayStickerClips
                  : editorSticker
                  ? [
                      {
                        id: 'legacy_sticker',
                        type: 'Sticker',
                        icon: editorSticker,
                        label: editorSticker,
                        color: '#ff66aa',
                        startTime: 0,
                        duration: totalDuration,
                        stickerEmoji: editorSticker,
                      },
                    ]
                  : []
              }
              selectedOverlayId={
                selectedTarget?.kind === 'overlay' ? selectedTarget.id : null
              }
              containerRef={previewStageRef}
              onSelect={(id) => setSelectedTarget({ kind: 'overlay', id })}
              onUpdateTransform={handleUpdateStickerTransform}
              onDelete={handleRemoveOverlayItem}
              onDuplicate={handleDuplicateStickerClip}
            />
            {activePanel === 'ai-tracking' && (
              <div
                style={{
                  left: `${trackingX}%`,
                  top: `${trackingY}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute z-20 pointer-events-none w-14 h-14 rounded-full border-2 border-[#00E5B0] bg-[#00E5B0]/10 flex items-center justify-center shadow-[0_0_16px_rgba(0,229,176,0.45)]"
              >
                <div className="w-2.5 h-2.5 rounded-full bg-[#00E5B0]" />
              </div>
            )}
          </div>
        </div>

        {/* MIDDLE CONTROLS - LIKE 2ND PHOTO (NO MIDDLE RED BOX) */}
        <div className="w-full px-4 py-3 bg-[#0a0a0a] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-5 text-[#888888]">
            <button
              type="button"
              onClick={handleUndo}
              aria-label="Undo"
              className="hover:text-white cursor-pointer"
            >
              <Undo2 className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              aria-label="Redo"
              className="hover:text-white cursor-pointer"
            >
              <Redo2 className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? t.workspace.pause : t.workspace.play}
            className="w-10 h-10 flex items-center justify-center text-white cursor-pointer hover:opacity-80"
          >
            {isPlaying ? (
              <Pause className="w-7 h-7 fill-white" />
            ) : (
              <Play className="w-7 h-7 fill-white ml-0.5" />
            )}
          </button>

          <div className="flex items-center gap-5 text-white">
            <button
              type="button"
              onClick={handleTakeSnapshot}
              aria-label="Snapshot"
              className="hover:text-[#00ff88] cursor-pointer"
            >
              <Camera className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setShowRatioMenu((v) => !v)}
              aria-label="Aspect Ratio & Screen Fit"
              className={`cursor-pointer ${showRatioMenu ? 'text-[#00ff88]' : 'hover:text-[#00ff88]'}`}
            >
              <Maximize2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* CAPCUT-STYLE CENTER-PLAYHEAD TIMELINE (hidden while picking Effects or Stickers so video stays big & clean) */}
      {activeCommonTool !== 'effect' && activeCommonTool !== 'sticker' && (
        <CapCutTimeline
          currentTime={currentTime}
          totalDuration={totalDuration}
          isPlaying={isPlaying}
          isMuted={isMuted}
          clipRanges={clipRanges}
          audioClips={project.audioClips}
          overlayClips={addedItems}
          selectedTarget={selectedTarget}
          onSelectTarget={(target) => {
            setSelectedTarget(target);
            if (target.kind === 'video') {
              setSelectedClipId(target.id);
              setHasTappedClip(true);
              window.setTimeout(() => {
                volumeBtnRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
              }, 40);
            } else if (target.kind === 'audio') {
              setSelectedVolumeAudioId(target.id);
              setHasTappedClip(true);
              window.setTimeout(() => {
                volumeBtnRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
              }, 40);
            }
          }}
          onSeek={setCurrentTime}
          onToggleMute={() => setIsMuted((m) => !m)}
          onTakeCover={handleTakeSnapshot}
          onAddMedia={() => fileInputRef.current?.click()}
          onAddMusic={() => {
            setActiveCommonTool(null);
            setActivePanel('audio-library');
          }}
          onAddText={() => handleOpenAddPopup('Text', 'T')}
          onTrimVideoClip={handleTrimVideoClip}
          onTrimAudioClip={handleTrimAudioClip}
          onMoveAudioClip={handleMoveAudioClip}
          onTrimOverlayClip={handleTrimOverlayClip}
          onMoveOverlayClip={handleMoveOverlayClip}
        />
      )}

      {/* ADD POPUP (#popup2) */}
      {addPopupTarget && (
        <div
          id="addPopup"
          className="bg-[#1a1a1a] border-t border-white/15 px-4 py-3 space-y-2 shrink-0"
        >
          <p id="addTitle" className="text-white text-xs font-display font-bold">
            Add {addPopupTarget.type}
          </p>
          <input
            id="addInput"
            type="text"
            autoFocus
            value={addInputValue}
            onChange={(e) => setAddInputValue(e.target.value)}
            placeholder="Type..."
            className="w-full p-2.5 rounded-lg bg-[#222222] text-white text-xs border border-[#444444] focus:outline-none focus:border-[#00ff88]"
          />
          <input
            ref={addFileInputRef}
            id="addFile"
            type="file"
            accept={
              addPopupTarget.type === 'Music' || addPopupTarget.type === 'Audio'
                ? 'audio/*'
                : addPopupTarget.type === 'PIP'
                ? 'video/*,image/*'
                : '*/*'
            }
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              e.target.value = '';
              if (file) {
                setAddPendingFile(file);
                setAddInputValue(file.name);
              }
            }}
            className="sr-only"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => addFileInputRef.current?.click()}
              className="flex-1 py-2.5 px-3 rounded-[10px] bg-[#222222] text-white text-xs font-semibold border border-[#444444] cursor-pointer"
            >
              Choose File
            </button>
            <button
              type="button"
              onClick={handleConfirmDoAdd}
              className="flex-1 py-2.5 px-3 rounded-[10px] bg-[#00ff88] text-black text-xs font-display font-bold cursor-pointer"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setAddPopupTarget(null);
                setAddInputValue('');
                setAddPendingFile(null);
              }}
              className="px-3 py-2.5 rounded-[10px] bg-white/5 text-[#aaaaaa] text-xs cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* FILMORA DEDICATED EFFECTS VIEW (CLEAN WHITE/BLACK: HEADER + SEARCH + CATEGORIES + INTENSITY + 4-COL PHOTO GRID) */}
      {activeCommonTool === 'effect' && (
        <div className="flex-1 min-h-0 bg-[#0d0d0f] border-t border-white/10 px-3 pt-2 pb-3 flex flex-col overflow-hidden">
          <div className="max-w-4xl w-full mx-auto flex-1 min-h-0 flex flex-col">
            <FilmoraEffectsBrowser
              fillHeight
              showHeader
              selectedEffectId={
                draftEffectPreview
                  ? draftEffectPreview.cleared
                    ? ''
                    : draftEffectPreview.effectId
                  : activeOverlayEffectClip?.effectId ?? project.effects.customEffectId
              }
              selectedCssFilter={
                draftEffectPreview
                  ? draftEffectPreview.filter
                  : activeOverlayEffectClip?.effectFilter ?? project.effects.customEffectFilter
              }
              intensity={
                draftEffectPreview
                  ? draftEffectPreview.intensity
                  : activeOverlayEffectClip?.effectIntensity ?? project.effects.customEffectIntensity ?? 85
              }
              onCancel={handleCancelEffectsBrowser}
              onDone={handleCommitFilmoraEffect}
              onApplyEffect={handlePreviewFilmoraEffect}
            />
          </div>
        </div>
      )}

      {/* STICKER PANEL - OPENS FROM BOTTOM, HALF SCREEN UP, TOP VIDEO STAYS VISIBLE */}
      {activeCommonTool === 'sticker' && (
        <div className="flex-1 min-h-0 bg-[#0d0d0f] border-t border-white/10 px-3 pt-2 pb-3 flex flex-col overflow-hidden">
          <div className="max-w-4xl w-full mx-auto flex-1 min-h-0 flex flex-col">
            <FilmoraStickerBrowser
              activeStickerId={lastPickedStickerId}
              onSelectSticker={handleAddFilmoraSticker}
              onClose={() => setActiveCommonTool(null)}
            />
          </div>
        </div>
      )}

      {/* BOTTOM SHEET TOOL DRAWER - OPENS STRICTLY AT BOTTOM BELOW TIMELINE */}
      {activeCommonTool && activeCommonTool !== 'effect' && activeCommonTool !== 'sticker' && (
        <div className="bg-[#0B0C10] border-t border-white/15 rounded-t-2xl px-4 py-3 max-h-[34vh] overflow-y-auto shrink-0 shadow-2xl">
          <div className="max-w-4xl mx-auto">
            <CommonToolPanel
              activeTool={activeCommonTool}
              onClose={() => setActiveCommonTool(null)}
              pipState={pipState}
              onUpdatePip={handleUpdatePip}
              showStandalonePipStage={false}
              selectedEffectId={project.effects.customEffectId}
              onAudioLoaded={(url, name, vol) => {
                const audioId = `aud_common_${Date.now()}`;
                const cleanTitle = name.replace(/\.[^.]+$/, '') || 'Audio';
                const startT = currentTime < 0.15 ? 0 : Number(currentTime.toFixed(2));
                const newAudio: AudioClip = {
                  id: audioId,
                  title: cleanTitle,
                  kind: 'imported',
                  audioUrl: url,
                  startTime: startT,
                  duration: Math.max(2, Number((totalDuration - startT).toFixed(2))),
                  trimStart: 0,
                  volume: vol,
                };
                onUpdateProject({
                  ...project,
                  updatedAt: Date.now(),
                  audioClips: [...project.audioClips, newAudio],
                });
                setSelectedTarget({ kind: 'audio', id: audioId });
                showToast(`Added Audio: ${newAudio.title}`);
              }}
              onVolumeChange={(vol) => {
                if (project.audioClips.length) {
                  onUpdateProject({
                    ...project,
                    updatedAt: Date.now(),
                    audioClips: project.audioClips.map((a) => ({ ...a, volume: vol })),
                  });
                }
              }}
              onTextAdded={(txt) => {
                setEditorTextPreview(txt);
                pushAddedOverlayItem('Text', 'T', txt, { textValue: txt });
                showToast(`Text Added: ${txt}`);
              }}
              onAiImageAdded={(prompt) => {
                pushAddedOverlayItem('AI Image', '🖼️', prompt, { aiImagePrompt: prompt });
                showToast(`AI Image Added: ${prompt}`);
              }}
              onStickerSelected={(emoji) => {
                setEditorSticker(emoji);
                pushAddedOverlayItem('Sticker', '😀', emoji, { stickerEmoji: emoji });
                showToast(`Sticker Added: ${emoji}`);
              }}
            />
          </div>
        </div>
      )}

      {activePanel !== 'none' && (
        <div className="bg-[#111318] border-t border-white/15 rounded-t-2xl px-4 py-3 max-h-[36vh] overflow-y-auto shrink-0 shadow-2xl">
          <div className="max-w-4xl mx-auto space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActivePanel('none')}
                  aria-label="Back to main toolbar"
                  className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-display font-bold uppercase tracking-wider text-[#00E5B0]">
                  {activePanel === 'trim'
                    ? '✂️ Trim · 19 Tools (Manual + Auto)'
                    : activePanel === 'audio-library'
                    ? '🎵 Audio Library (Music, SFX, Extract, Record, AI)'
                    : activePanel === 'volume'
                    ? '🔊 Volume (Selected Clip Only)'
                    : activePanel.replace(/-/g, ' ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {activePanel === 'trim' && (
              <TrimToolsPanel
                project={project}
                selectedClip={selectedClip}
                captionLang={captionLang}
                setCaptionLang={setCaptionLang}
                captionContext={captionContext}
                setCaptionContext={setCaptionContext}
                aiBusy={aiBusy}
                onGenerateCaptions={handleGenerateCaptions}
                onUpdateProject={onUpdateProject}
                onSplitAtPlayhead={handleSplitAtPlayhead}
                onFreezeAtPlayhead={handleFreezeAtPlayhead}
                onMoveClipOrder={handleMoveClipOrder}
                onSendClipToPip={handleSendClipToPip}
                onToast={showToast}
              />
            )}

            {(activePanel === 'filters' || activePanel === 'adjust') && (
              <FiltersAdjustPanel
                key={activePanel}
                initialTab={activePanel === 'adjust' ? 'adjust' : 'filters'}
                project={project}
                selectedClip={selectedClip}
                onUpdateProject={onUpdateProject}
                onToast={showToast}
              />
            )}

            {(activePanel === 'format' ||
              activePanel === 'background' ||
              activePanel === 'watermark') && (
              <FormatBgWatermarkPanel
                mode={activePanel}
                project={project}
                onUpdateProject={onUpdateProject}
                onToast={showToast}
              />
            )}

            {activePanel === 'audio-library' && (
              <AudioLibraryPanel
                project={project}
                currentTime={currentTime}
                totalDuration={totalDuration}
                onAddAudioClip={(newAudio) => {
                  const audWithTrim: AudioClip = { ...newAudio, trimStart: 0 };
                  onUpdateProject({
                    ...project,
                    updatedAt: Date.now(),
                    audioClips: [...project.audioClips, audWithTrim],
                  });
                  setSelectedTarget({ kind: 'audio', id: audWithTrim.id });
                }}
                onToast={showToast}
              />
            )}

            {activePanel === 'ai-autocut' && (
              <div className="space-y-3 text-xs">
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
                      disabled={autoCutBusy}
                      onClick={() => handleApplySmartAutoCut(lvl.id)}
                      className={`p-2 rounded-xl border text-left cursor-pointer transition-colors ${
                        autoCutLevel === lvl.id && project.autoCutMeta
                          ? 'bg-[#00E5B0]/15 border-[#00E5B0] text-white'
                          : 'bg-black/50 border-white/10 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <p className="font-bold">{lvl.label}</p>
                      <p className="text-[10px] text-zinc-400 truncate">{lvl.desc}</p>
                    </button>
                  ))}
                </div>

                {project.autoCutMeta && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-black/60 border border-white/10 rounded-xl px-3 py-2">
                    <div>
                      <p className="text-[11px] text-zinc-300">
                        {t.autoCut.original} {formatMinutesSeconds(project.autoCutMeta.originalDuration)} →{' '}
                        <span className="text-[#00E5B0] font-bold">
                          {t.autoCut.afterCut} {formatMinutesSeconds(project.autoCutMeta.afterCutDuration)}
                        </span>
                      </p>
                      <p className="text-[11px] font-mono-tabular text-zinc-400">
                        {t.autoCut.cutLabel} {project.autoCutMeta.cutCount} {t.autoCut.parts},{' '}
                        {t.autoCut.keptLabel} {project.autoCutMeta.keptCount} {t.autoCut.parts}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentTime(0);
                          setIsPlaying(true);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white text-black font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-black" />
                        <span>{t.autoCut.previewCut}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRestoreOriginalClips}
                        className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3 text-amber-400" />
                        <span>{t.autoCut.undoRestore}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activePanel === 'ultra-hd' && (
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={project.effects.ultraHd4K}
                    onChange={(e) =>
                      onUpdateProject({
                        ...project,
                        updatedAt: Date.now(),
                        effects: { ...project.effects, ultraHd4K: e.target.checked },
                      })
                    }
                    className="accent-[#00E5B0] w-4 h-4"
                  />
                  <span className="font-semibold">Enable AI Ultra HD to 4K Enhancement</span>
                </label>
                <div className="flex items-center gap-3 flex-1 min-w-[180px]">
                  <span className="text-zinc-400">Clarity</span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={project.effects.ultraHdLevel}
                    onChange={(e) =>
                      onUpdateProject({
                        ...project,
                        updatedAt: Date.now(),
                        effects: {
                          ...project.effects,
                          ultraHd4K: true,
                          ultraHdLevel: Number(e.target.value),
                        },
                      })
                    }
                    className="flex-1 accent-[#00E5B0]"
                  />
                  <span className="font-mono-tabular">{project.effects.ultraHdLevel}%</span>
                </div>
              </div>
            )}

            {activePanel === 'ai-remover' && selectedClip && (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const enabled = !project.effects.aiRemoverEnabled;
                    const nextClips = project.clips.map((c) =>
                      c.id === selectedClip.id && !c.removerBox
                        ? { ...c, removerBox: { x: 0.62, y: 0.14, w: 0.28, h: 0.14 } }
                        : c
                    );
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      clips: nextClips,
                      effects: { ...project.effects, aiRemoverEnabled: enabled },
                    });
                  }}
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer ${
                    project.effects.aiRemoverEnabled ? 'bg-[#00E5B0] text-black' : 'bg-white/10 text-white'
                  }`}
                >
                  {project.effects.aiRemoverEnabled ? 'AI Remover Active' : 'Enable AI Object Remover'}
                </button>
                {selectedClip.removerBox && (
                  <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                    <span className="text-zinc-400">Mask X</span>
                    <input
                      type="range"
                      min={0}
                      max={75}
                      value={Math.round(selectedClip.removerBox.x * 100)}
                      onChange={(e) => {
                        const x = Number(e.target.value) / 100;
                        const nextClips = project.clips.map((c) =>
                          c.id === selectedClip.id && c.removerBox
                            ? { ...c, removerBox: { ...c.removerBox, x } }
                            : c
                        );
                        onUpdateProject({ ...project, updatedAt: Date.now(), clips: nextClips });
                      }}
                      className="flex-1 accent-[#00E5B0]"
                    />
                  </div>
                )}
              </div>
            )}

            {activePanel === 'stabilize' && (
              <div className="flex items-center gap-3 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={project.effects.stabilizeEnabled}
                    onChange={(e) =>
                      onUpdateProject({
                        ...project,
                        updatedAt: Date.now(),
                        effects: { ...project.effects, stabilizeEnabled: e.target.checked },
                      })
                    }
                    className="accent-[#00E5B0] w-4 h-4"
                  />
                  <span>Stabilize Shake</span>
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={project.effects.stabilizeStrength}
                  onChange={(e) =>
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      effects: {
                        ...project.effects,
                        stabilizeEnabled: true,
                        stabilizeStrength: Number(e.target.value),
                      },
                    })
                  }
                  className="flex-1 accent-[#00E5B0]"
                />
                <span className="font-mono-tabular">{project.effects.stabilizeStrength}%</span>
              </div>
            )}

            {activePanel === 'optical-flow' && selectedClip && (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      effects: {
                        ...project.effects,
                        opticalFlowEnabled: !project.effects.opticalFlowEnabled,
                      },
                    })
                  }
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer ${
                    project.effects.opticalFlowEnabled ? 'bg-[#0099FF] text-white' : 'bg-white/10 text-zinc-300'
                  }`}
                >
                  {project.effects.opticalFlowEnabled ? 'Optical Flow 60FPS ON' : 'Enable Optical Flow'}
                </button>
                <div className="flex items-center gap-1.5">
                  {[0.5, 0.75, 1, 1.5, 2].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => {
                        const nextClips = project.clips.map((c) =>
                          c.id === selectedClip.id ? { ...c, speed: sp } : c
                        );
                        onUpdateProject({
                          ...project,
                          updatedAt: Date.now(),
                          clips: nextClips,
                          effects: { ...project.effects, opticalFlowEnabled: true },
                        });
                      }}
                      className={`px-2.5 py-1 rounded-lg font-mono-tabular cursor-pointer ${
                        selectedClip.speed === sp ? 'bg-white text-black font-bold' : 'bg-white/5 text-zinc-300'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activePanel === 'tts' && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={ttsText}
                    onChange={(e) => setTtsText(e.target.value)}
                    placeholder="Enter voiceover script in English, Hindi, or Odia..."
                    className="flex-1 min-w-[200px] h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                  <select
                    value={ttsVoice}
                    onChange={(e) => setTtsVoice(e.target.value as typeof ttsVoice)}
                    className="h-9 px-2.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  >
                    {(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'] as const).map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleGenerateTTS}
                    disabled={aiBusy}
                    className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {aiBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>Add AI Voice</span>
                  </button>
                </div>
                {aiError && <p className="text-xs text-red-400">{aiError}</p>}
              </div>
            )}

            {activePanel === 'script-to-video' && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={scriptPrompt}
                    onChange={(e) => setScriptPrompt(e.target.value)}
                    placeholder="Describe scenes to append (e.g., Odisha beach sunset travel story)..."
                    className="flex-1 min-w-[200px] h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAppendScriptScenes}
                    disabled={aiBusy}
                    className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {aiBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                    <span>{t.workspace.addScene}</span>
                  </button>
                </div>
                {aiError && <p className="text-xs text-red-400">{aiError}</p>}
              </div>
            )}

            {activePanel === 'ai-meme' && (
              <div className="space-y-2.5 text-xs">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={memeTopic}
                    onChange={(e) => setMemeTopic(e.target.value)}
                    placeholder="Meme topic (e.g., Odia friend late to party)..."
                    className="flex-1 min-w-[160px] h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={async () => {
                      setAiBusy(true);
                      setAiError(null);
                      try {
                        const data = await apiPostJson<{ hooks?: string[] }>('/api/ai/thumbnail-hooks', {
                          topic: memeTopic || project.title || 'Funny moment',
                          language,
                        });
                        const list = data.hooks || [];
                        if (list[0]) setMemeTopText(list[0].toUpperCase());
                        if (list[1]) setMemeBottomText(list[1].toUpperCase());
                        showToast('AI Meme caption ready!');
                      } catch (err: unknown) {
                        setAiError(err instanceof Error ? err.message : 'Meme generation error');
                      } finally {
                        setAiBusy(false);
                      }
                    }}
                    className="h-9 px-3 rounded-xl bg-amber-400 text-black font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {aiBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>AI Meme Idea</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={memeTopText}
                    onChange={(e) => setMemeTopText(e.target.value)}
                    placeholder="Top Meme Line"
                    className="h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={memeBottomText}
                    onChange={(e) => setMemeBottomText(e.target.value)}
                    placeholder="Bottom Meme Line"
                    className="h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const combined = `${memeTopText.trim()}\n${memeBottomText.trim()}`.trim();
                    setEditorTextPreview(combined);
                    pushAddedOverlayItem('Text', '😂', memeTopText.trim() || 'Meme', {
                      textValue: combined,
                      duration: Math.min(3.5, Math.max(1.5, totalDuration - currentTime)),
                    });
                    setActivePanel('none');
                    showToast('Meme added onto Timeline!');
                  }}
                  className="w-full h-9 rounded-xl bg-[#00E5B0] text-black font-display font-bold text-xs cursor-pointer"
                >
                  Apply Meme To Video
                </button>
                {aiError && <p className="text-xs text-red-400">{aiError}</p>}
              </div>
            )}

            {activePanel === 'ai-hook' && (
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center gap-2">
                  {(['or', 'hi', 'en'] as AppLanguage[]).map((lg) => (
                    <button
                      key={lg}
                      type="button"
                      onClick={() => setHookLang(lg)}
                      className={`px-2.5 py-1 rounded-lg font-bold uppercase cursor-pointer ${
                        hookLang === lg ? 'bg-[#00E5B0] text-black' : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      {lg === 'or' ? 'Odia' : lg === 'hi' ? 'Hindi' : 'English'}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={async () => {
                      setAiBusy(true);
                      setAiError(null);
                      try {
                        const data = await apiPostJson<{ hooks?: string[] }>('/api/ai/thumbnail-hooks', {
                          topic: project.title || 'Viral 3-second opening hook',
                          language: hookLang,
                        });
                        const hooks = data.hooks || [];
                        setHookSuggestions(hooks);
                        if (hooks[0]) setHookText(hooks[0]);
                      } catch (err: unknown) {
                        setAiError(err instanceof Error ? err.message : 'Hook generation error');
                      } finally {
                        setAiBusy(false);
                      }
                    }}
                    className="ml-auto h-8 px-3 rounded-lg bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    {aiBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>⚡</span>}
                    <span>Generate Viral Hooks</span>
                  </button>
                </div>
                {hookSuggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {hookSuggestions.slice(0, 3).map((hk, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setHookText(hk)}
                        className="px-2.5 py-1 rounded-lg bg-black/60 border border-white/15 text-[11px] text-amber-300 hover:border-[#00E5B0] cursor-pointer text-left"
                      >
                        {hk}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={hookText}
                    onChange={(e) => setHookText(e.target.value)}
                    placeholder="Enter 3-second intro hook..."
                    className="flex-1 h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = hookText.trim() || '⚡ WATCH TILL THE END!';
                      const id = `added_hook_${Date.now()}`;
                      setAddedItems((prev) => [
                        ...prev,
                        {
                          id,
                          type: 'Text',
                          icon: '⚡',
                          label: clean,
                          color: '#00aaff',
                          startTime: 0,
                          duration: Math.min(3.5, Math.max(1.5, totalDuration)),
                          textValue: clean,
                        },
                      ]);
                      setEditorTextPreview(clean);
                      setSelectedTarget({ kind: 'overlay', id });
                      setCurrentTime(0);
                      setActivePanel('none');
                      showToast('3s Intro Hook placed at 0.0s!');
                    }}
                    className="h-9 px-3.5 rounded-xl bg-[#00E5B0] text-black font-display font-bold cursor-pointer shrink-0"
                  >
                    Apply Hook (0-3s)
                  </button>
                </div>
                {aiError && <p className="text-xs text-red-400">{aiError}</p>}
              </div>
            )}

            {activePanel === 'ai-faceswap' && (
              <div className="space-y-2.5 text-xs">
                <input
                  ref={faceSwapFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    const url = URL.createObjectURL(file);
                    setFaceSwapPhotoUrl(url);
                    showToast(`Target face photo loaded: ${file.name}`);
                  }}
                  className="sr-only"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => faceSwapFileInputRef.current?.click()}
                    className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#00E5B0]" />
                    <span>Pick Face Photo (Gallery)</span>
                  </button>
                  <div className="flex items-center gap-2 flex-1">
                    <span className="text-zinc-400 shrink-0">Blend</span>
                    <input
                      type="range"
                      min={30}
                      max={100}
                      value={faceSwapBlend}
                      onChange={(e) => setFaceSwapBlend(Number(e.target.value))}
                      className="flex-1 accent-[#00E5B0]"
                    />
                    <span className="font-mono-tabular">{faceSwapBlend}%</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleUpdatePip((prev) => ({
                      ...prev,
                      url: faceSwapPhotoUrl,
                      name: 'AI Face Swap',
                      kind: 'image',
                      visible: true,
                      applied: true,
                      mask: 'circle',
                      opacity: faceSwapBlend,
                      startSec: 0,
                      endSec: Math.max(3, Math.round(totalDuration)),
                    }));
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      effects: {
                        ...project.effects,
                        aiRetouchEnabled: true,
                        aiRetouchStrength: faceSwapBlend,
                      },
                    });
                    setActivePanel('none');
                    showToast('AI Face Swap overlay applied! Drag circle on video.');
                  }}
                  className="w-full h-9 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-bold cursor-pointer"
                >
                  Apply AI Face Swap To Video
                </button>
              </div>
            )}

            {activePanel === 'ai-clipper' && (
              <div className="space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-zinc-400">Clip Length:</span>
                    {([15, 30, 60] as const).map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setClipperLengthSec(sec)}
                        className={`px-2.5 py-1 rounded-lg font-mono-tabular font-bold cursor-pointer ${
                          clipperLengthSec === sec ? 'bg-[#00E5B0] text-black' : 'bg-white/10 text-zinc-300'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={clipperVertical}
                      onChange={(e) => setClipperVertical(e.target.checked)}
                      className="accent-[#00E5B0]"
                    />
                    <span>Auto 9:16 Vertical</span>
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const base = project.originalClipsBackup?.[0] || project.clips[0];
                    if (!base) return;
                    setUndoStack((s) => [...s.slice(-9), project]);
                    const segDur = Math.min(clipperLengthSec, Math.max(3, base.duration / 2));
                    const clipA: TimelineClip = {
                      ...base,
                      id: `pod_clip_1_${Date.now()}`,
                      title: 'Podcast Highlight #1',
                      duration: Number(segDur.toFixed(2)),
                      trimEnd: Number((base.trimStart + segDur).toFixed(2)),
                    };
                    const clipBStart = Math.min(
                      Math.max(base.trimStart + segDur, base.sourceDuration * 0.45),
                      Math.max(0, base.sourceDuration - segDur)
                    );
                    const clipB: TimelineClip = {
                      ...base,
                      id: `pod_clip_2_${Date.now() + 1}`,
                      title: 'Podcast Highlight #2',
                      trimStart: Number(clipBStart.toFixed(2)),
                      duration: Number(segDur.toFixed(2)),
                      trimEnd: Number((clipBStart + segDur).toFixed(2)),
                    };
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      originalClipsBackup: project.originalClipsBackup || project.clips,
                      aspectRatio: clipperVertical ? '9:16' : project.aspectRatio,
                      clips: [clipA, clipB],
                    });
                    setSelectedClipId(clipA.id);
                    setSelectedTarget({ kind: 'video', id: clipA.id });
                    setCurrentTime(0);
                    setActivePanel('none');
                    showToast(`Extracted 2 Podcast Clips (${clipperVertical ? '9:16' : 'Original'})!`);
                  }}
                  className="w-full h-9 rounded-xl bg-[#00E5B0] text-black font-display font-bold cursor-pointer"
                >
                  ✂️ Extract Viral Podcast Clips
                </button>
              </div>
            )}

            {activePanel === 'ai-broll' && (
              <div className="space-y-2.5 text-xs">
                <input
                  ref={brollFileInputRef}
                  type="file"
                  accept="video/*,image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    const url = URL.createObjectURL(file);
                    const brollClip: TimelineClip = {
                      id: `broll_${Date.now()}`,
                      title: `🎬 B-Roll: ${file.name.replace(/\.[^.]+$/, '')}`,
                      kind: file.type.startsWith('video/') ? 'video' : 'image',
                      src: url,
                      duration: 3,
                      sourceDuration: 10,
                      trimStart: 0,
                      trimEnd: 3,
                      speed: 1,
                      cameraMotion: 'zoom-in',
                      accentHex: '#00bfff',
                      isBRoll: true,
                    };
                    setUndoStack((s) => [...s.slice(-9), project]);
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      clips: [...project.clips, brollClip],
                    });
                    setSelectedClipId(brollClip.id);
                    setActivePanel('none');
                    showToast('B-Roll cutaway clip added to Timeline!');
                  }}
                  className="sr-only"
                />
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={brollPrompt}
                    onChange={(e) => setBrollPrompt(e.target.value)}
                    placeholder="Describe B-Roll cutaway scene..."
                    className="flex-1 min-w-[170px] h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => brollFileInputRef.current?.click()}
                    className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
                  >
                    Gallery B-Roll
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const imgs = [
                      GENERATED_IMAGES.travelVlog,
                      GENERATED_IMAGES.aiStory,
                      GENERATED_IMAGES.viralSales,
                    ];
                    const chosenSrc = imgs[project.clips.length % imgs.length];
                    const brollClip: TimelineClip = {
                      id: `broll_ai_${Date.now()}`,
                      title: `🎬 AI B-Roll`,
                      kind: 'image',
                      src: chosenSrc,
                      duration: 2.5,
                      sourceDuration: 10,
                      trimStart: 0,
                      trimEnd: 2.5,
                      speed: 1,
                      cameraMotion: 'zoom-in',
                      accentHex: '#00E5B0',
                      visualPrompt: brollPrompt,
                      isBRoll: true,
                    };
                    setUndoStack((s) => [...s.slice(-9), project]);
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      clips: [...project.clips, brollClip],
                    });
                    setSelectedClipId(brollClip.id);
                    setSelectedTarget({ kind: 'video', id: brollClip.id });
                    setActivePanel('none');
                    showToast('AI Auto B-Roll inserted cleanly!');
                  }}
                  className="w-full h-9 rounded-xl bg-[#00E5B0] text-black font-display font-bold cursor-pointer"
                >
                  🎬 Auto Insert B-Roll At Playhead
                </button>
              </div>
            )}

            {activePanel === 'ai-tracking' && (
              <div className="space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5 flex-1 min-w-[140px]">
                    <span className="text-zinc-400">Zoom Lock</span>
                    <input
                      type="range"
                      min={100}
                      max={150}
                      value={Math.round((project.effects.aiCameraZoom ?? 1.15) * 100)}
                      onChange={(e) =>
                        onUpdateProject({
                          ...project,
                          updatedAt: Date.now(),
                          effects: {
                            ...project.effects,
                            aiCameraZoom: Number(e.target.value) / 100,
                          },
                        })
                      }
                      className="flex-1 accent-[#00E5B0]"
                    />
                    <span className="font-mono-tabular">{(project.effects.aiCameraZoom ?? 1.15).toFixed(2)}x</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-1 min-w-[140px]">
                    <span className="text-zinc-400">Smooth</span>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={project.effects.aiCameraSmooth ?? 75}
                      onChange={(e) =>
                        onUpdateProject({
                          ...project,
                          updatedAt: Date.now(),
                          effects: {
                            ...project.effects,
                            aiCameraSmooth: Number(e.target.value),
                          },
                        })
                      }
                      className="flex-1 accent-[#00E5B0]"
                    />
                    <span className="font-mono-tabular">{project.effects.aiCameraSmooth ?? 75}%</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2">
                    <span className="text-zinc-400">Target X</span>
                    <input
                      type="range"
                      min={15}
                      max={85}
                      value={trackingX}
                      onChange={(e) => setTrackingX(Number(e.target.value))}
                      className="flex-1 accent-[#00E5B0]"
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <span className="text-zinc-400">Target Y</span>
                    <input
                      type="range"
                      min={15}
                      max={85}
                      value={trackingY}
                      onChange={(e) => setTrackingY(Number(e.target.value))}
                      className="flex-1 accent-[#00E5B0]"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextClips = project.clips.map((c) =>
                      c.id === selectedClipId ? { ...c, cameraMotion: 'zoom-in' as const } : c
                    );
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      clips: nextClips,
                      effects: {
                        ...project.effects,
                        aiCameraZoom: project.effects.aiCameraZoom ?? 1.2,
                        aiCameraSmooth: project.effects.aiCameraSmooth ?? 80,
                        stabilizeEnabled: true,
                      },
                    });
                    setActivePanel('none');
                    showToast('AI Object Tracking Locked On Subject!');
                  }}
                  className="w-full h-9 rounded-xl bg-[#00E5B0] text-black font-display font-bold cursor-pointer"
                >
                  🎯 Lock Object Tracking On Clip
                </button>
              </div>
            )}

            {activePanel === 'ai-greenscreen' && (
              <div className="space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'blur', label: 'Blur BG' },
                      { id: 'studio-dark', label: 'Studio Dark' },
                      { id: 'neon-gradient', label: 'Neon Stage' },
                      { id: 'sunset', label: 'Sunset' },
                      { id: 'solid-black', label: 'Black' },
                    ] as const
                  ).map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() =>
                        onUpdateProject({
                          ...project,
                          updatedAt: Date.now(),
                          effects: {
                            ...project.effects,
                            cutoutMode: 'chroma',
                            aiBackgroundMode: bg.id,
                          },
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                        project.effects.aiBackgroundMode === bg.id && project.effects.cutoutMode === 'chroma'
                          ? 'bg-[#00E5B0] text-black font-bold'
                          : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      {bg.label}
                    </button>
                  ))}
                  {project.effects.cutoutMode === 'chroma' && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject({
                          ...project,
                          updatedAt: Date.now(),
                          effects: {
                            ...project.effects,
                            cutoutMode: 'none',
                            aiBackgroundMode: 'original',
                          },
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-red-500/20 text-red-300 font-semibold cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2">
                    <span className="text-zinc-400">Threshold</span>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={project.effects.cutoutThreshold ?? 55}
                      onChange={(e) =>
                        onUpdateProject({
                          ...project,
                          updatedAt: Date.now(),
                          effects: {
                            ...project.effects,
                            cutoutMode: 'chroma',
                            cutoutThreshold: Number(e.target.value),
                          },
                        })
                      }
                      className="flex-1 accent-[#00E5B0]"
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <span className="text-zinc-400">Feather</span>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      value={project.effects.cutoutFeather ?? 8}
                      onChange={(e) =>
                        onUpdateProject({
                          ...project,
                          updatedAt: Date.now(),
                          effects: {
                            ...project.effects,
                            cutoutMode: 'chroma',
                            cutoutFeather: Number(e.target.value),
                          },
                        })
                      }
                      className="flex-1 accent-[#00E5B0]"
                    />
                  </label>
                </div>
              </div>
            )}
            {activePanel === 'volume' && (() => {
              const targetVideoClip = selectedClip;
              const videoVolPct = targetVideoClip
                ? targetVideoClip.preserveAudio === false
                  ? 0
                  : Math.round(targetVideoClip.volume ?? 100)
                : 100;
              const updateSelectedVideoVol = (nextPct: number) => {
                if (!targetVideoClip) return;
                const clamped = Math.max(0, Math.min(200, Math.round(nextPct)));
                if (clamped > 0) {
                  lastNonZeroClipVolRef.current.set(targetVideoClip.id, clamped);
                }
                onUpdateProject({
                  ...project,
                  updatedAt: Date.now(),
                  clips: project.clips.map((c) =>
                    c.id === targetVideoClip.id
                      ? { ...c, volume: clamped, preserveAudio: clamped > 0 }
                      : c
                  ),
                });
              };
              const toggleMuteSelectedVideo = () => {
                if (!targetVideoClip) return;
                if (videoVolPct > 0) {
                  lastNonZeroClipVolRef.current.set(targetVideoClip.id, videoVolPct);
                  updateSelectedVideoVol(0);
                } else {
                  const restore = lastNonZeroClipVolRef.current.get(targetVideoClip.id) || 100;
                  updateSelectedVideoVol(restore);
                }
              };

              const activeAudioAtPlayhead = project.audioClips.find(
                (a) => currentTime >= a.startTime && currentTime < a.startTime + a.duration
              );
              const targetAudioClip =
                (selectedTarget?.kind === 'audio'
                  ? project.audioClips.find((a) => a.id === selectedTarget.id)
                  : undefined) ||
                project.audioClips.find((a) => a.id === selectedVolumeAudioId) ||
                activeAudioAtPlayhead ||
                project.audioClips[0] ||
                null;
              const audioVolPct = targetAudioClip
                ? Math.round((targetAudioClip.volume ?? 1) * 100)
                : 100;
              const updateSelectedAudioVol = (nextPct: number) => {
                if (!targetAudioClip) return;
                const clampedPct = Math.max(0, Math.min(200, Math.round(nextPct)));
                if (clampedPct > 0) {
                  lastNonZeroAudioVolRef.current.set(targetAudioClip.id, clampedPct);
                }
                onUpdateProject({
                  ...project,
                  updatedAt: Date.now(),
                  audioClips: project.audioClips.map((a) =>
                    a.id === targetAudioClip.id ? { ...a, volume: clampedPct / 100 } : a
                  ),
                });
              };
              const toggleMuteSelectedAudio = () => {
                if (!targetAudioClip) return;
                if (audioVolPct > 0) {
                  lastNonZeroAudioVolRef.current.set(targetAudioClip.id, audioVolPct);
                  updateSelectedAudioVol(0);
                } else {
                  const restore = lastNonZeroAudioVolRef.current.get(targetAudioClip.id) || 100;
                  updateSelectedAudioVol(restore);
                }
              };

              return (
                <div className="space-y-3 text-xs">
                  {/* Video Sound (Selected Video Clip Only) */}
                  {targetVideoClip && (
                    <div className="bg-black/50 border border-white/10 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white truncate">
                          🎬 Video Sound · {targetVideoClip.title}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono-tabular font-bold text-[#00E5B0]">
                            {videoVolPct}%
                          </span>
                          <button
                            type="button"
                            onClick={toggleMuteSelectedVideo}
                            className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 cursor-pointer ${
                              videoVolPct === 0
                                ? 'bg-red-500/25 border border-red-500/50 text-red-200'
                                : 'bg-white/10 hover:bg-white/20 text-white'
                            }`}
                          >
                            {videoVolPct === 0 ? (
                              <VolumeX className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                            <span>{videoVolPct === 0 ? 'Unmute' : 'Mute'}</span>
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-zinc-400 font-mono-tabular">0%</span>
                        <input
                          type="range"
                          min={0}
                          max={200}
                          step={5}
                          value={videoVolPct}
                          onChange={(e) => updateSelectedVideoVol(Number(e.target.value))}
                          className="flex-1 accent-[#00E5B0]"
                        />
                        <span className="text-[10px] text-zinc-400 font-mono-tabular">200%</span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-zinc-400">
                        <span>Applies to selected video clip only</span>
                        <button
                          type="button"
                          onClick={() => updateSelectedVideoVol(100)}
                          className="text-[#00E5B0] hover:underline cursor-pointer"
                        >
                          Reset 100%
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Music / Commentary Volume (Selected Audio Clip Only) */}
                  <div className="bg-black/50 border border-white/10 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white truncate">
                        🎙️🎵 Music / Commentary
                        {targetAudioClip ? ` · ${targetAudioClip.title}` : ''}
                      </span>
                      {targetAudioClip && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono-tabular font-bold text-[#00bfff]">
                            {audioVolPct}%
                          </span>
                          <button
                            type="button"
                            onClick={toggleMuteSelectedAudio}
                            className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 cursor-pointer ${
                              audioVolPct === 0
                                ? 'bg-red-500/25 border border-red-500/50 text-red-200'
                                : 'bg-white/10 hover:bg-white/20 text-white'
                            }`}
                          >
                            {audioVolPct === 0 ? (
                              <VolumeX className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                            <span>{audioVolPct === 0 ? 'Unmute' : 'Mute'}</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {project.audioClips.length > 1 && (
                      <div className="flex flex-wrap gap-1.5">
                        {project.audioClips.map((aud) => (
                          <button
                            key={aud.id}
                            type="button"
                            onClick={() => {
                              setSelectedVolumeAudioId(aud.id);
                              setSelectedTarget({ kind: 'audio', id: aud.id });
                            }}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold cursor-pointer ${
                              targetAudioClip?.id === aud.id
                                ? 'bg-[#00bfff] text-black'
                                : 'bg-white/10 text-zinc-300'
                            }`}
                          >
                            {aud.title}
                          </button>
                        ))}
                      </div>
                    )}

                    {targetAudioClip ? (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-zinc-400 font-mono-tabular">0%</span>
                          <input
                            type="range"
                            min={0}
                            max={200}
                            step={5}
                            value={audioVolPct}
                            onChange={(e) => updateSelectedAudioVol(Number(e.target.value))}
                            className="flex-1 accent-[#00bfff]"
                          />
                          <span className="text-[10px] text-zinc-400 font-mono-tabular">200%</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-zinc-400">
                          <span>Applies to selected music / commentary clip only</span>
                          <button
                            type="button"
                            onClick={() => updateSelectedAudioVol(100)}
                            className="text-[#00bfff] hover:underline cursor-pointer"
                          >
                            Reset 100%
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-[11px] text-zinc-400">
                        No Music or AI Commentary added yet. Add Audio or Commentary to adjust its volume separately.
                      </p>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* BOTTOM TOOLBAR - ONLY ONE SINGLE HORIZONTAL SCROLL LINE BELOW TIMELINE */}
      {!activeCommonTool && activePanel === 'none' && (
        <footer className="bg-[#0a0a0a] border-t border-white/10 shrink-0">
          <div
            style={{ WebkitOverflowScrolling: 'touch' }}
            className="w-full flex flex-row flex-nowrap items-start gap-2 overflow-x-auto overflow-y-hidden no-scrollbar touch-pan-x overscroll-x-contain px-2.5 py-2 max-w-6xl mx-auto"
          >
            {[
              {
                id: 'commentary',
                label: 'Commentary',
                icon: <span className="text-[19px] leading-none">🎙️</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('none');
                  setShowCommentaryModal(true);
                },
                active: showCommentaryModal,
              },
              {
                id: 'meme',
                label: 'Meme',
                icon: <span className="text-[19px] leading-none">😂</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('ai-meme');
                },
                active: false,
              },
              {
                id: 'hook',
                label: 'Hook',
                icon: <span className="text-[19px] leading-none">⚡</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('ai-hook');
                },
                active: false,
              },
              {
                id: 'faceswap',
                label: 'FaceSwap',
                icon: <span className="text-[19px] leading-none">😀</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('ai-faceswap');
                },
                active: Boolean(project.effects.aiRetouchEnabled && pipState.url && pipState.visible),
              },
              {
                id: 'clipper',
                label: 'Clipper',
                icon: <span className="text-[19px] leading-none">✂️</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('ai-clipper');
                },
                active: false,
              },
              {
                id: 'broll',
                label: 'B-Roll',
                icon: <span className="text-[19px] leading-none">🎬</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('ai-broll');
                },
                active: project.clips.some((c) => c.isBRoll),
              },
              {
                id: 'tracking',
                label: 'Tracking',
                icon: <span className="text-[19px] leading-none">🎯</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('ai-tracking');
                },
                active: (project.effects.aiCameraZoom ?? 1) > 1.02,
              },
              {
                id: 'greenscreen',
                label: 'Green Screen',
                icon: <span className="text-[19px] leading-none">🟩</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('ai-greenscreen');
                },
                active: project.effects.cutoutMode === 'chroma',
              },
              {
                id: 'split',
                label: 'Split',
                icon: <Scissors className="w-5 h-5" />,
                onClick: handleUniversalSplit,
                active: Boolean(selectedTarget),
              },
              {
                id: 'volume',
                label: 'Volume',
                icon:
                  (selectedClip?.volume ?? 100) === 0 || selectedClip?.preserveAudio === false ? (
                    <VolumeX className="w-5 h-5" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  ),
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('volume');
                },
                active:
                  (hasTappedClip &&
                    (selectedTarget?.kind === 'video' || selectedTarget?.kind === 'audio')) ||
                  (selectedClip?.volume ?? 100) !== 100,
              },
              {
                id: 'delete',
                label: 'Delete',
                icon: <Trash2 className="w-5 h-5" />,
                onClick: handleUniversalDeleteSelected,
                active: false,
              },
              {
                id: 'trim',
                label: 'Trim',
                icon: <span className="text-[19px] leading-none">✂️</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('trim');
                },
                active: false,
              },
              {
                id: 'audio',
                label: 'Audio',
                icon: <span className="text-[19px] leading-none">🎵</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('audio-library');
                },
                active: project.audioClips.length > 0,
              },
              {
                id: 'text',
                label: 'Text',
                icon: <span className="text-[19px] leading-none font-bold">T</span>,
                onClick: () => handleOpenAddPopup('Text', 'T'),
                active: Boolean(editorTextPreview),
              },
              {
                id: 'aiimage',
                label: 'AI Image',
                icon: <span className="text-[19px] leading-none">🖼️</span>,
                onClick: () => {
                  setActivePanel('none');
                  setActiveCommonTool('aiimage');
                },
                active: false,
              },
              {
                id: 'sticker',
                label: 'Sticker',
                icon: <span className="text-[19px] leading-none">😀</span>,
                onClick: () => {
                  setActivePanel('none');
                  setActiveCommonTool((prev) => (prev === 'sticker' ? null : 'sticker'));
                },
                active: hasTimedStickerClips || Boolean(editorSticker),
              },
              {
                id: 'pip',
                label: 'PIP',
                icon: <span className="text-[19px] leading-none">📺</span>,
                onClick: () => {
                  setActivePanel('none');
                  setActiveCommonTool('pip');
                },
                active: Boolean(pipState.url && pipState.visible),
              },
              {
                id: 'effect',
                label: 'Effect',
                icon: <span className="text-[19px] leading-none">✨</span>,
                onClick: () => {
                  const selectedEffectOverlayId =
                    selectedTarget?.kind === 'overlay' &&
                    addedItems.some((x) => x.id === selectedTarget.id && x.type === 'Effect')
                      ? selectedTarget.id
                      : undefined;
                  handleOpenEffectsBrowser(selectedEffectOverlayId);
                },
                active: Boolean(project.effects.customEffectId || hasTimedEffectClips),
              },
              {
                id: 'filters',
                label: 'Filters',
                icon: <span className="text-[19px] leading-none">🎨</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('filters');
                },
                active: Boolean(project.effects.proFilterId),
              },
              {
                id: 'adjust',
                label: 'Adjust',
                icon: <SlidersHorizontal className="w-5 h-5" />,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('adjust');
                },
                active: Boolean(
                  project.effects.adjustExposure ||
                    project.effects.adjustContrast ||
                    project.effects.adjustBrightness ||
                    project.effects.adjustSaturation ||
                    project.effects.adjustSharpness ||
                    project.effects.adjustVignette
                ),
              },
              {
                id: 'format',
                label: 'Format',
                icon: <Maximize2 className="w-5 h-5" />,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('format');
                },
                active: project.aspectRatio !== 'original',
              },
              {
                id: 'export',
                label: 'Export',
                icon: <Download className="w-5 h-5" />,
                onClick: () => {
                  setActiveCommonTool(null);
                  setShowExportModal(true);
                },
                active: false,
              },
              {
                id: 'background',
                label: 'Background',
                icon: <ImageIcon className="w-5 h-5" />,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('background');
                },
                active: Boolean(project.effects.bgMode && project.effects.bgMode !== 'none'),
              },
              {
                id: 'watermark',
                label: 'Watermark',
                icon: <span className="text-sm font-extrabold leading-none">©</span>,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('watermark');
                },
                active: Boolean(project.effects.customWatermarkEnabled),
              },
              {
                id: 'merge',
                label: t.workspace.merge,
                icon: <Merge className="w-5 h-5" />,
                onClick: handleMergeWithNext,
                active: false,
              },
              {
                id: 'ai-autocut',
                label: t.tools['ai-auto-cut'],
                icon: <Film className="w-5 h-5" />,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('ai-autocut');
                },
                active: false,
              },
              {
                id: 'tts',
                label: t.tools['text-to-speech'],
                icon: <Volume2 className="w-5 h-5" />,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('tts');
                },
                active: false,
              },
              {
                id: 'ultra-hd',
                label: '4K HD',
                icon: <Sparkles className="w-5 h-5" />,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('ultra-hd');
                },
                active: project.effects.ultraHd4K,
              },
              {
                id: 'ai-remover',
                label: t.tools['ai-remover'],
                icon: <Eraser className="w-5 h-5" />,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('ai-remover');
                },
                active: project.effects.aiRemoverEnabled,
              },
              {
                id: 'stabilize',
                label: t.tools.stabilize,
                icon: <Activity className="w-5 h-5" />,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('stabilize');
                },
                active: project.effects.stabilizeEnabled,
              },
              {
                id: 'optical-flow',
                label: t.tools['optical-flow'],
                icon: <Waves className="w-5 h-5" />,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('optical-flow');
                },
                active: project.effects.opticalFlowEnabled,
              },
              {
                id: 'script-to-video',
                label: t.tools['script-to-video'],
                icon: <FileText className="w-5 h-5" />,
                onClick: () => {
                  setActiveCommonTool(null);
                  setActivePanel('script-to-video');
                },
                active: false,
              },
            ].map((btn) => (
              <button
                key={btn.id}
                ref={btn.id === 'volume' ? volumeBtnRef : undefined}
                type="button"
                onClick={btn.onClick}
                className="w-[68px] flex-none flex flex-col items-center justify-start gap-1 cursor-pointer select-none group"
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                    btn.active
                      ? 'bg-[#00E5B0]/20 text-[#00E5B0] border border-[#00E5B0]'
                      : 'bg-[#222222] text-white group-hover:bg-[#2c2c2c]'
                  }`}
                >
                  {btn.icon}
                </div>
                <span className="w-full text-[11px] leading-tight font-medium text-white text-center whitespace-nowrap overflow-hidden text-ellipsis block">
                  {btn.label}
                </span>
              </button>
            ))}
          </div>
        </footer>
      )}

      {/* EXPORT MODAL: 1080p 30FPS / 60FPS, video/mp4, Video Preview BEFORE Save (.mp4) */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#121418] border border-white/15 p-5 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-display font-bold">{t.workspace.exportBtn} MP4 Video</h2>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-400 block">Resolution</label>
              <div className="grid grid-cols-3 gap-2">
                {(['720p', '1080p', '4k'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setExportRes(r)}
                    className={`py-2.5 rounded-xl text-xs font-mono-tabular font-bold uppercase border cursor-pointer ${
                      exportRes === r
                        ? 'bg-white text-black border-white'
                        : 'bg-black/50 text-zinc-300 border-white/10'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-400 block">Frame Rate</label>
              <div className="grid grid-cols-2 gap-2">
                {([30, 60] as const).map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => setExportFps(fps)}
                    className={`py-2.5 rounded-xl text-xs font-mono-tabular font-bold border cursor-pointer ${
                      exportFps === fps
                        ? 'bg-[#00E5B0]/15 text-[#00E5B0] border-[#00E5B0]'
                        : 'bg-black/50 text-zinc-300 border-white/10'
                    }`}
                  >
                    {fps} FPS
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs bg-black/50 border border-white/10 rounded-xl px-3 py-2">
              <span className="text-zinc-400">Output Ratio & Duration</span>
              <span className="font-mono-tabular font-semibold text-[#00E5B0]">
                {currentAspectRatio === 'original' ? 'Original' : currentAspectRatio} ·{' '}
                {exportPreviewDims.w}×{exportPreviewDims.h} · {formatMinutesSeconds(keptDurationSec)}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-black/50 border border-white/10">
              <div className="min-w-0 pr-2">
                <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <span>{t.workspace.noWatermark}</span>
                  {!isPro && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-black text-[9px] font-extrabold">
                      PRO
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-zinc-400">
                  {isPro
                    ? 'MP4 faststart + Audio Track · Full 30 Min support'
                    : `${t.pro.freePlan}: ${freeExportsRemaining}/3 left · ${t.pro.freeWatermark}`}
                </p>
              </div>
              {isPro ? (
                <button
                  type="button"
                  onClick={() => setExportNoWatermark(!exportNoWatermark)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                    exportNoWatermark ? 'bg-[#00E5B0]' : 'bg-zinc-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-black transition-transform ${
                      exportNoWatermark ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenProModal()}
                  className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 text-black text-[11px] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Crown className="w-3 h-3 fill-black" />
                  <span>{t.pro.topBtn}</span>
                </button>
              )}
            </div>

            {/* Progress Bar: Exporting 0% to 100% - Please Wait */}
            {isExporting && (
              <div className="space-y-1.5 p-3 rounded-xl bg-black/60 border border-[#00E5B0]/30">
                <div className="flex justify-between text-xs font-mono-tabular">
                  <span className="text-zinc-200 font-semibold">
                    {t.autoCut.exportingProgress} {exportProgress}% - {t.autoCut.pleaseWait}
                  </span>
                  <span className="text-[#00E5B0] font-bold">{exportProgress}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    style={{ width: `${exportProgress}%` }}
                    className="h-full bg-gradient-to-r from-[#00E5B0] to-[#0099FF] transition-all duration-150"
                  />
                </div>
              </div>
            )}

            {/* Verification / Auto-Retry Error Banner */}
            {exportError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 flex items-center gap-2.5 text-xs text-red-200"
              >
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{exportError}</span>
              </div>
            )}

            {/* Verified Video Preview + Metadata BEFORE Save */}
            {exportResult && !isExporting && exportProgress === 100 && (
              <div className="space-y-2.5 p-3 rounded-2xl bg-black/70 border border-[#00E5B0]/40">
                <div className="flex items-center justify-between gap-2 text-xs text-[#00E5B0] font-semibold">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Check className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t.autoCut.previewBeforeSave}</span>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-white shrink-0">
                    {formatMinutesSeconds(exportResult.verifiedDuration)} · {formatSizeMb(exportResult.sizeBytes)}
                  </span>
                </div>

                <video
                  src={exportResult.blobUrl}
                  poster={exportResult.thumbnailUrl || undefined}
                  controls
                  playsInline
                  className="w-full rounded-xl max-h-52 bg-black object-contain"
                />

                {/* 2-second frame Gallery Thumbnail & Verified Duration Badge */}
                <div className="flex items-center gap-2.5 bg-white/5 rounded-xl p-2 border border-white/10">
                  {exportResult.thumbnailUrl ? (
                    <img
                      src={exportResult.thumbnailUrl}
                      alt="2s Gallery Thumbnail"
                      className="w-14 h-10 rounded-lg object-cover border border-white/15 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-10 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0">
                      <ImageIcon className="w-4 h-4 text-zinc-500" />
                    </div>
                  )}
                  <div className="min-w-0 text-[11px] font-mono-tabular">
                    <p className="text-white font-semibold truncate">
                      MP4 Faststart · {formatMinutesSeconds(exportResult.verifiedDuration)} /{' '}
                      {formatMinutesSeconds(originalDurationSec)} {t.autoCut.original}
                    </p>
                    <p className="text-zinc-400">
                      {t.autoCut.cutLabel} {formatMinutesSeconds(cutDurationSec)}, {t.autoCut.keptLabel}{' '}
                      {formatMinutesSeconds(exportResult.verifiedDuration)} · {formatSizeMb(exportResult.sizeBytes)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Saved Successfully Summary Banner */}
            {savedSummary && (
              <div className="p-3 rounded-xl bg-[#00E5B0]/15 border border-[#00E5B0]/50 space-y-0.5 text-xs">
                <p className="font-bold text-[#00E5B0] flex items-center gap-1.5">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{savedSummary.savedLabel}</span>
                </p>
                <p className="text-zinc-200 font-mono-tabular pl-5">{savedSummary.cutKeptLabel}</p>
              </div>
            )}

            {/* Save to Gallery + Save to File Buttons (DISABLED until export is 100% complete) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSaveTarget('gallery')}
                disabled={isExporting || exportProgress < 100 || !exportResult || isVerifyingDownload}
                className="h-11 rounded-xl bg-white text-black font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isVerifyingDownload ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{t.autoCut.saveToGallery}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSaveTarget('file')}
                disabled={isExporting || exportProgress < 100 || !exportResult || isVerifyingDownload}
                className="h-11 rounded-xl bg-[#1C2029] hover:bg-[#252A36] border border-white/15 text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <FolderDown className="w-4 h-4 text-[#00E5B0]" />
                <span>{t.autoCut.saveToFile}</span>
              </button>
            </div>

            {/* Share to YouTube / Instagram / WhatsApp */}
            {exportResult && !isExporting && exportProgress === 100 && (
              <button
                type="button"
                onClick={() =>
                  onShareVideo({
                    title: project.title,
                    durationSec: exportResult.verifiedDuration,
                    downloadUrl: exportResult.blobUrl,
                    blob: exportResult.blob,
                    thumbnailUrl: exportResult.thumbnailUrl,
                  })
                }
                className="w-full h-11 rounded-xl bg-[#181B22] hover:bg-[#20242D] border border-[#00E5B0]/40 text-[#00E5B0] font-display font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>
                  {t.projects.shareTo}: {t.projects.youtube} · {t.projects.instagram} · {t.projects.whatsapp}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleRunExport(0)}
              disabled={isExporting || isVerifyingDownload}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {t.autoCut.exportingProgress} {exportProgress}% - {t.autoCut.pleaseWait}
                  </span>
                </>
              ) : (
                <>
                  <Film className="w-4 h-4" />
                  <span>{exportResult ? 'Re-Export Full MP4 Video' : 'Render & Verify Full MP4'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
      {showCommentaryModal && (
        <VideoToScriptModal
          onClose={() => setShowCommentaryModal(false)}
          initialVideoUrl={
            selectedClip?.kind === 'video' && selectedClip.src ? selectedClip.src : ''
          }
          initialVideoName={
            selectedClip?.kind === 'video' ? selectedClip.title : project.title
          }
          initialVideoDurationSec={
            selectedClip?.kind === 'video' ? selectedClip.duration : totalDuration
          }
          onApplyToEditor={(audioUrl, title, durSec) => {
            const audioId = `aud_commentary_${Date.now()}`;
            const newAudio: AudioClip = {
              id: audioId,
              title,
              kind: 'tts',
              audioUrl,
              startTime: 0,
              duration: Math.max(2, Math.min(totalDuration || durSec, durSec)),
              trimStart: 0,
              volume: 1,
            };
            onUpdateProject({
              ...project,
              updatedAt: Date.now(),
              audioClips: [...project.audioClips, newAudio],
            });
            setSelectedTarget({ kind: 'audio', id: audioId });
            setShowCommentaryModal(false);
            showToast('AI Live Commentary Voice added to Audio Track!');
          }}
        />
      )}
    </div>
  );
};
