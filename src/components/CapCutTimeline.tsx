import React, { useEffect, useMemo, useRef, useState } from 'react';
import { VolumeX, ZoomIn, ZoomOut, Plus } from 'lucide-react';
import {
  AudioClip,
  OverlayTrackClip,
  OverlayTrackType,
  SelectedTimelineTarget,
  TimelineClip,
} from '../types/editor';
import { formatMinutesSeconds } from '../utils/autoCutAnalyzer';

interface ClipRange {
  clip: TimelineClip;
  start: number;
  end: number;
  effectiveDur: number;
}

interface CapCutTimelineProps {
  currentTime: number;
  totalDuration: number;
  isPlaying: boolean;
  isMuted: boolean;
  clipRanges: ClipRange[];
  audioClips: AudioClip[];
  overlayClips: OverlayTrackClip[];
  selectedTarget: SelectedTimelineTarget | null;
  onSelectTarget: (target: SelectedTimelineTarget) => void;
  onSeek: (timeSec: number) => void;
  onToggleMute: () => void;
  onTakeCover: () => void;
  onAddMedia: () => void;
  onAddMusic: () => void;
  onAddText: () => void;
  onTrimVideoClip: (clipId: string, edge: 'left' | 'right', deltaSec: number) => void;
  onTrimAudioClip: (audioId: string, newStart: number, newDuration: number, newTrimStart: number) => void;
  onMoveAudioClip: (audioId: string, newStart: number) => void;
  onTrimOverlayClip: (overlayId: string, newStart: number, newDuration: number) => void;
  onMoveOverlayClip: (overlayId: string, newStart: number) => void;
}

const MIN_CLIP_DUR = 0.3;
const EXTRA_OVERLAY_ROWS: { type: OverlayTrackType; icon: string; badgeBg: string; textClass: string }[] = [
  { type: 'Effect', icon: '✨', badgeBg: 'bg-[#00e676]', textClass: 'text-black' },
  { type: 'Sticker', icon: '😀', badgeBg: 'bg-amber-400', textClass: 'text-black' },
  { type: 'PIP', icon: '📺', badgeBg: 'bg-violet-500', textClass: 'text-white' },
  { type: 'AI Image', icon: '🖼️', badgeBg: 'bg-[#00E5B0]', textClass: 'text-black' },
];

type ActiveDrag =
  | {
      kind: 'video-trim';
      id: string;
      edge: 'left' | 'right';
      startX: number;
      lastAppliedDelta: number;
    }
  | {
      kind: 'audio-trim';
      id: string;
      edge: 'left' | 'right';
      startX: number;
      origStart: number;
      origDur: number;
      origTrimStart: number;
    }
  | {
      kind: 'audio-move';
      id: string;
      startX: number;
      origStart: number;
    }
  | {
      kind: 'overlay-trim';
      id: string;
      edge: 'left' | 'right';
      startX: number;
      origStart: number;
      origDur: number;
    }
  | {
      kind: 'overlay-move';
      id: string;
      startX: number;
      origStart: number;
    };

