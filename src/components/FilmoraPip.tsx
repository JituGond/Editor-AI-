import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import { PipConfig } from '../types/editor';

export function createDefaultPipConfig(): PipConfig {
  return {
    url: '',
    name: '',
    kind: 'video',
    visible: false,
    sizePx: 150,
    opacity: 100,
    rotate: 0,
    whiteBorder: true,
    shape: 'square',
    preset: 'tr',
    customPos: null,
    startSec: 0,
    endSec: 10,
    applied: false,
    statusMsg: '',
  };
}

export function isPipVisibleAtTime(pip: PipConfig | null | undefined, currentTime: number): boolean {
  if (!pip || !pip.visible || !pip.url) return false;
  if (!pip.applied) return true;
  return currentTime >= pip.startSec && currentTime <= pip.endSec;
}

interface FilmoraPipOverlayProps {
  pip: PipConfig;
  currentTime?: number;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onUpdatePip: (updater: (prev: PipConfig) => PipConfig) => void;
}

export const FilmoraPipOverlay: React.FC<FilmoraPipOverlayProps> = ({
  pip,
  currentTime = 0,
  containerRef,
  onUpdatePip,
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    startLeftPx: number;
    startTopPx: number;
    containerW: number;
    containerH: number;
  } | null>(null);

  const shouldShow = isPipVisibleAtTime(pip, currentTime);

  // Auto sync video duration -> endSec on metadata & play/pause based on timing
  useEffect(() => {
    const vid = pipVideoRef.current;
    if (!vid || pip.kind !== 'video') return;
    if (shouldShow) {
      if (vid.paused) {
        vid.play().catch(() => {});
      }
    } else if (!vid.paused) {
      vid.pause();
    }
  }, [shouldShow, pip.kind, pip.url]);

  useEffect(() => {
    const handlePointerMove = (clientX: number, clientY: number) => {
      const ds = dragStateRef.current;
      if (!ds || !ds.active) return;
      const dx = clientX - ds.startClientX;
      const dy = clientY - ds.startClientY;
      const nextLeftPx = ds.startLeftPx + dx;
      const nextTopPx = ds.startTopPx + dy;
      const leftPct = Math.min(92, Math.max(-10, (nextLeftPx / Math.max(1, ds.containerW)) * 100));
      const topPct = Math.min(92, Math.max(-10, (nextTopPx / Math.max(1, ds.containerH)) * 100));
      onUpdatePip((prev) => ({
        ...prev,
        preset: 'custom',
        customPos: { leftPct, topPct },
      }));
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!dragStateRef.current?.active) return;
      handlePointerMove(e.clientX, e.clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!dragStateRef.current?.active || !e.touches[0]) return;
      e.preventDefault();
      handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
    };

    const onEnd = () => {
      if (dragStateRef.current) {
        dragStateRef.current.active = false;
      }
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [onUpdatePip]);

  const startDrag = (clientX: number, clientY: number) => {
    const box = boxRef.current;
    const container = containerRef.current;
    if (!box || !container) return;
    const cRect = container.getBoundingClientRect();
    dragStateRef.current = {
      active: true,
      startClientX: clientX,
      startClientY: clientY,
      startLeftPx: box.offsetLeft,
      startTopPx: box.offsetTop,
      containerW: cRect.width,
      containerH: cRect.height,
    };
  };

  if (!pip.url || !pip.visible) return null;

  // Position styles matching preset or dragged custom coordinates
  const posStyle: React.CSSProperties = {};
  let translateCenter = false;

  if (pip.preset === 'custom' && pip.customPos) {
    posStyle.left = `${pip.customPos.leftPct}%`;
    posStyle.top = `${pip.customPos.topPct}%`;
  } else if (pip.preset === 'tl') {
    posStyle.top = '15px';
    posStyle.left = '15px';
  } else if (pip.preset === 'tc') {
    posStyle.top = '15px';
    posStyle.left = '50%';
    translateCenter = true;
  } else if (pip.preset === 'tr') {
    posStyle.top = '15px';
    posStyle.right = '15px';
  } else if (pip.preset === 'bl') {
    posStyle.bottom = '15px';
    posStyle.left = '15px';
  } else if (pip.preset === 'bc') {
    posStyle.bottom = '15px';
    posStyle.left = '50%';
    translateCenter = true;
  } else if (pip.preset === 'br') {
    posStyle.bottom = '15px';
    posStyle.right = '15px';
  }

  const transformParts: string[] = [];
  if (translateCenter) transformParts.push('translateX(-50%)');
  if (pip.rotate !== 0) transformParts.push(`rotate(${pip.rotate}deg)`);

  return (
    <div
      ref={boxRef}
      id="pipBox"
      onMouseDown={(e) => {
        e.stopPropagation();
        startDrag(e.clientX, e.clientY);
      }}
      onTouchStart={(e) => {
        e.stopPropagation();
        if (e.touches[0]) {
          startDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      style={{
        position: 'absolute',
        ...posStyle,
        width: `${pip.sizePx}px`,
        height: `${Math.round(pip.sizePx * 0.63)}px`,
        border: pip.whiteBorder ? '3px solid #ffffff' : '2px solid transparent',
        borderRadius: pip.shape === 'circle' ? '50%' : '10px',
        overflow: 'hidden',
        boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
        touchAction: 'none',
        cursor: 'move',
        display: shouldShow ? 'block' : 'none',
        opacity: pip.opacity / 100,
        transform: transformParts.length ? transformParts.join(' ') : 'none',
        zIndex: 20,
      }}
    >
      {pip.kind === 'image' ? (
        <img
          src={pip.url}
          alt={pip.name || 'PIP'}
          className="w-full h-full object-cover pointer-events-none select-none"
        />
      ) : (
        <video
          ref={pipVideoRef}
          id="pipV"
          src={pip.url}
          autoPlay
          loop
          muted
          playsInline
          onLoadedMetadata={(e) => {
            const dur = Math.floor(e.currentTarget.duration || 10);
            if (dur > 0) {
              onUpdatePip((prev) => ({ ...prev, endSec: dur }));
            }
          }}
          className="w-full h-full object-cover pointer-events-none"
        />
      )}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: '3px',
          right: '3px',
          width: '14px',
          height: '14px',
          background: '#00ff88',
          borderRadius: '50%',
        }}
      />
    </div>
  );
};

interface FilmoraPipControlsProps {
  pip: PipConfig;
  showStandaloneStage?: boolean;
  onUpdatePip: (updater: (prev: PipConfig) => PipConfig) => void;
  onApplyFeedback?: (msg: string) => void;
}

export const FilmoraPipControls: React.FC<FilmoraPipControlsProps> = ({
  pip,
  showStandaloneStage = false,
  onUpdatePip,
  onApplyFeedback,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stagePlaying, setStagePlaying] = useState(false);
  const [stageTime, setStageTime] = useState(0);

  // Standalone timing preview loop for Home Screen #pipMain stage
  useEffect(() => {
    if (!showStandaloneStage || !stagePlaying) return;
    const maxT = Math.max(12, pip.endSec + 2);
    const id = window.setInterval(() => {
      setStageTime((prev) => {
        const next = Number((prev + 0.1).toFixed(1));
        return next > maxT ? 0 : next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [showStandaloneStage, stagePlaying, pip.endSec]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const isImage =
      file.type.startsWith('image/') ||
      /\.(png|jpe?g|webp|gif|heic)$/i.test(file.name);

    onUpdatePip((prev) => ({
      ...prev,
      url,
      name: file.name,
      kind: isImage ? 'image' : 'video',
      visible: true,
      applied: false,
      statusMsg: isImage ? 'PIP Photo Added - Drag To Move' : 'PIP Video Added - Drag To Move',
    }));

    if (isImage) {
      onApplyFeedback?.('PIP Photo Added');
    } else {
      const probe = document.createElement('video');
      probe.preload = 'metadata';
      probe.src = url;
      probe.onloadedmetadata = () => {
        const dur = Math.max(1, Math.floor(probe.duration || 10));
        onUpdatePip((prev) => ({ ...prev, endSec: dur }));
      };
      onApplyFeedback?.('PIP Video Added');
    }
  };

  const setPresetPos = (preset: 'tl' | 'tc' | 'tr' | 'bl' | 'bc' | 'br') => {
    onUpdatePip((prev) => ({
      ...prev,
      preset,
      customPos: null,
      visible: prev.url ? true : prev.visible,
    }));
  };

  const handleApplyPip = () => {
    const s = Number.isFinite(pip.startSec) ? Math.max(0, Math.floor(pip.startSec)) : 0;
    const e = Number.isFinite(pip.endSec) ? Math.max(s + 1, Math.floor(pip.endSec)) : s + 10;
    const msg = `Done! PIP Will Show From ${s}s To ${e}s Only - ${e - s} Sec`;
    onUpdatePip((prev) => ({
      ...prev,
      startSec: s,
      endSec: e,
      visible: prev.url ? true : false,
      applied: true,
      statusMsg: msg,
    }));
    if (showStandaloneStage) {
      setStageTime(s);
      setStagePlaying(true);
    }
    onApplyFeedback?.(msg);
  };

  return (
    <div className="space-y-3">
      {/* Standalone #pipMain stage (used on Home Screen when no canvas/video stage is above) */}
      {showStandaloneStage && (
        <div className="space-y-2">
          <div
            ref={stageRef}
            id="pipMain"
            className="relative w-full h-[260px] bg-black rounded-xl overflow-hidden border border-white/15"
          >
            <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 text-xs select-none px-4 text-center">
              <span className="text-2xl mb-1">🎬</span>
              <span>Main Video Stage (Drag PIP Box Anywhere)</span>
              <span className="text-[10px] text-zinc-600 mt-0.5 font-mono-tabular">
                {stageTime.toFixed(1)}s / {Math.max(12, pip.endSec + 2)}s
              </span>
            </div>
            <FilmoraPipOverlay
              pip={pip}
              currentTime={stageTime}
              containerRef={stageRef}
              onUpdatePip={onUpdatePip}
            />
          </div>

          {pip.url && pip.visible && (
            <div className="flex items-center justify-between gap-2 bg-black/70 border border-white/10 rounded-xl px-3 py-1.5 text-xs">
              <button
                type="button"
                onClick={() => setStagePlaying((p) => !p)}
                className="px-2.5 py-1 rounded-lg bg-[#00ff88] text-black font-bold flex items-center gap-1 cursor-pointer"
              >
                {stagePlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{stagePlaying ? 'Pause' : 'Test Timing'}</span>
              </button>
              <input
                type="range"
                min={0}
                max={Math.max(12, pip.endSec + 2)}
                step={0.5}
                value={stageTime}
                onChange={(e) => setStageTime(Number(e.target.value))}
                className="flex-1 accent-[#00ff88]"
              />
              <span className="font-mono-tabular text-[#00ff88] w-10 text-right">
                {stageTime.toFixed(0)}s
              </span>
            </div>
          )}
        </div>
      )}

      {/* Controls */}
      <div className="bg-[#111111] rounded-2xl p-3.5 border border-white/10 space-y-3">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-3 px-4 rounded-xl bg-[#00ff88] text-black font-display font-bold text-sm cursor-pointer active:scale-[0.98] transition-transform"
        >
          + Add PIP Video / Photo
        </button>
        <input
          ref={fileInputRef}
          id="pipFile"
          type="file"
          accept="video/*,image/*"
          onChange={handleFileChange}
          className="sr-only"
        />

        {/* Size - Small To Big */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-[#aaaaaa]">
            <label htmlFor="pipSizeRange">Size - Small To Big</label>
            <span className="font-mono-tabular text-[#00ff88]">{pip.sizePx}px</span>
          </div>
          <input
            id="pipSizeRange"
            type="range"
            min={60}
            max={350}
            value={pip.sizePx}
            onChange={(e) =>
              onUpdatePip((prev) => ({
                ...prev,
                sizePx: Number(e.target.value),
              }))
            }
            className="w-full accent-[#00ff88]"
          />
        </div>

        {/* Opacity */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-[#aaaaaa]">
            <label htmlFor="pipOpacityRange">Opacity</label>
            <span className="font-mono-tabular text-[#00ff88]">{pip.opacity}%</span>
          </div>
          <input
            id="pipOpacityRange"
            type="range"
            min={10}
            max={100}
            value={pip.opacity}
            onChange={(e) =>
              onUpdatePip((prev) => ({
                ...prev,
                opacity: Number(e.target.value),
              }))
            }
            className="w-full accent-[#00ff88]"
          />
        </div>

        {/* Rotate */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-[#aaaaaa]">
            <label htmlFor="pipRotateRange">Rotate</label>
            <span className="font-mono-tabular text-[#00ff88]">{pip.rotate}°</span>
          </div>
          <input
            id="pipRotateRange"
            type="range"
            min={-180}
            max={180}
            value={pip.rotate}
            onChange={(e) =>
              onUpdatePip((prev) => ({
                ...prev,
                rotate: Number(e.target.value),
              }))
            }
            className="w-full accent-[#00ff88]"
          />
        </div>

        {/* Style & Delete Buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdatePip((prev) => ({ ...prev, whiteBorder: !prev.whiteBorder }))
            }
            className={`px-3 py-2 rounded-[10px] text-xs font-semibold border cursor-pointer ${
              pip.whiteBorder
                ? 'bg-white text-black border-white'
                : 'bg-[#222222] text-white border-[#444444]'
            }`}
          >
            White Border
          </button>
          <button
            type="button"
            onClick={() => onUpdatePip((prev) => ({ ...prev, shape: 'circle' }))}
            className={`px-3 py-2 rounded-[10px] text-xs font-semibold border cursor-pointer ${
              pip.shape === 'circle'
                ? 'bg-[#00ff88] text-black border-[#00ff88]'
                : 'bg-[#222222] text-white border-[#444444]'
            }`}
          >
            Circle
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdatePip((prev) => ({ ...prev, shape: 'square', whiteBorder: true }))
            }
            className={`px-3 py-2 rounded-[10px] text-xs font-semibold border cursor-pointer ${
              pip.shape === 'square'
                ? 'bg-[#00ff88] text-black border-[#00ff88]'
                : 'bg-[#222222] text-white border-[#444444]'
            }`}
          >
            Square
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdatePip((prev) => ({
                ...prev,
                visible: false,
                url: '',
                name: '',
                applied: false,
                statusMsg: 'PIP Deleted',
              }));
              onApplyFeedback?.('PIP Deleted');
            }}
            className="px-3 py-2 rounded-[10px] text-xs font-semibold bg-[#ff4444] text-white cursor-pointer"
          >
            Delete PIP
          </button>
        </div>

        {/* 6 Position Preset Buttons */}
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'tl', label: '↖ Top Left' },
              { id: 'tc', label: '↑ Top' },
              { id: 'tr', label: '↗ Top Right' },
              { id: 'bl', label: '↙ Bottom Left' },
              { id: 'bc', label: '↓ Bottom' },
              { id: 'br', label: '↘ Bottom Right' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setPresetPos(btn.id)}
              className={`py-2.5 px-2 rounded-[10px] text-xs font-medium border cursor-pointer ${
                pip.preset === btn.id
                  ? 'bg-[#00ff88]/20 text-[#00ff88] border-[#00ff88]'
                  : 'bg-[#222222] text-white border-[#444444]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Start Sec & End Sec */}
        <div className="flex gap-2">
          <div className="flex-1">
            <label htmlFor="pipS" className="text-[#aaaaaa] text-[11px] block mb-1">
              Start Sec
            </label>
            <input
              id="pipS"
              type="number"
              min={0}
              value={pip.startSec}
              onChange={(e) =>
                onUpdatePip((prev) => ({
                  ...prev,
                  startSec: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full p-2 rounded-lg bg-[#222222] text-white text-xs border border-[#444444] font-mono-tabular"
            />
          </div>
          <div className="flex-1">
            <label htmlFor="pipE" className="text-[#aaaaaa] text-[11px] block mb-1">
              End Sec
            </label>
            <input
              id="pipE"
              type="number"
              min={1}
              value={pip.endSec}
              onChange={(e) =>
                onUpdatePip((prev) => ({
                  ...prev,
                  endSec: Math.max(1, Number(e.target.value) || 1),
                }))
              }
              className="w-full p-2 rounded-lg bg-[#222222] text-white text-xs border border-[#444444] font-mono-tabular"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleApplyPip}
          className="w-full py-3 px-4 rounded-xl bg-[#00ff88] text-black font-display font-bold text-sm cursor-pointer active:scale-[0.98] transition-transform"
        >
          Apply Filmora PIP
        </button>

        {pip.statusMsg && (
          <p id="pipMsg" className="text-[#00ff88] text-xs font-semibold text-center">
            {pip.statusMsg}
          </p>
        )}
      </div>
    </div>
  );
};
