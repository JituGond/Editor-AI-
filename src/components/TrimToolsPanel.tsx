import React, { useState } from 'react';
import {
  AppLanguage,
  CameraMotion,
  ClipAnimationType,
  ProjectDraft,
  TimelineClip,
  TrimFilterPreset,
  VideoEffects,
} from '../types/editor';
import {
  Captions,
  Loader2,
  RotateCw,
  Scissors,
  Sparkles,
  Volume2,
  Wand2,
} from 'lucide-react';

export type TrimFeatureId =
  | 'animation'
  | 'volume'
  | 'ai-retouch'
  | 'ai-audio'
  | 'ai-captions'
  | 'ai-camera'
  | 'cutout'
  | 'edit'
  | 'mask'
  | 'retouch'
  | 'ai-background'
  | 'smart-mask'
  | 'opacity'
  | 'noise-reduction'
  | 'freeze'
  | 'reverse'
  | 'filters'
  | 'adjust'
  | 'track-switching';

interface TrimFeatureMeta {
  id: TrimFeatureId;
  num: number;
  label: string;
  icon: string;
}

export const TRIM_19_FEATURES: TrimFeatureMeta[] = [
  { id: 'animation', num: 1, label: 'Animation', icon: '✨' },
  { id: 'volume', num: 2, label: 'Volume', icon: '🔊' },
  { id: 'ai-retouch', num: 3, label: 'AI Retouch', icon: '🪄' },
  { id: 'ai-audio', num: 4, label: 'AI Audio', icon: '🎧' },
  { id: 'ai-captions', num: 5, label: 'AI Captions', icon: '💬' },
  { id: 'ai-camera', num: 6, label: 'AI Camera', icon: '📷' },
  { id: 'cutout', num: 7, label: 'Cutout', icon: '✂️' },
  { id: 'edit', num: 8, label: 'Edit', icon: '🎛️' },
  { id: 'mask', num: 9, label: 'Mask', icon: '🎭' },
  { id: 'retouch', num: 10, label: 'Retouch', icon: '💆' },
  { id: 'ai-background', num: 11, label: 'AI Background', icon: '🖼️' },
  { id: 'smart-mask', num: 12, label: 'Smart Mask', icon: '🎯' },
  { id: 'opacity', num: 13, label: 'Opacity', icon: '💧' },
  { id: 'noise-reduction', num: 14, label: 'Noise Reduction', icon: '🔇' },
  { id: 'freeze', num: 15, label: 'Freeze', icon: '❄️' },
  { id: 'reverse', num: 16, label: 'Reverse', icon: '⏪' },
  { id: 'filters', num: 17, label: 'Filters', icon: '🎞️' },
  { id: 'adjust', num: 18, label: 'Adjust', icon: '☀️' },
  { id: 'track-switching', num: 19, label: 'Track Switching', icon: '🔀' },
];

interface TrimToolsPanelProps {
  project: ProjectDraft;
  selectedClip: TimelineClip | null;
  captionLang: AppLanguage;
  setCaptionLang: (lang: AppLanguage) => void;
  captionContext: string;
  setCaptionContext: (txt: string) => void;
  aiBusy: boolean;
  onGenerateCaptions: (mode?: 'manual' | 'auto') => void;
  onUpdateProject: (updated: ProjectDraft) => void;
  onSplitAtPlayhead: () => void;
  onFreezeAtPlayhead: (freezeSec: number) => void;
  onMoveClipOrder: (direction: 'left' | 'right' | 'swap-main') => void;
  onSendClipToPip: () => void;
  onToast: (msg: string) => void;
}