export const CapCutTimeline: React.FC<CapCutTimelineProps> = ({
  currentTime,
  totalDuration,
  isPlaying,
  isMuted,
  clipRanges,
  audioClips,
  overlayClips,
  selectedTarget,
  onSelectTarget,
  onSeek,
  onToggleMute,
  onTakeCover,
  onAddMedia,
  onAddMusic,
  onAddText,
  onTrimVideoClip,
  onTrimAudioClip,
  onMoveAudioClip,
  onTrimOverlayClip,
  onMoveOverlayClip,
}) => {
  const [pxPerSecond, setPxPerSecond] = useState<number>(48);
  const [viewportWidth, setViewportWidth] = useState<number>(320);
  const [isDraggingTimeline, setIsDraggingTimeline] = useState<boolean>(false);
  const [dragReadout, setDragReadout] = useState<string | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const programmaticScrollRef = useRef<boolean>(false);
  const userScrollTimerRef = useRef<number | null>(null);
  const isUserScrollingRef = useRef<boolean>(false);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(48);
  const activeDragRef = useRef<ActiveDrag | null>(null);
  const pxPerSecondRef = useRef<number>(pxPerSecond);
  pxPerSecondRef.current = pxPerSecond;

  const latestCallbacksRef = useRef({
    onTrimVideoClip,
    onTrimAudioClip,
    onMoveAudioClip,
    onTrimOverlayClip,
    onMoveOverlayClip,
    onSeek,
  });
  latestCallbacksRef.current = {
    onTrimVideoClip,
    onTrimAudioClip,
    onMoveAudioClip,
    onTrimOverlayClip,
    onMoveOverlayClip,
    onSeek,
  };

  // Measure right timeline viewport width so 00:00 always aligns with exact 50% center white line
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 0) setViewportWidth(w);
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(updateWidth);
      obs.observe(el);
      return () => obs.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const halfViewport = Math.max(80, Math.floor(viewportWidth / 2));
  const timelineWidthPx = Math.max(180, totalDuration * pxPerSecond);

  // Sync scroll position when currentTime or zoom changes externally
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || isUserScrollingRef.current) return;
    const targetLeft = Math.max(0, currentTime * pxPerSecond);
    if (Math.abs(scroller.scrollLeft - targetLeft) < 1) return;
    programmaticScrollRef.current = true;
    scroller.scrollLeft = targetLeft;
    requestAnimationFrame(() => {
      programmaticScrollRef.current = false;
    });
  }, [currentTime, pxPerSecond]);

  // Handle pointer drag for clip trim handles & clip movement
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const drag = activeDragRef.current;
      if (!drag) return;
      const pps = pxPerSecondRef.current;
      const dx = e.clientX - drag.startX;
      const deltaSec = dx / pps;

      if (drag.kind === 'video-trim') {
        const stepDelta = Number((deltaSec - drag.lastAppliedDelta).toFixed(2));
        if (Math.abs(stepDelta) >= 0.05) {
          drag.lastAppliedDelta += stepDelta;
          latestCallbacksRef.current.onTrimVideoClip(drag.id, drag.edge, stepDelta);
          setDragReadout(
            `${drag.edge === 'left' ? 'Trim Start' : 'Trim End'} ${stepDelta > 0 ? '+' : ''}${drag.lastAppliedDelta.toFixed(1)}s`
          );
        }
      } else if (drag.kind === 'audio-trim') {
        if (drag.edge === 'left') {
          const maxDelta = drag.origDur - MIN_CLIP_DUR;
          const minDelta = -drag.origStart;
          const clampedDelta = Math.max(minDelta, Math.min(maxDelta, deltaSec));
          const newStart = Math.max(0, Number((drag.origStart + clampedDelta).toFixed(2)));
          const newDur = Math.max(MIN_CLIP_DUR, Number((drag.origDur - clampedDelta).toFixed(2)));
          const newTrimStart = Math.max(0, Number((drag.origTrimStart + clampedDelta).toFixed(2)));
          latestCallbacksRef.current.onTrimAudioClip(drag.id, newStart, newDur, newTrimStart);
          setDragReadout(`${formatMinutesSeconds(newStart)} · ${newDur.toFixed(1)}s`);
        } else {
          const newDur = Math.max(MIN_CLIP_DUR, Number((drag.origDur + deltaSec).toFixed(2)));
          latestCallbacksRef.current.onTrimAudioClip(drag.id, drag.origStart, newDur, drag.origTrimStart);
          setDragReadout(`${formatMinutesSeconds(drag.origStart + newDur)} (${newDur.toFixed(1)}s)`);
        }
      } else if (drag.kind === 'audio-move') {
        const newStart = Math.max(0, Number((drag.origStart + deltaSec).toFixed(2)));
        latestCallbacksRef.current.onMoveAudioClip(drag.id, newStart);
        setDragReadout(`Move → ${formatMinutesSeconds(newStart)}`);
      } else if (drag.kind === 'overlay-trim') {
        if (drag.edge === 'left') {
          const maxDelta = drag.origDur - MIN_CLIP_DUR;
          const minDelta = -drag.origStart;
          const clampedDelta = Math.max(minDelta, Math.min(maxDelta, deltaSec));
          const newStart = Math.max(0, Number((drag.origStart + clampedDelta).toFixed(2)));
          const newDur = Math.max(MIN_CLIP_DUR, Number((drag.origDur - clampedDelta).toFixed(2)));
          latestCallbacksRef.current.onTrimOverlayClip(drag.id, newStart, newDur);
          setDragReadout(`${formatMinutesSeconds(newStart)} · ${newDur.toFixed(1)}s`);
        } else {
          const newDur = Math.max(MIN_CLIP_DUR, Number((drag.origDur + deltaSec).toFixed(2)));
          latestCallbacksRef.current.onTrimOverlayClip(drag.id, drag.origStart, newDur);
          setDragReadout(`${formatMinutesSeconds(drag.origStart + newDur)} (${newDur.toFixed(1)}s)`);
        }
      } else if (drag.kind === 'overlay-move') {
        const newStart = Math.max(0, Number((drag.origStart + deltaSec).toFixed(2)));
        latestCallbacksRef.current.onMoveOverlayClip(drag.id, newStart);
        setDragReadout(`Move → ${formatMinutesSeconds(newStart)}`);
      }
    };

    const handlePointerUp = () => {
      if (!activeDragRef.current) return;
      activeDragRef.current = null;
      setIsDraggingTimeline(false);
      setDragReadout(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  const handleHorizontalScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (programmaticScrollRef.current || isPlaying) return;
    isUserScrollingRef.current = true;
    setIsDraggingTimeline(true);
    const nextSec = Math.min(
      totalDuration,
      Math.max(0, Number((e.currentTarget.scrollLeft / pxPerSecond).toFixed(2)))
    );
    onSeek(nextSec);

    if (userScrollTimerRef.current) {
      window.clearTimeout(userScrollTimerRef.current);
    }
    userScrollTimerRef.current = window.setTimeout(() => {
      isUserScrollingRef.current = false;
      setIsDraggingTimeline(false);
    }, 180);
  };

  // Adaptive ruler ticks (0.5s / 1s / 2s / 5s / 10s depending on zoom)
  const rulerTicks = useMemo(() => {
    const majorStep =
      pxPerSecond >= 95 ? 1 : pxPerSecond >= 45 ? 2 : pxPerSecond >= 26 ? 5 : 10;
    const minorStep = pxPerSecond >= 75 ? 0.5 : majorStep / 2;
    const ticks: { time: number; major: boolean }[] = [];
    const maxSec = Math.max(2, Math.ceil(totalDuration + majorStep));
    for (let t = 0; t <= maxSec + 0.001; t += minorStep) {
      const rounded = Number(t.toFixed(2));
      const isMajor = Math.abs(rounded % majorStep) < 0.01;
      ticks.push({ time: rounded, major: isMajor });
    }
    return ticks;
  }, [totalDuration, pxPerSecond]);

  const textClips = useMemo(
    () => overlayClips.filter((item) => item.type === 'Text'),
    [overlayClips]
  );

  const visibleOverlayRows = useMemo(
    () =>
      EXTRA_OVERLAY_ROWS.map((row) => ({
        ...row,
        items: overlayClips.filter((item) => item.type === row.type),
      })).filter((row) => row.items.length > 0),
    [overlayClips]
  );

  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const targetSec = Math.min(totalDuration, Math.max(0, Number((clickX / pxPerSecond).toFixed(2))));
    onSeek(targetSec);
  };

  const renderTrimHandles = (
    onLeftDown: (e: React.PointerEvent) => void,
    onRightDown: (e: React.PointerEvent) => void
  ) => (
    <>
      <div
        role="slider"
        aria-label="Trim start handle"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          onLeftDown(e);
        }}
        className="absolute left-0 top-0 bottom-0 w-3.5 bg-[#FFD60A] text-black flex items-center justify-center cursor-ew-resize touch-none z-20 rounded-l-md shadow"
      >
        <span className="w-[2px] h-3.5 bg-black rounded-full" />
      </div>
      <div
        role="slider"
        aria-label="Trim end handle"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          onRightDown(e);
        }}
        className="absolute right-0 top-0 bottom-0 w-3.5 bg-[#FFD60A] text-black flex items-center justify-center cursor-ew-resize touch-none z-20 rounded-r-md shadow"
      >
        <span className="w-[2px] h-3.5 bg-black rounded-full" />
      </div>
    </>
  );

  const formatMmSs = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="relative bg-[#0a0a0a] border-t border-white/10 pb-2 shrink-0 select-none">
      {/* TOP TIMECODE + ZOOM CONTROLS */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#0e1014] border-b border-white/10 text-xs font-mono-tabular">
        <div className="flex items-center gap-2">
          <span className="text-white font-bold">
            {formatMmSs(currentTime)} <span className="text-zinc-500">/</span>{' '}
            <span className="text-zinc-400">{formatMmSs(totalDuration)}</span>
          </span>
          <span className="text-[10px] text-[#00E5B0] font-semibold">
            {currentTime.toFixed(1)}s
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPxPerSecond((z) => Math.max(20, Math.round(z / 1.25)))}
            aria-label="Zoom out timeline"
            className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] text-zinc-400 min-w-[34px] text-center">
            {(pxPerSecond / 48).toFixed(1)}x
          </span>
          <button
            type="button"
            onClick={() => setPxPerSecond((z) => Math.min(180, Math.round(z * 1.25)))}
            aria-label="Zoom in timeline"
            className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* MAIN CAPCUT TIMELINE BODY: LEFT FIXED ICONS + RIGHT CENTER-PLAYHEAD TRACKS */}
      <div className="flex max-h-52 overflow-y-auto no-scrollbar relative">
        {/* LEFT FIXED ICONS COLUMN */}
        <div className="w-[52px] shrink-0 bg-[#0a0a0a] border-r border-white/10 z-20 flex flex-col gap-1.5 py-1.5 items-center">
          {/* Ruler row spacer */}
          <div className="h-5 w-full" />

          {/* Video Track Mute Icon */}
          <div className="h-[52px] flex items-center justify-center">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="w-9 h-9 bg-[#1f2229] hover:bg-[#2a2e38] rounded-lg flex items-center justify-center text-white cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <span className="text-sm">🔊</span>}
            </button>
          </div>

          {/* Music Track Icon */}
          <div className="h-[36px] flex items-center justify-center text-[#aaaaaa] text-sm">
            🎵
          </div>

          {/* Text Track Icon */}
          <div className="h-[36px] flex items-center justify-center text-[#aaaaaa]">
            <span className="border border-[#555555] px-1.5 py-0.5 rounded text-[11px] font-bold leading-none">
              T
            </span>
          </div>

          {/* Separate Overlay Track Icons */}
          {visibleOverlayRows.map((row) => (
            <div
              key={`left_icon_${row.type}`}
              className="h-[36px] flex items-center justify-center text-sm"
              title={row.type}
            >
              {row.icon}
            </div>
          ))}
        </div>

        {/* RIGHT SCROLLABLE VIEWPORT WITH CLEAN CENTER WHITE PLAYHEAD */}
        <div
          ref={viewportRef}
          onTouchStart={(e) => {
            if (e.touches.length === 2) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              pinchStartDistRef.current = Math.hypot(dx, dy);
              pinchStartScaleRef.current = pxPerSecond;
            }
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && pinchStartDistRef.current) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              const dist = Math.hypot(dx, dy);
              const nextPps = Math.min(
                180,
                Math.max(20, pinchStartScaleRef.current * (dist / pinchStartDistRef.current))
              );
              setPxPerSecond(nextPps);
            }
          }}
          onTouchEnd={() => {
            pinchStartDistRef.current = null;
          }}
          onWheel={(e) => {
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
              setPxPerSecond((z) => Math.min(180, Math.max(20, z - e.deltaY * 0.25)));
            }
          }}
          className="flex-1 min-w-0 relative overflow-hidden bg-[#0a0a0a]"
        >
          {/* CLEAN CENTER WHITE PLAYHEAD LINE (NOTHING CROSSES IT AT 00:00!) */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-0 bottom-0 w-[2px] -translate-x-1/2 bg-white z-30 pointer-events-none"
          >
            <div className="w-2.5 h-2.5 bg-white rotate-45 -translate-x-[4px] -translate-y-0.5 rounded-[1px]" />
          </div>

          {/* LIVE PLAYHEAD TIME TOOLTIP WHILE DRAGGING / TRIMMING */}
          {(isDraggingTimeline || dragReadout) && (
            <div className="absolute left-1/2 -translate-x-1/2 top-0.5 z-40 pointer-events-none px-2 py-0.5 rounded bg-white text-black font-mono-tabular font-extrabold text-[10px] whitespace-nowrap shadow-lg">
              {dragReadout || `${formatMmSs(currentTime)} / ${formatMmSs(totalDuration)}`}
            </div>
          )}

          {/* ONE HORIZONTAL SCROLL CONTAINER FOR ALL TRACKS */}
          <div
            ref={scrollRef}
            onScroll={handleHorizontalScroll}
            style={{ WebkitOverflowScrolling: 'touch' }}
            className="w-full overflow-x-auto overflow-y-hidden no-scrollbar touch-pan-x py-1.5"
          >
            <div
              style={{
                paddingLeft: `${halfViewport}px`,
                paddingRight: `${halfViewport}px`,
                width: `${timelineWidthPx + halfViewport * 2}px`,
              }}
              className="flex flex-col gap-1.5"
            >
              {/* RULER ROW */}
              <div
                onPointerDown={handleRulerPointerDown}
                style={{ width: `${timelineWidthPx}px` }}
                className="relative h-5 cursor-pointer"
              >
                {rulerTicks.map((tick) => (
                  <div
                    key={`tick_${tick.time}`}
                    style={{ left: `${tick.time * pxPerSecond}px` }}
                    className="absolute top-0 bottom-0 flex flex-col items-start pointer-events-none"
                  >
                    <span
                      className={`w-[1px] ${
                        tick.major ? 'h-2.5 bg-zinc-400' : 'h-1.5 bg-zinc-700'
                      }`}
                    />
                    {tick.major && (
                      <span className="text-[9px] font-mono-tabular text-zinc-400 -translate-x-1/2 leading-none mt-0.5">
                        {formatMmSs(tick.time)}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* ROW 1: VIDEO TRACK (ALL CLIPS START AT 00:00 TO THE RIGHT OF WHITE LINE) */}
              <div
                style={{ width: `${timelineWidthPx + 60}px` }}
                className="relative h-[52px] flex items-center"
              >
                {/* Cover Chip tucked neatly to the LEFT of 00:00 so it never crosses 00:00 white line */}
                <button
                  type="button"
                  onClick={onTakeCover}
                  style={{ left: '-54px' }}
                  className="absolute top-1 bottom-1 w-[46px] bg-[#2a2d35] hover:bg-[#363a45] rounded-lg flex flex-col items-center justify-center text-[10px] text-zinc-200 cursor-pointer leading-tight border border-white/10"
                >
                  <span>↕</span>
                  <span>Cover</span>
                </button>

                {clipRanges.map(({ clip, start, effectiveDur }) => {
                  const isSelected =
                    selectedTarget?.kind === 'video' && selectedTarget.id === clip.id;
                  const clipWidthPx = Math.max(32, effectiveDur * pxPerSecond);
                  return (
                    <div
                      key={clip.id}
                      onClick={() => onSelectTarget({ kind: 'video', id: clip.id })}
                      style={{
                        left: `${start * pxPerSecond}px`,
                        width: `${clipWidthPx}px`,
                      }}
                      className={`absolute top-0 bottom-0 rounded-lg overflow-hidden flex items-center justify-center cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-2 border-[#FFD60A] ring-1 ring-[#FFD60A]/60 z-10'
                          : 'border border-white/15'
                      } bg-[#343842]`}
                    >
                      {clip.src && clip.kind !== 'video' && (
                        <img
                          src={clip.src}
                          alt={clip.title}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
                        />
                      )}
                      <span className="relative z-10 text-[10px] text-white font-semibold truncate px-4 pointer-events-none">
                        {clip.title} ({effectiveDur.toFixed(1)}s)
                      </span>
                      {isSelected &&
                        renderTrimHandles(
                          (e) => {
                            setIsDraggingTimeline(true);
                            activeDragRef.current = {
                              kind: 'video-trim',
                              id: clip.id,
                              edge: 'left',
                              startX: e.clientX,
                              lastAppliedDelta: 0,
                            };
                          },
                          (e) => {
                            setIsDraggingTimeline(true);
                            activeDragRef.current = {
                              kind: 'video-trim',
                              id: clip.id,
                              edge: 'right',
                              startX: e.clientX,
                              lastAppliedDelta: 0,
                            };
                          }
                        )}
                    </div>
                  );
                })}

                {/* + Add Clip Button right after last video clip */}
                <button
                  type="button"
                  onClick={onAddMedia}
                  aria-label="Add video or photo clip"
                  style={{
                    left: `${
                      (clipRanges.length ? clipRanges[clipRanges.length - 1].end : 0) *
                        pxPerSecond +
                      6
                    }px`,
                  }}
                  className="absolute top-1 bottom-1 w-9 bg-white hover:bg-zinc-200 rounded-lg flex items-center justify-center text-lg font-bold text-black cursor-pointer shadow"
                >
                  +
                </button>
              </div>

              {/* ROW 2: MUSIC TRACK (ONE SIDE OF WHITE LINE - STARTS AT 00:00) */}
              <div
                style={{ width: `${timelineWidthPx + 44}px` }}
                className="relative h-[36px]"
              >
                {audioClips.length === 0 ? (
                  <button
                    type="button"
                    id="musicRow"
                    onClick={onAddMusic}
                    style={{ left: 0, width: `${Math.max(200, timelineWidthPx)}px` }}
                    className="absolute top-0 bottom-0 rounded-lg bg-[#1c1f26] hover:bg-[#252933] border border-white/10 flex items-center px-3 text-[#dddddd] text-xs font-medium cursor-pointer text-left"
                  >
                    + Add Music
                  </button>
                ) : (
                  <>
                    {audioClips.map((aud) => {
                      const isSelected =
                        selectedTarget?.kind === 'audio' && selectedTarget.id === aud.id;
                      const widthPx = Math.max(28, aud.duration * pxPerSecond);
                      return (
                        <div
                          key={aud.id}
                          onClick={() => onSelectTarget({ kind: 'audio', id: aud.id })}
                          onPointerDown={(e) => {
                            if (!isSelected) return;
                            e.stopPropagation();
                            setIsDraggingTimeline(true);
                            activeDragRef.current = {
                              kind: 'audio-move',
                              id: aud.id,
                              startX: e.clientX,
                              origStart: aud.startTime,
                            };
                          }}
                          style={{
                            left: `${aud.startTime * pxPerSecond}px`,
                            width: `${widthPx}px`,
                          }}
                          className={`absolute top-0 bottom-0 rounded-lg bg-[#ffaa00] text-black flex items-center px-4 cursor-pointer overflow-hidden ${
                            isSelected
                              ? 'border-2 border-[#FFD60A] ring-2 ring-[#FFD60A]/70 z-10 cursor-grab active:cursor-grabbing touch-none'
                              : 'border border-black/20'
                          }`}
                        >
                          <span className="text-[11px] font-bold truncate pointer-events-none">
                            🎵 {aud.title} ({aud.duration.toFixed(1)}s)
                          </span>
                          {isSelected &&
                            renderTrimHandles(
                              (e) => {
                                setIsDraggingTimeline(true);
                                activeDragRef.current = {
                                  kind: 'audio-trim',
                                  id: aud.id,
                                  edge: 'left',
                                  startX: e.clientX,
                                  origStart: aud.startTime,
                                  origDur: aud.duration,
                                  origTrimStart: aud.trimStart || 0,
                                };
                              },
                              (e) => {
                                setIsDraggingTimeline(true);
                                activeDragRef.current = {
                                  kind: 'audio-trim',
                                  id: aud.id,
                                  edge: 'right',
                                  startX: e.clientX,
                                  origStart: aud.startTime,
                                  origDur: aud.duration,
                                  origTrimStart: aud.trimStart || 0,
                                };
                              }
                            )}
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={onAddMusic}
                      aria-label="Add another audio track"
                      style={{
                        left: `${
                          Math.max(...audioClips.map((a) => a.startTime + a.duration)) *
                            pxPerSecond +
                          6
                        }px`,
                      }}
                      className="absolute top-0.5 bottom-0.5 w-8 rounded-lg bg-[#222630] hover:bg-[#2d3240] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>

              {/* ROW 3: TEXT TRACK (ONE SIDE OF WHITE LINE - STARTS AT 00:00) */}
              <div
                style={{ width: `${timelineWidthPx + 44}px` }}
                className="relative h-[36px]"
              >
                {textClips.length === 0 ? (
                  <button
                    type="button"
                    id="textRow"
                    onClick={onAddText}
                    style={{ left: 0, width: `${Math.max(200, timelineWidthPx)}px` }}
                    className="absolute top-0 bottom-0 rounded-lg bg-[#1c1f26] hover:bg-[#252933] border border-white/10 flex items-center px-3 text-[#dddddd] text-xs font-medium cursor-pointer text-left"
                  >
                    + Add Text
                  </button>
                ) : (
                  <>
                    {textClips.map((item) => {
                      const isSelected =
                        selectedTarget?.kind === 'overlay' && selectedTarget.id === item.id;
                      const widthPx = Math.max(28, item.duration * pxPerSecond);
                      return (
                        <div
                          key={item.id}
                          onClick={() => onSelectTarget({ kind: 'overlay', id: item.id })}
                          onPointerDown={(e) => {
                            if (!isSelected) return;
                            e.stopPropagation();
                            setIsDraggingTimeline(true);
                            activeDragRef.current = {
                              kind: 'overlay-move',
                              id: item.id,
                              startX: e.clientX,
                              origStart: item.startTime,
                            };
                          }}
                          style={{
                            left: `${item.startTime * pxPerSecond}px`,
                            width: `${widthPx}px`,
                          }}
                          className={`absolute top-0 bottom-0 rounded-lg bg-[#00aaff] text-white flex items-center px-4 cursor-pointer overflow-hidden ${
                            isSelected
                              ? 'border-2 border-[#FFD60A] ring-2 ring-[#FFD60A]/70 z-10 cursor-grab active:cursor-grabbing touch-none'
                              : 'border border-white/20'
                          }`}
                        >
                          <span className="text-[11px] font-bold truncate pointer-events-none">
                            T {item.label} ({item.duration.toFixed(1)}s)
                          </span>
                          {isSelected &&
                            renderTrimHandles(
                              (e) => {
                                setIsDraggingTimeline(true);
                                activeDragRef.current = {
                                  kind: 'overlay-trim',
                                  id: item.id,
                                  edge: 'left',
                                  startX: e.clientX,
                                  origStart: item.startTime,
                                  origDur: item.duration,
                                };
                              },
                              (e) => {
                                setIsDraggingTimeline(true);
                                activeDragRef.current = {
                                  kind: 'overlay-trim',
                                  id: item.id,
                                  edge: 'right',
                                  startX: e.clientX,
                                  origStart: item.startTime,
                                  origDur: item.duration,
                                };
                              }
                            )}
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={onAddText}
                      aria-label="Add another text clip"
                      style={{
                        left: `${
                          Math.max(...textClips.map((t) => t.startTime + t.duration)) *
                            pxPerSecond +
                          6
                        }px`,
                      }}
                      className="absolute top-0.5 bottom-0.5 w-8 rounded-lg bg-[#222630] hover:bg-[#2d3240] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>

              {/* ROW 4+: SEPARATE CLEAN ROWS FOR EFFECT, STICKER, PIP, AI IMAGE */}
              {visibleOverlayRows.map((row) => (
                <div
                  key={`track_row_${row.type}`}
                  style={{ width: `${timelineWidthPx + 44}px` }}
                  className="relative h-[36px]"
                >
                  {row.items.map((item) => {
                    const isSelected =
                      selectedTarget?.kind === 'overlay' && selectedTarget.id === item.id;
                    const widthPx = Math.max(28, item.duration * pxPerSecond);
                    return (
                      <div
                        key={item.id}
                        onClick={() => onSelectTarget({ kind: 'overlay', id: item.id })}
                        onPointerDown={(e) => {
                          if (!isSelected) return;
                          e.stopPropagation();
                          setIsDraggingTimeline(true);
                          activeDragRef.current = {
                            kind: 'overlay-move',
                            id: item.id,
                            startX: e.clientX,
                            origStart: item.startTime,
                          };
                        }}
                        style={{
                          left: `${item.startTime * pxPerSecond}px`,
                          width: `${widthPx}px`,
                        }}
                        className={`absolute top-0 bottom-0 rounded-lg ${row.badgeBg} ${row.textClass} flex items-center px-4 cursor-pointer overflow-hidden ${
                          isSelected
                            ? 'border-2 border-[#FFD60A] ring-2 ring-[#FFD60A]/70 z-10 cursor-grab active:cursor-grabbing touch-none'
                            : 'border border-white/20'
                        }`}
                      >
                        <span className="text-[11px] font-bold truncate pointer-events-none flex items-center gap-1.5">
                          {item.type === 'Sticker' && item.stickerImageUrl ? (
                            <img
                              src={item.stickerImageUrl}
                              alt=""
                              draggable={false}
                              className="w-5 h-5 object-contain shrink-0 rounded-sm bg-black/20"
                            />
                          ) : null}
                          <span className="truncate">
                            {item.type === 'Effect'
                              ? `${item.icon} Effect - ${item.label} (${item.duration.toFixed(1)}s)`
                              : item.type === 'Sticker'
                              ? `${item.label} (${item.duration.toFixed(1)}s)`
                              : `${item.icon} ${item.type} · ${item.label} (${item.duration.toFixed(1)}s)`}
                          </span>
                        </span>
                        {isSelected &&
                          renderTrimHandles(
                            (e) => {
                              setIsDraggingTimeline(true);
                              activeDragRef.current = {
                                kind: 'overlay-trim',
                                id: item.id,
                                edge: 'left',
                                startX: e.clientX,
                                origStart: item.startTime,
                                origDur: item.duration,
                              };
                            },
                            (e) => {
                              setIsDraggingTimeline(true);
                              activeDragRef.current = {
                                kind: 'overlay-trim',
                                id: item.id,
                                edge: 'right',
                                startX: e.clientX,
                                origStart: item.startTime,
                                origDur: item.duration,
                              };
                            }
                          )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
