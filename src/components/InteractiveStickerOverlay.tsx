import React, { useRef } from 'react';
import { Copy, RotateCw, Trash2 } from 'lucide-react';
import { OverlayTrackClip } from '../types/editor';

interface InteractiveStickerOverlayProps {
  stickers: OverlayTrackClip[];
  selectedOverlayId: string | null;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onSelect: (id: string) => void;
  onUpdateTransform: (
    id: string,
    patch: Partial<Pick<OverlayTrackClip, 'stickerX' | 'stickerY' | 'stickerScale' | 'stickerRotation'>>
  ) => void;
  onDelete: (item: OverlayTrackClip) => void;
  onDuplicate: (item: OverlayTrackClip) => void;
}

type GestureState =
  | {
      kind: 'move';
      id: string;
      startX: number;
      startY: number;
      origXPct: number;
      origYPct: number;
    }
  | {
      kind: 'handle-transform';
      id: string;
      centerX: number;
      centerY: number;
      startDist: number;
      startAngle: number;
      origScale: number;
      origRotation: number;
    }
  | {
      kind: 'pinch-rotate';
      id: string;
      startDist: number;
      startAngle: number;
      origScale: number;
      origRotation: number;
    };

export const InteractiveStickerOverlay: React.FC<InteractiveStickerOverlayProps> = ({
  stickers,
  selectedOverlayId,
  containerRef,
  onSelect,
  onUpdateTransform,
  onDelete,
  onDuplicate,
}) => {
  const gestureRef = useRef<GestureState | null>(null);

  if (stickers.length === 0) return null;

  const getStageRect = () =>
    containerRef.current?.getBoundingClientRect() || { width: 320, height: 220, left: 0, top: 0 };

  const handleStickerPointerDown = (e: React.PointerEvent<HTMLDivElement>, item: OverlayTrackClip) => {
    if (gestureRef.current?.kind === 'pinch-rotate') return;
    e.stopPropagation();
    onSelect(item.id);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
    gestureRef.current = {
      kind: 'move',
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      origXPct: item.stickerX ?? 50,
      origYPct: item.stickerY ?? 45,
    };
  };

  const handleStickerPointerMove = (e: React.PointerEvent<HTMLDivElement>, item: OverlayTrackClip) => {
    const g = gestureRef.current;
    if (!g || g.id !== item.id) return;
    e.stopPropagation();

    if (g.kind === 'move') {
      const rect = getStageRect();
      const dxPct = ((e.clientX - g.startX) / Math.max(1, rect.width)) * 100;
      const dyPct = ((e.clientY - g.startY) / Math.max(1, rect.height)) * 100;
      const nextX = Math.min(96, Math.max(4, Number((g.origXPct + dxPct).toFixed(2))));
      const nextY = Math.min(96, Math.max(4, Number((g.origYPct + dyPct).toFixed(2))));
      onUpdateTransform(item.id, { stickerX: nextX, stickerY: nextY });
    } else if (g.kind === 'handle-transform') {
      const dx = e.clientX - g.centerX;
      const dy = e.clientY - g.centerY;
      const dist = Math.max(12, Math.hypot(dx, dy));
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      const nextScale = Math.min(
        3.0,
        Math.max(0.35, Number((g.origScale * (dist / g.startDist)).toFixed(2)))
      );
      const nextRot = Number((g.origRotation + (angle - g.startAngle)).toFixed(1));
      onUpdateTransform(item.id, { stickerScale: nextScale, stickerRotation: nextRot });
    }
  };

  const handleStickerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gestureRef.current?.kind !== 'pinch-rotate') {
      gestureRef.current = null;
    }
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>, item: OverlayTrackClip) => {
    if (e.touches.length === 2) {
      e.stopPropagation();
      e.preventDefault();
      onSelect(item.id);
      const dx = e.touches[1].clientX - e.touches[0].clientX;
      const dy = e.touches[1].clientY - e.touches[0].clientY;
      gestureRef.current = {
        kind: 'pinch-rotate',
        id: item.id,
        startDist: Math.max(10, Math.hypot(dx, dy)),
        startAngle: (Math.atan2(dy, dx) * 180) / Math.PI,
        origScale: item.stickerScale ?? 1,
        origRotation: item.stickerRotation ?? 0,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>, item: OverlayTrackClip) => {
    const g = gestureRef.current;
    if (e.touches.length === 2 && g?.kind === 'pinch-rotate' && g.id === item.id) {
      e.stopPropagation();
      e.preventDefault();
      const dx = e.touches[1].clientX - e.touches[0].clientX;
      const dy = e.touches[1].clientY - e.touches[0].clientY;
      const dist = Math.max(10, Math.hypot(dx, dy));
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      const nextScale = Math.min(
        3.0,
        Math.max(0.35, Number((g.origScale * (dist / g.startDist)).toFixed(2)))
      );
      const nextRot = Number((g.origRotation + (angle - g.startAngle)).toFixed(1));
      onUpdateTransform(item.id, { stickerScale: nextScale, stickerRotation: nextRot });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2 && gestureRef.current?.kind === 'pinch-rotate') {
      gestureRef.current = null;
    }
  };

  return (
    <>
      {stickers.map((item) => {
        const isSelected = selectedOverlayId === item.id;
        const xPct = item.stickerX ?? 50;
        const yPct = item.stickerY ?? 45;
        const scale = item.stickerScale ?? 1;
        const rotation = item.stickerRotation ?? 0;

        return (
          <div
            key={item.id}
            data-sticker-overlay="true"
            onPointerDown={(e) => handleStickerPointerDown(e, item)}
            onPointerMove={(e) => handleStickerPointerMove(e, item)}
            onPointerUp={handleStickerPointerUp}
            onPointerCancel={handleStickerPointerUp}
            onTouchStart={(e) => handleTouchStart(e, item)}
            onTouchMove={(e) => handleTouchMove(e, item)}
            onTouchEnd={handleTouchEnd}
            style={{
              left: `${xPct}%`,
              top: `${yPct}%`,
              transform: `translate(-50%, -50%) rotate(${rotation}deg) scale(${scale})`,
            }}
            className={`absolute z-[25] select-none touch-none cursor-grab active:cursor-grabbing ${
              isSelected
                ? 'p-1.5 rounded-xl border-2 border-[#00E5B0] bg-black/20 shadow-lg'
                : 'p-1'
            }`}
          >
            {item.stickerImageUrl ? (
              <img
                src={item.stickerImageUrl}
                alt={item.label}
                draggable={false}
                className="w-20 h-20 sm:w-24 sm:h-24 object-contain pointer-events-none select-none drop-shadow-lg"
              />
            ) : (
              <span className="text-5xl drop-shadow-md pointer-events-none select-none block">
                {item.stickerEmoji || '😀'}
              </span>
            )}

            {isSelected && (
              <>
                {/* Delete Sticker Button (Top-Left) */}
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item);
                  }}
                  aria-label="Delete Sticker"
                  title="Delete Sticker"
                  className="absolute -top-3 -left-3 w-7 h-7 rounded-full bg-red-500 hover:bg-red-400 text-white border border-white flex items-center justify-center shadow-md cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                {/* Duplicate Sticker Button (Top-Right) */}
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicate(item);
                  }}
                  aria-label="Duplicate Sticker"
                  title="Duplicate Sticker"
                  className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-[#00E5B0] hover:bg-[#18f5bf] text-black border border-white flex items-center justify-center shadow-md cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>

                {/* Resize & Rotate Handle (Bottom-Right) */}
                <button
                  type="button"
                  aria-label="Resize and Rotate Sticker"
                  title="Drag to resize & rotate"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    const rect = getStageRect();
                    const centerX = rect.left + (xPct / 100) * rect.width;
                    const centerY = rect.top + (yPct / 100) * rect.height;
                    const dx = e.clientX - centerX;
                    const dy = e.clientY - centerY;
                    gestureRef.current = {
                      kind: 'handle-transform',
                      id: item.id,
                      centerX,
                      centerY,
                      startDist: Math.max(12, Math.hypot(dx, dy)),
                      startAngle: (Math.atan2(dy, dx) * 180) / Math.PI,
                      origScale: scale,
                      origRotation: rotation,
                    };
                  }}
                  className="absolute -bottom-3 -right-3 w-7 h-7 rounded-full bg-white text-black border border-zinc-800 flex items-center justify-center shadow-md cursor-nwse-resize"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        );
      })}
    </>
  );
};
