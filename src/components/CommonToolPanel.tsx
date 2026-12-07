import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { PipConfig } from '../types/editor';
import { createDefaultPipConfig, FilmoraPipControls } from './FilmoraPip';
import { FilmoraEffectItem } from '../data/filmoraEffects';
import { FilmoraEffectsBrowser } from './FilmoraEffectsBrowser';

export type CommonToolType = 'audio' | 'text' | 'aiimage' | 'sticker' | 'pip' | 'effect';
export type HomeStripToolId = CommonToolType | 'filters' | 'adjust' | 'format' | 'export';

export const COMMON_TOOL_ITEMS: {
  id: HomeStripToolId;
  icon: string;
  label: string;
}[] = [
  { id: 'audio', icon: '🎵', label: 'Audio' },
  { id: 'text', icon: 'T', label: 'Text' },
  { id: 'aiimage', icon: '🖼️', label: 'AI Image' },
  { id: 'sticker', icon: '😀', label: 'Sticker' },
  { id: 'pip', icon: '📺', label: 'PIP' },
  { id: 'effect', icon: '✨', label: 'Effect' },
  { id: 'filters', icon: '🎨', label: 'Filters' },
  { id: 'adjust', icon: '🎚️', label: 'Adjust' },
  { id: 'format', icon: '📐', label: 'Format' },
  { id: 'export', icon: '⬇️', label: 'Export' },
];

const TOOL_TITLES: Record<CommonToolType, string> = {
  audio: 'Audio',
  text: 'Text',
  aiimage: 'AI Image',
  sticker: 'Sticker',
  pip: 'PIP',
  effect: 'Effect',
};

interface CommonToolStripProps {
  activeTool: HomeStripToolId | null;
  variant?: 'home' | 'editor';
  onOpenTool: (tool: HomeStripToolId) => void;
}