export const TrimToolsPanel: React.FC<TrimToolsPanelProps> = ({
  project,
  selectedClip,
  captionLang,
  setCaptionLang,
  captionContext,
  setCaptionContext,
  aiBusy,
  onGenerateCaptions,
  onUpdateProject,
  onSplitAtPlayhead,
  onFreezeAtPlayhead,
  onMoveClipOrder,
  onSendClipToPip,
  onToast,
}) => {
  const [selectedFeature, setSelectedFeature] = useState<TrimFeatureId>('animation');
  const [freezeDuration, setFreezeDuration] = useState<number>(2.0);

  const modes = project.effects.trimFeatureModes || {};
  const activeMode: 'manual' | 'auto' = modes[selectedFeature] || 'manual';

  const patchClip = (patch: Partial<TimelineClip>, mode?: 'manual' | 'auto') => {
    if (!selectedClip) return;
    const nextClips = project.clips.map((c) => (c.id === selectedClip.id ? { ...c, ...patch } : c));
    onUpdateProject({
      ...project,
      updatedAt: Date.now(),
      clips: nextClips,
      effects: mode
        ? {
            ...project.effects,
            trimFeatureModes: { ...(project.effects.trimFeatureModes || {}), [selectedFeature]: mode },
          }
        : project.effects,
    });
  };

  const patchEffects = (patch: Partial<VideoEffects>, mode?: 'manual' | 'auto') => {
    onUpdateProject({
      ...project,
      updatedAt: Date.now(),
      effects: {
        ...project.effects,
        ...patch,
        trimFeatureModes: mode
          ? { ...(project.effects.trimFeatureModes || {}), [selectedFeature]: mode }
          : project.effects.trimFeatureModes,
      },
    });
  };

  const setFeatureMode = (mode: 'manual' | 'auto') => {
    if (mode === 'manual') {
      patchEffects({}, 'manual');
      return;
    }

    // AUTO - Auto Apply Best Setting for each of the 19 features
    switch (selectedFeature) {
      case 'animation':
        patchClip({ animation: 'zoom-in', animationDuration: 1.2 }, 'auto');
        onToast('Animation Auto: Applied Smooth Zoom In (1.2s)');
        break;
      case 'volume':
        if (selectedClip) {
          const nextClips = project.clips.map((c) =>
            c.id === selectedClip.id ? { ...c, volume: 85 } : c
          );
          const nextAudio = project.audioClips.map((a) => ({
            ...a,
            volume: a.kind === 'bgm' ? 0.3 : 0.85,
          }));
          onUpdateProject({
            ...project,
            updatedAt: Date.now(),
            clips: nextClips,
            audioClips: nextAudio,
            effects: {
              ...project.effects,
              trimFeatureModes: { ...(project.effects.trimFeatureModes || {}), volume: 'auto' },
            },
          });
        }
        onToast('Volume Auto: Auto Set To 85%');
        break;
      case 'ai-retouch':
        patchEffects(
          {
            aiRetouchEnabled: true,
            aiRetouchStrength: 60,
            retouchEnabled: true,
            retouchSmooth: 55,
            retouchGlow: 45,
          },
          'auto'
        );
        onToast('AI Retouch Auto: Applied Clean Studio Portrait (60%)');
        break;
      case 'ai-audio':
        onUpdateProject({
          ...project,
          updatedAt: Date.now(),
          audioClips: project.audioClips.map((a) =>
            a.kind === 'bgm' ? { ...a, volume: 0.22 } : a
          ),
          effects: {
            ...project.effects,
            aiAudioClarity: 80,
            aiAudioBass: 35,
            aiAudioAutoDuck: true,
            trimFeatureModes: { ...(project.effects.trimFeatureModes || {}), 'ai-audio': 'auto' },
          },
        });
        onToast('AI Audio Auto: Voice Clarity 80% + Auto-Duck BGM');
        break;
      case 'ai-captions':
        patchEffects({}, 'auto');
        onGenerateCaptions('auto');
        break;
      case 'ai-camera':
        if (selectedClip) {
          const nextClips = project.clips.map((c) =>
            c.id === selectedClip.id ? { ...c, cameraMotion: 'zoom-in' as CameraMotion } : c
          );
          onUpdateProject({
            ...project,
            updatedAt: Date.now(),
            clips: nextClips,
            effects: {
              ...project.effects,
              stabilizeEnabled: true,
              stabilizeStrength: 75,
              aiCameraZoom: 1.12,
              aiCameraSmooth: 85,
              trimFeatureModes: { ...(project.effects.trimFeatureModes || {}), 'ai-camera': 'auto' },
            },
          });
        }
        onToast('AI Camera Auto: Smart Subject Track (1.12x)');
        break;
      case 'cutout':
        patchEffects(
          { cutoutMode: 'person', cutoutFeather: 8, cutoutThreshold: 65 },
          'auto'
        );
        onToast('Cutout Auto: Portrait Cutout Applied');
        break;
      case 'edit':
        if (selectedClip) {
          const autoDur = Math.max(0.8, Number((selectedClip.duration * 0.92).toFixed(1)));
          patchClip(
            {
              duration: autoDur,
              trimEnd: selectedClip.trimStart + autoDur,
              speed: 1.05,
              rotate: 0,
              flipX: false,
            },
            'auto'
          );
        }
        onToast('Edit Auto: Tight Cut + 1.05x Crisp Pacing');
        break;
      case 'mask':
        patchEffects(
          { maskShape: 'rectangle', maskSize: 88, maskFeather: 16, maskInvert: false },
          'auto'
        );
        onToast('Mask Auto: Cinematic Frame Mask (88%)');
        break;
      case 'retouch':
        patchEffects(
          { retouchEnabled: true, retouchSmooth: 45, retouchGlow: 35 },
          'auto'
        );
        onToast('Retouch Auto: Smooth 45% + Glow 35%');
        break;
      case 'ai-background':
        patchEffects({ aiBackgroundMode: 'blur', aiBackgroundBlur: 18 }, 'auto');
        onToast('AI Background Auto: DSLR Portrait Blur (18px)');
        break;
      case 'smart-mask':
        patchEffects(
          { smartMaskTarget: 'subject', smartMaskStrength: 75, smartMaskFeather: 18 },
          'auto'
        );
        onToast('Smart Mask Auto: AI Subject Spotlight (75%)');
        break;
      case 'opacity':
        patchClip({ opacity: 100 }, 'auto');
        onToast('Opacity Auto: Crisp 100%');
        break;
      case 'noise-reduction':
        patchEffects(
          { noiseReductionEnabled: true, noiseReductionLevel: 75, noiseHissFilter: 'medium' },
          'auto'
        );
        onToast('Noise Reduction Auto: Clean Voice (75% Medium)');
        break;
      case 'freeze':
        patchEffects({}, 'auto');
        onFreezeAtPlayhead(2.0);
        break;
      case 'reverse':
        patchClip({ reversed: true, speed: 1 }, 'auto');
        onToast('Reverse Auto: Smooth Backward Playback ON');
        break;
      case 'filters':
        patchEffects({ filterPreset: 'cinematic', filterIntensity: 85 }, 'auto');
        onToast('Filters Auto: Auto Applied Cinematic (85%)');
        break;
      case 'adjust':
        patchEffects(
          {
            adjustBrightness: 8,
            adjustContrast: 14,
            adjustSaturation: 12,
            adjustExposure: 5,
            adjustTemp: 4,
            adjustSharpness: 35,
          },
          'auto'
        );
        onToast('Adjust Auto: Studio Color Balance Applied');
        break;
      case 'track-switching':
        patchEffects({}, 'auto');
        onMoveClipOrder('swap-main');
        break;
    }
  };

  const currentMeta = TRIM_19_FEATURES.find((f) => f.id === selectedFeature) || TRIM_19_FEATURES[0];
  const clipVolume = selectedClip?.volume ?? 100;
  const clipOpacity = selectedClip?.opacity ?? 100;

  return (
    <div className="space-y-3 text-xs">
      {/* ALL 19 FEATURES STRIP - SHOWN ONLY INSIDE TRIM */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {TRIM_19_FEATURES.map((feat) => {
          const isSelected = feat.id === selectedFeature;
          const featMode = modes[feat.id];
          return (
            <button
              key={feat.id}
              type="button"
              onClick={() => setSelectedFeature(feat.id)}
              className={`px-2.5 py-2 rounded-xl flex items-center gap-1.5 shrink-0 cursor-pointer border transition-colors ${
                isSelected
                  ? 'bg-[#00ff88] text-black border-[#00ff88] font-bold'
                  : 'bg-[#1a1d24] text-zinc-200 border-white/10 hover:border-white/25'
              }`}
            >
              <span className="text-sm leading-none">{feat.icon}</span>
              <span className="text-[11px] whitespace-nowrap">
                {feat.num}. {feat.label}
              </span>
              {featMode && (
                <span
                  className={`px-1 py-0.5 rounded text-[9px] uppercase font-extrabold ${
                    isSelected
                      ? 'bg-black/20 text-black'
                      : featMode === 'auto'
                      ? 'bg-[#00E5B0]/20 text-[#00E5B0]'
                      : 'bg-white/10 text-zinc-300'
                  }`}
                >
                  {featMode === 'auto' ? 'A' : 'M'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ACTIVE FEATURE CARD: ALWAYS HAS 2 OPTIONS (MANUAL + AUTO) */}
      <div className="rounded-2xl bg-[#0d0f14] border border-white/10 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-base">{currentMeta.icon}</span>
            <span className="font-display font-bold text-white text-sm">
              {currentMeta.num}. {currentMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-black/70 p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setFeatureMode('manual')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                activeMode === 'manual'
                  ? 'bg-white text-black'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Manual
            </button>
            <button
              type="button"
              onClick={() => setFeatureMode('auto')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                activeMode === 'auto'
                  ? 'bg-gradient-to-r from-[#00ff88] to-[#00bfff] text-black'
                  : 'text-[#00ff88] hover:bg-[#00ff88]/10'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Auto</span>
            </button>
          </div>
        </div>

        {/* 1. ANIMATION */}
        {selectedFeature === 'animation' && selectedClip && (
          <div className="space-y-2.5">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Auto Applied: {selectedClip.animation || 'zoom-in'} ({(selectedClip.animationDuration ?? 1.2).toFixed(1)}s)
                </span>
                <button
                  type="button"
                  onClick={() => setFeatureMode('auto')}
                  className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] cursor-pointer"
                >
                  Re-Apply Auto
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      'none',
                      'fade-in',
                      'zoom-in',
                      'zoom-out',
                      'slide-left',
                      'slide-right',
                      'bounce',
                      'pulse',
                    ] as ClipAnimationType[]
                  ).map((anim) => (
                    <button
                      key={anim}
                      type="button"
                      onClick={() => patchClip({ animation: anim }, 'manual')}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        (selectedClip.animation || 'none') === anim
                          ? 'bg-white text-black'
                          : 'bg-white/5 text-zinc-300'
                      }`}
                    >
                      {anim}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-zinc-400 w-24">Duration</span>
                  <input
                    type="range"
                    min={0.2}
                    max={3.0}
                    step={0.1}
                    value={selectedClip.animationDuration ?? 1.0}
                    onChange={(e) =>
                      patchClip({ animationDuration: Number(e.target.value) }, 'manual')
                    }
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-10 text-right">
                    {(selectedClip.animationDuration ?? 1.0).toFixed(1)}s
                  </span>
                </div>
              </>
            )}
          </div>
        )}

        {/* 2. VOLUME */}
        {selectedFeature === 'volume' && selectedClip && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Volume Auto: Auto Set To {clipVolume}%
                </span>
                <button
                  type="button"
                  onClick={() => setFeatureMode('auto')}
                  className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] cursor-pointer"
                >
                  Set 85%
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Volume2 className="w-4 h-4 text-zinc-400 shrink-0" />
                <span className="text-zinc-400 w-20">Volume</span>
                <input
                  type="range"
                  min={0}
                  max={200}
                  step={5}
                  value={clipVolume}
                  onChange={(e) => patchClip({ volume: Number(e.target.value) }, 'manual')}
                  className="flex-1 accent-[#00ff88]"
                />
                <span className="font-mono-tabular w-12 text-right font-bold text-white">
                  {clipVolume}%
                </span>
              </div>
            )}
          </div>
        )}

        {/* 3. AI RETOUCH */}
        {selectedFeature === 'ai-retouch' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  AI Retouch Auto: Portrait Smooth & Brighten ({project.effects.aiRetouchStrength ?? 60}%)
                </span>
                <button
                  type="button"
                  onClick={() => setFeatureMode('auto')}
                  className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] cursor-pointer"
                >
                  Re-Apply
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">AI Strength</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={project.effects.aiRetouchStrength ?? 0}
                    onChange={(e) =>
                      patchEffects(
                        { aiRetouchEnabled: Number(e.target.value) > 0, aiRetouchStrength: Number(e.target.value) },
                        'manual'
                      )
                    }
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">{project.effects.aiRetouchStrength ?? 0}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">Face Glow</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={project.effects.retouchGlow}
                    onChange={(e) =>
                      patchEffects(
                        { retouchEnabled: true, retouchGlow: Number(e.target.value) },
                        'manual'
                      )
                    }
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">{project.effects.retouchGlow}%</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. AI AUDIO */}
        {selectedFeature === 'ai-audio' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  AI Audio Auto: Clarity {project.effects.aiAudioClarity ?? 80}% · Auto-Duck ON
                </span>
                <button
                  type="button"
                  onClick={() => setFeatureMode('auto')}
                  className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] cursor-pointer"
                >
                  Optimize
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">Voice Clarity</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={project.effects.aiAudioClarity ?? 50}
                    onChange={(e) => patchEffects({ aiAudioClarity: Number(e.target.value) }, 'manual')}
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">{project.effects.aiAudioClarity ?? 50}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">Bass Boost</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={project.effects.aiAudioBass ?? 20}
                    onChange={(e) => patchEffects({ aiAudioBass: Number(e.target.value) }, 'manual')}
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">{project.effects.aiAudioBass ?? 20}%</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. AI CAPTIONS */}
        {selectedFeature === 'ai-captions' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  AI Captions Auto: {project.captions.length} Bold Captions ({captionLang.toUpperCase()})
                </span>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => onGenerateCaptions('auto')}
                  className="px-3 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  {aiBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Captions className="w-3 h-3" />}
                  <span>Regenerate Auto</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { code: 'or', label: 'ଓଡ଼ିଆ' },
                    { code: 'en', label: 'English' },
                    { code: 'hi', label: 'हिन्दी' },
                  ] as const
                ).map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setCaptionLang(l.code)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      captionLang === l.code ? 'bg-white text-black' : 'bg-white/10 text-zinc-300'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
                <input
                  type="text"
                  value={captionContext}
                  onChange={(e) => setCaptionContext(e.target.value)}
                  placeholder="Manual caption text or topic..."
                  className="flex-1 min-w-[150px] h-8 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                />
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => onGenerateCaptions('manual')}
                  className="h-8 px-3 rounded-lg bg-white text-black font-bold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  {aiBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Captions className="w-3 h-3" />}
                  <span>Apply Manual</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* 6. AI CAMERA */}
        {selectedFeature === 'ai-camera' && selectedClip && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  AI Camera Auto: Subject Track ({selectedClip.cameraMotion}, {project.effects.aiCameraZoom ?? 1.12}x)
                </span>
                <button
                  type="button"
                  onClick={() => setFeatureMode('auto')}
                  className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] cursor-pointer"
                >
                  Re-Center
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {(['static', 'zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'pulse'] as CameraMotion[]).map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => patchClip({ cameraMotion: m }, 'manual')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] cursor-pointer ${
                          selectedClip.cameraMotion === m
                            ? 'bg-white text-black font-bold'
                            : 'bg-white/5 text-zinc-300'
                        }`}
                      >
                        {m}
                      </button>
                    )
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">Camera Zoom</span>
                  <input
                    type="range"
                    min={1.0}
                    max={1.5}
                    step={0.02}
                    value={project.effects.aiCameraZoom ?? 1.0}
                    onChange={(e) => patchEffects({ aiCameraZoom: Number(e.target.value) }, 'manual')}
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-10">
                    {(project.effects.aiCameraZoom ?? 1.0).toFixed(2)}x
                  </span>
                </div>
              </>
            )}
          </div>
        )}

        {/* 7. CUTOUT */}
        {selectedFeature === 'cutout' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Cutout Auto: Portrait Subject Isolated
                </span>
                <button
                  type="button"
                  onClick={() => patchEffects({ cutoutMode: 'none' }, 'manual')}
                  className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] cursor-pointer"
                >
                  Reset
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-1.5">
                  {(['none', 'person', 'chroma'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => patchEffects({ cutoutMode: m }, 'manual')}
                      className={`px-3 py-1.5 rounded-lg text-[11px] capitalize cursor-pointer ${
                        (project.effects.cutoutMode || 'none') === m
                          ? 'bg-white text-black font-bold'
                          : 'bg-white/5 text-zinc-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">Threshold</span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={project.effects.cutoutThreshold ?? 50}
                    onChange={(e) =>
                      patchEffects({ cutoutThreshold: Number(e.target.value) }, 'manual')
                    }
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">{project.effects.cutoutThreshold ?? 50}%</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 8. EDIT */}
        {selectedFeature === 'edit' && selectedClip && (
          <div className="space-y-2.5">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Edit Auto: Tight Trim ({selectedClip.duration.toFixed(1)}s · {selectedClip.speed}x)
                </span>
                <button
                  type="button"
                  onClick={() => setFeatureMode('auto')}
                  className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] cursor-pointer"
                >
                  Re-Trim
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-400 w-20">Duration</span>
                    <input
                      type="range"
                      min={0.5}
                      max={Math.max(1, Math.min(120, selectedClip.sourceDuration))}
                      step={0.1}
                      value={selectedClip.duration}
                      onChange={(e) => {
                        const dur = Number(e.target.value);
                        patchClip({ duration: dur, trimEnd: selectedClip.trimStart + dur }, 'manual');
                      }}
                      className="flex-1 accent-[#00ff88]"
                    />
                    <span className="font-mono-tabular w-11">{selectedClip.duration.toFixed(1)}s</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-400 w-16">Speed</span>
                    <input
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.05}
                      value={selectedClip.speed}
                      onChange={(e) => patchClip({ speed: Number(e.target.value) }, 'manual')}
                      className="flex-1 accent-[#00ff88]"
                    />
                    <span className="font-mono-tabular w-10">{selectedClip.speed.toFixed(2)}x</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={onSplitAtPlayhead}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 text-white text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Scissors className="w-3 h-3" />
                    <span>Split</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      patchClip({ rotate: ((selectedClip.rotate || 0) + 90) % 360 }, 'manual')
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 text-white text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>Rotate ({selectedClip.rotate || 0}°)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => patchClip({ flipX: !selectedClip.flipX }, 'manual')}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] cursor-pointer ${
                      selectedClip.flipX ? 'bg-white text-black font-bold' : 'bg-white/10 text-white'
                    }`}
                  >
                    Mirror Flip
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 9. MASK */}
        {selectedFeature === 'mask' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Mask Auto: {project.effects.maskShape || 'rectangle'} ({project.effects.maskSize ?? 88}%)
                </span>
                <button
                  type="button"
                  onClick={() => patchEffects({ maskShape: 'none' }, 'manual')}
                  className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {(['none', 'circle', 'rectangle', 'split', 'vignette'] as const).map((shape) => (
                    <button
                      key={shape}
                      type="button"
                      onClick={() => patchEffects({ maskShape: shape }, 'manual')}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] capitalize cursor-pointer ${
                        (project.effects.maskShape || 'none') === shape
                          ? 'bg-white text-black font-bold'
                          : 'bg-white/5 text-zinc-300'
                      }`}
                    >
                      {shape}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">Mask Size</span>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={project.effects.maskSize ?? 85}
                    onChange={(e) => patchEffects({ maskSize: Number(e.target.value) }, 'manual')}
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">{project.effects.maskSize ?? 85}%</span>
                </div>
              </>
            )}
          </div>
        )}

        {/* 10. RETOUCH */}
        {selectedFeature === 'retouch' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Retouch Auto: Smooth {project.effects.retouchSmooth}% · Glow {project.effects.retouchGlow}%
                </span>
                <button
                  type="button"
                  onClick={() => setFeatureMode('auto')}
                  className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] cursor-pointer"
                >
                  Re-Apply
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">Skin Smooth</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={project.effects.retouchSmooth}
                    onChange={(e) =>
                      patchEffects(
                        { retouchEnabled: true, retouchSmooth: Number(e.target.value) },
                        'manual'
                      )
                    }
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">{project.effects.retouchSmooth}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">Studio Glow</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={project.effects.retouchGlow}
                    onChange={(e) =>
                      patchEffects(
                        { retouchEnabled: true, retouchGlow: Number(e.target.value) },
                        'manual'
                      )
                    }
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">{project.effects.retouchGlow}%</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 11. AI BACKGROUND */}
        {selectedFeature === 'ai-background' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  AI Background Auto: DSLR Blur ({project.effects.aiBackgroundBlur ?? 18}px)
                </span>
                <button
                  type="button"
                  onClick={() => patchEffects({ aiBackgroundMode: 'original' }, 'manual')}
                  className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] cursor-pointer"
                >
                  Original
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'original', label: 'Original' },
                    { id: 'blur', label: 'DSLR Blur' },
                    { id: 'studio-dark', label: 'Studio Dark' },
                    { id: 'neon-gradient', label: 'Neon' },
                    { id: 'sunset', label: 'Sunset' },
                    { id: 'solid-black', label: 'Pure Black' },
                  ] as const
                ).map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => patchEffects({ aiBackgroundMode: bg.id }, 'manual')}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] cursor-pointer ${
                      (project.effects.aiBackgroundMode || 'original') === bg.id
                        ? 'bg-white text-black font-bold'
                        : 'bg-white/5 text-zinc-300'
                    }`}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 12. SMART MASK */}
        {selectedFeature === 'smart-mask' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Smart Mask Auto: Subject Spotlight ({project.effects.smartMaskStrength ?? 75}%)
                </span>
                <button
                  type="button"
                  onClick={() => patchEffects({ smartMaskTarget: 'none' }, 'manual')}
                  className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] cursor-pointer"
                >
                  Off
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {(['none', 'subject', 'sky', 'center-object', 'vignette'] as const).map((tgt) => (
                    <button
                      key={tgt}
                      type="button"
                      onClick={() => patchEffects({ smartMaskTarget: tgt }, 'manual')}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] capitalize cursor-pointer ${
                        (project.effects.smartMaskTarget || 'none') === tgt
                          ? 'bg-white text-black font-bold'
                          : 'bg-white/5 text-zinc-300'
                      }`}
                    >
                      {tgt}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">Strength</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={project.effects.smartMaskStrength ?? 70}
                    onChange={(e) =>
                      patchEffects({ smartMaskStrength: Number(e.target.value) }, 'manual')
                    }
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">{project.effects.smartMaskStrength ?? 70}%</span>
                </div>
              </>
            )}
          </div>
        )}

        {/* 13. OPACITY */}
        {selectedFeature === 'opacity' && selectedClip && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Opacity Auto: Clean {clipOpacity}%
                </span>
                <button
                  type="button"
                  onClick={() => setFeatureMode('auto')}
                  className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] cursor-pointer"
                >
                  Set 100%
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-zinc-400 w-24">Opacity</span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={1}
                  value={clipOpacity}
                  onChange={(e) => patchClip({ opacity: Number(e.target.value) }, 'manual')}
                  className="flex-1 accent-[#00ff88]"
                />
                <span className="font-mono-tabular w-11 text-right font-bold">{clipOpacity}%</span>
              </div>
            )}
          </div>
        )}

        {/* 14. NOISE REDUCTION */}
        {selectedFeature === 'noise-reduction' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Noise Reduction Auto: ON ({project.effects.noiseReductionLevel ?? 75}%)
                </span>
                <button
                  type="button"
                  onClick={() => patchEffects({ noiseReductionEnabled: false }, 'manual')}
                  className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] cursor-pointer"
                >
                  Turn Off
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">Denoise</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={project.effects.noiseReductionLevel ?? 0}
                    onChange={(e) =>
                      patchEffects(
                        {
                          noiseReductionEnabled: Number(e.target.value) > 0,
                          noiseReductionLevel: Number(e.target.value),
                        },
                        'manual'
                      )
                    }
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">
                    {project.effects.noiseReductionLevel ?? 0}%
                  </span>
                </div>
                <div className="flex gap-1.5">
                  {(['low', 'medium', 'high'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() =>
                        patchEffects({ noiseReductionEnabled: true, noiseHissFilter: lvl }, 'manual')
                      }
                      className={`px-3 py-1 rounded-lg text-[11px] capitalize cursor-pointer ${
                        (project.effects.noiseHissFilter || 'medium') === lvl
                          ? 'bg-white text-black font-bold'
                          : 'bg-white/5 text-zinc-300'
                      }`}
                    >
                      {lvl} Hiss Filter
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 15. FREEZE */}
        {selectedFeature === 'freeze' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Freeze Auto: 2.0s Freeze Frame Inserted
                </span>
                <button
                  type="button"
                  onClick={() => onFreezeAtPlayhead(2.0)}
                  className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] cursor-pointer"
                >
                  Freeze Again
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-zinc-400">Freeze Duration</span>
                <input
                  type="range"
                  min={1}
                  max={6}
                  step={0.5}
                  value={freezeDuration}
                  onChange={(e) => setFreezeDuration(Number(e.target.value))}
                  className="flex-1 min-w-[120px] accent-[#00ff88]"
                />
                <span className="font-mono-tabular w-9">{freezeDuration.toFixed(1)}s</span>
                <button
                  type="button"
                  onClick={() => onFreezeAtPlayhead(freezeDuration)}
                  className="px-3 py-1.5 rounded-lg bg-white text-black font-bold text-[11px] cursor-pointer"
                >
                  ❄️ Freeze Current Frame
                </button>
              </div>
            )}
          </div>
        )}

        {/* 16. REVERSE */}
        {selectedFeature === 'reverse' && selectedClip && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Reverse Auto: Backward Playback {selectedClip.reversed ? 'ON' : 'OFF'}
                </span>
                <button
                  type="button"
                  onClick={() => patchClip({ reversed: !selectedClip.reversed }, 'auto')}
                  className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] cursor-pointer"
                >
                  {selectedClip.reversed ? 'Disable' : 'Enable'}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => patchClip({ reversed: !selectedClip.reversed }, 'manual')}
                  className={`px-3 py-1.5 rounded-lg font-bold text-[11px] cursor-pointer ${
                    selectedClip.reversed ? 'bg-white text-black' : 'bg-white/10 text-white'
                  }`}
                >
                  {selectedClip.reversed ? '⏪ Reverse ON' : '⏪ Enable Reverse'}
                </button>
                <div className="flex items-center gap-2 flex-1 min-w-[140px]">
                  <span className="text-zinc-400">Reverse Speed</span>
                  <input
                    type="range"
                    min={0.5}
                    max={2}
                    step={0.25}
                    value={selectedClip.speed}
                    onChange={(e) =>
                      patchClip({ reversed: true, speed: Number(e.target.value) }, 'manual')
                    }
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">{selectedClip.speed}x</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 17. FILTERS */}
        {selectedFeature === 'filters' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Filters Auto: Auto Applied Cinematic ({project.effects.filterIntensity ?? 85}%)
                </span>
                <button
                  type="button"
                  onClick={() => patchEffects({ filterPreset: 'none' }, 'manual')}
                  className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'none', label: 'None' },
                      { id: 'cinematic', label: 'Cinematic' },
                      { id: 'vivid', label: 'Vivid' },
                      { id: 'bw', label: 'B&W' },
                      { id: 'vintage', label: 'Vintage' },
                      { id: 'warm-gold', label: 'Warm Gold' },
                      { id: 'cool-teal', label: 'Cool Teal' },
                      { id: 'drama', label: 'Drama' },
                    ] as { id: TrimFilterPreset; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => patchEffects({ filterPreset: f.id }, 'manual')}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] cursor-pointer ${
                        (project.effects.filterPreset || 'none') === f.id
                          ? 'bg-white text-black font-bold'
                          : 'bg-white/5 text-zinc-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 w-24">Intensity</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={project.effects.filterIntensity ?? 85}
                    onChange={(e) =>
                      patchEffects({ filterIntensity: Number(e.target.value) }, 'manual')
                    }
                    className="flex-1 accent-[#00ff88]"
                  />
                  <span className="font-mono-tabular w-9">{project.effects.filterIntensity ?? 85}%</span>
                </div>
              </>
            )}
          </div>
        )}

        {/* 18. ADJUST */}
        {selectedFeature === 'adjust' && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Adjust Auto: Studio Color Balance (+8 Bright, +14 Contrast, +12 Sat)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    patchEffects(
                      {
                        adjustBrightness: 0,
                        adjustContrast: 0,
                        adjustSaturation: 0,
                        adjustExposure: 0,
                        adjustTemp: 0,
                        adjustSharpness: 0,
                      },
                      'manual'
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] cursor-pointer"
                >
                  Reset
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    { key: 'adjustBrightness', label: 'Brightness', min: -50, max: 50 },
                    { key: 'adjustContrast', label: 'Contrast', min: -50, max: 50 },
                    { key: 'adjustSaturation', label: 'Saturation', min: -50, max: 50 },
                    { key: 'adjustExposure', label: 'Exposure', min: -50, max: 50 },
                    { key: 'adjustTemp', label: 'Temp', min: -50, max: 50 },
                    { key: 'adjustSharpness', label: 'Sharpness', min: 0, max: 100 },
                  ] as const
                ).map((item) => {
                  const val = project.effects[item.key] ?? 0;
                  return (
                    <div key={item.key} className="flex items-center gap-2">
                      <span className="text-zinc-400 w-20">{item.label}</span>
                      <input
                        type="range"
                        min={item.min}
                        max={item.max}
                        value={val}
                        onChange={(e) =>
                          patchEffects({ [item.key]: Number(e.target.value) }, 'manual')
                        }
                        className="flex-1 accent-[#00ff88]"
                      />
                      <span className="font-mono-tabular w-8 text-right">{val}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 19. TRACK SWITCHING */}
        {selectedFeature === 'track-switching' && selectedClip && (
          <div className="space-y-2">
            {activeMode === 'auto' ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#00ff88]/10 border border-[#00ff88]/30">
                <span className="text-[#00ff88] font-semibold">
                  Track Switching Auto: Active Clip Optimized on Main Track
                </span>
                <button
                  type="button"
                  onClick={() => onMoveClipOrder('swap-main')}
                  className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold text-[11px] cursor-pointer"
                >
                  Re-Order
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onMoveClipOrder('left')}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold cursor-pointer"
                >
                  ◀ Move Earlier
                </button>
                <button
                  type="button"
                  onClick={() => onMoveClipOrder('right')}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Move Later ▶
                </button>
                <button
                  type="button"
                  onClick={onSendClipToPip}
                  className="px-3 py-1.5 rounded-lg bg-[#aa66ff]/25 border border-[#aa66ff]/50 text-white text-[11px] font-semibold cursor-pointer"
                >
                  <Wand2 className="w-3 h-3 inline mr-1" />
                  Switch to PIP Track
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