export const CommonToolStrip: React.FC<CommonToolStripProps> = ({
  activeTool,
  variant = 'home',
  onOpenTool,
}) => {
  return (
    <div
      style={{ WebkitOverflowScrolling: 'touch' }}
      className={`w-full flex flex-row flex-nowrap items-start gap-2 overflow-x-auto overflow-y-hidden no-scrollbar touch-pan-x overscroll-x-contain ${
        variant === 'home'
          ? 'px-2.5 py-2.5 bg-[#0e1014] rounded-2xl border border-white/10'
          : 'px-2.5 py-3 bg-[#111111] rounded-[15px] border border-white/10'
      }`}
    >
      {COMMON_TOOL_ITEMS.map((item) => {
        const isActive = activeTool === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpenTool(item.id)}
            className="w-[68px] flex-none flex flex-col items-center justify-start gap-1.5 cursor-pointer select-none group"
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center text-[20px] shrink-0 font-display font-bold transition-colors ${
                isActive
                  ? 'bg-[#00E5B0]/20 border border-[#00E5B0] text-[#00E5B0]'
                  : 'bg-[#222222] text-white group-hover:bg-[#2c2c2c]'
              }`}
            >
              {item.icon}
            </div>
            <span className="w-full text-[11px] leading-tight font-medium text-white text-center whitespace-nowrap overflow-hidden text-ellipsis block">
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};

interface CommonToolPanelProps {
  activeTool: CommonToolType;
  onClose: () => void;
  pipState?: PipConfig;
  onUpdatePip?: (updater: (prev: PipConfig) => PipConfig) => void;
  showStandalonePipStage?: boolean;
  onAudioLoaded?: (url: string, name: string, volume: number) => void;
  onVolumeChange?: (volume01: number) => void;
  onTextAdded?: (text: string) => void;
  onAiImageAdded?: (prompt: string) => void;
  onStickerSelected?: (emoji: string) => void;
  onPipLoaded?: (url: string, name: string) => void;
  selectedEffectId?: string;
  onEffectApplied?: (cssFilter: string, label: string, item?: FilmoraEffectItem) => void;
}

export const CommonToolPanel: React.FC<CommonToolPanelProps> = ({
  activeTool,
  onClose,
  pipState,
  onUpdatePip,
  showStandalonePipStage = true,
  onAudioLoaded,
  onVolumeChange,
  onTextAdded,
  onAiImageAdded,
  onStickerSelected,
  selectedEffectId,
  onEffectApplied,
}) => {
  const [errorMsg, setErrorMsg] = useState('');
  const [audioStatus, setAudioStatus] = useState('');
  const [volume, setVolume] = useState(80);
  const [textInput, setTextInput] = useState('');
  const [savedText, setSavedText] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [selectedSticker, setSelectedSticker] = useState('');
  const [localPip, setLocalPip] = useState<PipConfig>(() => createDefaultPipConfig());
  const [selectedEffect, setSelectedEffect] = useState('none');
  const [localEffectId, setLocalEffectId] = useState<string>('');
  const [effectStatus, setEffectStatus] = useState('');

  const panelRef = useRef<HTMLDivElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const effectivePip = pipState ?? localPip;
  const handleUpdatePip = onUpdatePip ?? setLocalPip;

  useEffect(() => {
    setErrorMsg('');
  }, [activeTool]);

  useEffect(() => {
    return () => {
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
    };
  }, []);

  const handleAudioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    const url = URL.createObjectURL(file);
    const a = new Audio(url);
    a.volume = volume / 100;
    a.play().catch(() => {});
    audioElRef.current = a;
    setAudioStatus(`Playing Audio: ${file.name}`);
    onAudioLoaded?.(url, file.name, volume / 100);
  };

  const handleVolumeSlide = (val: number) => {
    setVolume(val);
    if (audioElRef.current) {
      audioElRef.current.volume = val / 100;
    }
    const vd = document.querySelector('video');
    if (vd) {
      vd.volume = val / 100;
    }
    onVolumeChange?.(val / 100);
  };

  return (
    <div
      ref={panelRef}
      id="commonToolPanel"
      className="bg-[#111111] border border-[#333333] rounded-2xl p-4 space-y-3 text-white"
    >
      <div className="flex items-center justify-between">
        <p id="commonToolTitle" className="text-white font-display font-bold text-sm">
          {TOOL_TITLES[activeTool]}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close tool panel"
          className="bg-[#222222] hover:bg-[#333333] text-white rounded-full w-7 h-7 flex items-center justify-center cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <input
        ref={audioInputRef}
        id="commonAudioInput"
        type="file"
        accept="audio/*"
        onChange={handleAudioChange}
        className="sr-only"
      />

      {activeTool === 'audio' && (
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
              <span>Volume</span>
              <span className="font-mono-tabular text-[#00ff88]">{volume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => handleVolumeSlide(Number(e.target.value))}
              className="w-full accent-[#00ff88]"
            />
          </div>
          {audioStatus && <p className="text-[#00ff88] text-xs font-semibold">{audioStatus}</p>}
        </div>
      )}

      {activeTool === 'text' && (
        <div className="space-y-2.5">
          <input
            id="commonTextInput"
            type="text"
            value={textInput}
            onChange={(e) => {
              setTextInput(e.target.value);
              setErrorMsg('');
            }}
            placeholder="Write Text Here"
            className="w-full p-3 rounded-xl bg-[#222222] text-white text-sm border border-[#444444] focus:outline-none focus:border-[#00ff88]"
          />
          <button
            type="button"
              onClick={() => {
                if (!textInput.trim()) {
                  setErrorMsg('Write Text First');
                  return;
                }
                const clean = textInput.trim();
                setSavedText(clean);
                onTextAdded?.(clean);
              }}
            className="w-full py-3 px-4 rounded-xl bg-[#00ff88] text-black font-display font-bold text-sm cursor-pointer"
          >
            Add Text
          </button>
          <p className="text-[#aaaaaa] text-[11px]">
            Text Will Be Hidden In Final Video As Per Your Setting
          </p>
          {savedText && (
            <div className="space-y-1">
              <p className="text-white bg-black p-2.5 rounded-xl text-center font-bold text-sm">
                {savedText}
              </p>
              <p className="text-[#aaaaaa] text-[11px] text-center">
                Saved - Hidden In Final Video
              </p>
            </div>
          )}
        </div>
      )}

      {activeTool === 'aiimage' && (
        <div className="space-y-2.5">
          <input
            id="commonAiPrompt"
            type="text"
            value={aiPrompt}
            onChange={(e) => {
              setAiPrompt(e.target.value);
              setErrorMsg('');
            }}
            placeholder="Describe Image - Example Zombie Game"
            className="w-full p-3 rounded-xl bg-[#222222] text-white text-sm border border-[#444444] focus:outline-none focus:border-[#00ff88]"
          />
          <button
            type="button"
            onClick={() => {
              if (!aiPrompt.trim()) {
                setErrorMsg('Write Prompt First');
                return;
              }
              const clean = aiPrompt.trim();
              setGeneratedPrompt(clean);
              onAiImageAdded?.(clean);
            }}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#00ff88] to-[#00bfff] text-black font-display font-bold text-sm cursor-pointer"
          >
            Generate Image
          </button>
          {generatedPrompt && (
            <div className="space-y-2">
              <p className="text-[#00ff88] text-xs font-semibold">
                AI Image Generated For: {generatedPrompt}
              </p>
              <div className="w-full h-28 rounded-xl bg-gradient-to-br from-[#222222] to-[#00ff88]/70 flex items-center justify-center text-4xl">
                🖼️
              </div>
            </div>
          )}
        </div>
      )}

      {activeTool === 'sticker' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-3xl">
            {['🔥', '💀', '🎮', '😂', '⭐', '❤️'].map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  setSelectedSticker(emoji);
                  onStickerSelected?.(emoji);
                }}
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
              <p className="text-[#00ff88] text-xs font-semibold">Sticker Added</p>
            </div>
          )}
        </div>
      )}

      {activeTool === 'pip' && (
        <FilmoraPipControls
          pip={effectivePip}
          showStandaloneStage={showStandalonePipStage}
          onUpdatePip={handleUpdatePip}
        />
      )}

      {activeTool === 'effect' && (
        <FilmoraEffectsBrowser
          selectedEffectId={selectedEffectId ?? localEffectId}
          selectedCssFilter={selectedEffect}
          onDone={onClose}
          onApplyEffect={(cssFilter, label, item) => {
            setSelectedEffect(cssFilter);
            setLocalEffectId(item?.id || '');
            setEffectStatus('');
            const vd = document.querySelector('video');
            if (vd) vd.style.filter = cssFilter;
            onEffectApplied?.(cssFilter, label, item);
          }}
        />
      )}

      {errorMsg && <p className="text-red-400 text-xs font-semibold">{errorMsg}</p>}
    </div>
  );
};
