import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ban, Check, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  ALL_FILMORA_EFFECTS_FLAT,
  FILMORA_EFFECT_CATEGORIES,
  FILMORA_EFFECTS_CACHE,
  FilmoraEffectItem,
  preloadEffectThumbnails,
} from '../data/filmoraEffects';
import { scaleCssFilterString } from '../utils/canvasEffects';

interface FilmoraEffectsBrowserProps {
  selectedEffectId?: string;
  selectedCssFilter?: string;
  intensity?: number;
  onApplyEffect: (
    cssFilter: string,
    label: string,
    item?: FilmoraEffectItem,
    intensity?: number
  ) => void;
  onDone?: () => void;
  onCancel?: () => void;
  showHeader?: boolean;
  fillHeight?: boolean;
}

interface EffectGridCardProps {
  fx: FilmoraEffectItem;
  isSelected: boolean;
  onSelect: (fx: FilmoraEffectItem) => void;
}

const EffectGridCard = memo<EffectGridCardProps>(({ fx, isSelected, onSelect }) => {
  const transformValue = `${fx.thumbFlip ? 'scaleX(-1) ' : ''}scale(${fx.thumbScale})`;

  return (
    <button
      type="button"
      onClick={() => onSelect(fx)}
      className="w-full h-[120px] flex flex-col items-center text-center cursor-pointer focus:outline-none min-w-0 select-none"
    >
      <div
        className={`relative w-full h-[94px] rounded-lg overflow-hidden bg-[#22242a] border shrink-0 ${
          isSelected ? 'border-[#00e676] ring-2 ring-[#00e676]' : 'border-white/10'
        }`}
      >
        <img
          src={fx.thumbnailUrl}
          alt=""
          draggable={false}
          decoding="async"
          referrerPolicy="no-referrer"
          style={{
            filter: fx.thumbFilter,
            objectPosition: fx.objectPosition,
            transform: transformValue,
          }}
          className="w-full h-full object-cover block pointer-events-none"
        />

        {fx.overlayType === 'letterbox' && (
          <>
            <div className="absolute inset-x-0 top-0 h-1.5 bg-black/85 pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/85 pointer-events-none" />
          </>
        )}
        {fx.overlayType === 'vignette' && (
          <div className="absolute inset-0 bg-[radial-gradient(circle,transparent_50%,rgba(0,0,0,0.42)_100%)] pointer-events-none" />
        )}
        {fx.overlayType === 'neon' && (
          <div
            style={{ borderColor: fx.accentHex }}
            className="absolute inset-1 rounded border opacity-85 pointer-events-none"
          />
        )}
        {fx.overlayType === 'scanlines' && (
          <div
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.24) 0px, rgba(0,0,0,0.24) 1px, transparent 1px, transparent 4px)',
            }}
            className="absolute inset-0 pointer-events-none"
          />
        )}
        {fx.overlayType === 'prism' && (
          <div className="absolute inset-0 bg-gradient-to-tr from-pink-500/25 via-transparent to-cyan-400/30 pointer-events-none" />
        )}
        {fx.overlayType === 'leak' && (
          <div className="absolute inset-0 bg-gradient-to-br from-amber-300/30 via-transparent to-rose-400/20 pointer-events-none" />
        )}
        {fx.overlayType === 'rain' && (
          <div
            style={{
              backgroundImage:
                'repeating-linear-gradient(108deg, rgba(186,230,253,0.42) 0px, rgba(186,230,253,0.42) 1px, transparent 1px, transparent 9px)',
            }}
            className="absolute inset-0 pointer-events-none"
          />
        )}
        {fx.overlayType === 'snow' && (
          <div
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.8) 1.2px, transparent 1.2px)',
              backgroundSize: '12px 12px',
            }}
            className="absolute inset-0 pointer-events-none opacity-80"
          />
        )}
        {fx.overlayType === 'rgb' && (
          <div className="absolute inset-0 ring-2 ring-inset ring-rose-500/60 bg-gradient-to-r from-cyan-400/20 via-transparent to-fuchsia-500/25 pointer-events-none" />
        )}
        {fx.overlayType === 'mirror' && (
          <div className="absolute inset-0 border-x-2 border-purple-400/60 bg-[linear-gradient(90deg,rgba(192,132,252,0.18)_0%,transparent_48%,rgba(192,132,252,0.18)_100%)] pointer-events-none" />
        )}
        {fx.overlayType === 'shake' && (
          <div className="absolute inset-0 border border-orange-400/50 bg-gradient-to-tr from-orange-500/15 via-transparent to-amber-300/15 pointer-events-none" />
        )}

        {isSelected && (
          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#00e676] text-black flex items-center justify-center shadow pointer-events-none">
            <Check className="w-2.5 h-2.5 stroke-[3]" />
          </span>
        )}
      </div>

      <span
        className={`mt-1 w-full h-[22px] leading-[22px] text-[11px] truncate block shrink-0 px-0.5 ${
          isSelected ? 'text-[#00e676] font-semibold' : 'text-zinc-200'
        }`}
      >
        {fx.name}
      </span>
    </button>
  );
});
EffectGridCard.displayName = 'EffectGridCard';

const FilmoraEffectsBrowserInner: React.FC<FilmoraEffectsBrowserProps> = ({
  selectedEffectId,
  selectedCssFilter,
  intensity,
  onApplyEffect,
  onDone,
  onCancel,
  showHeader = false,
  fillHeight = false,
}) => {
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    FILMORA_EFFECT_CATEGORIES[0].id
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [localSelectedId, setLocalSelectedId] = useState<string>(selectedEffectId || '');
  const [localIntensity, setLocalIntensity] = useState<number>(intensity ?? 85);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const onApplyRef = useRef(onApplyEffect);
  onApplyRef.current = onApplyEffect;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  // Sync external intensity / selectedEffectId updates
  useEffect(() => {
    if (typeof intensity === 'number') {
      setLocalIntensity(intensity);
    }
  }, [intensity]);

  useEffect(() => {
    if (selectedEffectId !== undefined) {
      setLocalSelectedId(selectedEffectId);
    }
  }, [selectedEffectId]);

  // Warm browser image cache on first mount so every card renders immediately
  useEffect(() => {
    preloadEffectThumbnails();
  }, []);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  // Instant search across all effects, ranking exact & name matches ahead of category matches
  const displayedEffects = useMemo<readonly FilmoraEffectItem[]>(() => {
    if (!trimmedQuery) {
      return (
        FILMORA_EFFECTS_CACHE.get(activeCategoryId) ||
        FILMORA_EFFECT_CATEGORIES[0].effects
      );
    }

    const tokens = trimmedQuery.split(/\s+/).filter(Boolean);
    const nameExactMatches: FilmoraEffectItem[] = [];
    const namePartialMatches: FilmoraEffectItem[] = [];
    const categoryMatches: FilmoraEffectItem[] = [];
    const seenIds = new Set<string>();

    for (const fx of ALL_FILMORA_EFFECTS_FLAT) {
      if (seenIds.has(fx.id)) continue;
      const nameLower = fx.name.toLowerCase();
      const catLower = fx.categoryName.toLowerCase();
      const combined = `${nameLower} ${catLower}`;

      if (nameLower === trimmedQuery || nameLower.startsWith(trimmedQuery)) {
        seenIds.add(fx.id);
        nameExactMatches.push(fx);
      } else if (tokens.every((tok) => nameLower.includes(tok))) {
        seenIds.add(fx.id);
        namePartialMatches.push(fx);
      } else if (tokens.every((tok) => combined.includes(tok))) {
        seenIds.add(fx.id);
        categoryMatches.push(fx);
      }
    }

    return [...nameExactMatches, ...namePartialMatches, ...categoryMatches];
  }, [activeCategoryId, trimmedQuery]);

  // Keep scroll reset to top when category or search changes
  useEffect(() => {
    if (gridRef.current) {
      gridRef.current.scrollTop = 0;
    }
  }, [activeCategoryId, trimmedQuery]);

  const currentId = selectedEffectId !== undefined ? selectedEffectId : localSelectedId;
  const effectiveIntensity = intensity !== undefined ? intensity : localIntensity;

  const activeEffectItem = useMemo(
    () => (currentId ? ALL_FILMORA_EFFECTS_FLAT.find((e) => e.id === currentId) : undefined),
    [currentId]
  );

  const handleClearEffect = useCallback(() => {
    setLocalSelectedId('');
    onApplyRef.current('none', 'Normal', undefined, effectiveIntensity);
  }, [effectiveIntensity]);

  const handleSelectEffect = useCallback(
    (fx: FilmoraEffectItem) => {
      // Tap again on selected effect removes it cleanly
      if (currentId && currentId === fx.id) {
        setLocalSelectedId('');
        onApplyRef.current('none', 'Normal', undefined, effectiveIntensity);
        return;
      }
      setLocalSelectedId(fx.id);
      const nextIntensity = effectiveIntensity <= 0 ? 85 : effectiveIntensity;
      if (effectiveIntensity <= 0) setLocalIntensity(85);
      const scaled = scaleCssFilterString(fx.cssFilter, nextIntensity) || fx.cssFilter;
      onApplyRef.current(scaled, fx.name, fx, nextIntensity);
    },
    [currentId, effectiveIntensity]
  );

  const handleIntensityChange = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(100, val));
      setLocalIntensity(clamped);
      if (activeEffectItem) {
        const scaled =
          clamped === 0
            ? 'none'
            : scaleCssFilterString(activeEffectItem.cssFilter, clamped) || 'none';
        onApplyRef.current(scaled, activeEffectItem.name, activeEffectItem, clamped);
      }
    },
    [activeEffectItem]
  );

  const handleCategoryClick = useCallback((catId: string) => {
    setSearchQuery('');
    setActiveCategoryId(catId);
    if (gridRef.current) {
      gridRef.current.scrollTop = 0;
    }
  }, []);

  const handleSearchSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    inputRef.current?.blur();
    if (gridRef.current) {
      gridRef.current.scrollTop = 0;
    }
  }, []);

  const listKey = trimmedQuery ? `search-${trimmedQuery}` : `cat-${activeCategoryId}`;
  const isNoneSelected = !currentId && (!selectedCssFilter || selectedCssFilter === 'none');

  return (
    <div
      className={`text-white flex flex-col ${
        fillHeight ? 'h-full min-h-0' : 'space-y-2'
      }`}
    >
      {/* FILMORA PANEL HEADER: [X]  Effects  [Tick Apply] */}
      {showHeader && (
        <div className="flex items-center justify-between h-9 shrink-0 mb-1.5">
          <button
            type="button"
            onClick={() => (onCancelRef.current ?? onDoneRef.current)?.()}
            aria-label="Cancel effects"
            className="w-8 h-8 rounded-full flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <span className="text-sm font-display font-bold text-white">Effects</span>
          {onDone ? (
            <button
              type="button"
              onClick={() => onDoneRef.current?.()}
              aria-label="Apply effect to timeline"
              className="w-8 h-8 rounded-full flex items-center justify-center bg-[#00e676] text-black hover:opacity-90 cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.8]" />
            </button>
          ) : (
            <span className="w-8" />
          )}
        </div>
      )}

      {/* SEARCH BAR + SEARCH BUTTON */}
      <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 shrink-0 pb-1.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Glitch Effect 2, Blur, Shake, VHS, Neon..."
            className="w-full h-9 pl-8 pr-7 rounded-lg bg-[#1c1d22] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="submit"
          className="h-9 px-3 rounded-lg bg-[#27282e] hover:bg-[#32343c] text-white text-xs font-medium cursor-pointer shrink-0 border border-white/10"
        >
          Search
        </button>

        {!showHeader && onDone && (
          <button
            type="button"
            onClick={() => onDoneRef.current?.()}
            aria-label="Apply effect to timeline"
            className="h-9 px-3 rounded-lg bg-[#00e676] text-black text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.6]" />
            <span>Apply</span>
          </button>
        )}
      </form>

      {/* INTENSITY SLIDER (0 - 100) WHEN EFFECT SELECTED */}
      {activeEffectItem && (
        <div className="flex items-center gap-2.5 px-2.5 py-1.5 mb-1.5 rounded-lg bg-[#16181e] border border-white/10 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#00e676] shrink-0" />
          <span className="text-[11px] font-semibold text-zinc-200 truncate max-w-[110px]">
            {activeEffectItem.name}
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={effectiveIntensity}
            onChange={(e) => handleIntensityChange(Number(e.target.value))}
            aria-label="Effect intensity"
            className="flex-1 h-1.5 accent-[#00e676] cursor-pointer"
          />
          <span className="text-[11px] font-mono-tabular font-bold text-[#00e676] w-8 text-right shrink-0">
            {effectiveIntensity}
          </span>
        </div>
      )}

      {/* NONE CLEAR BUTTON + HORIZONTAL CATEGORIES ROW */}
      <div className="flex items-center gap-1.5 border-b border-white/10 shrink-0 pb-1.5 mb-2">
        <button
          type="button"
          onClick={handleClearEffect}
          aria-label="Clear effect"
          title="None"
          className={`w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer border ${
            isNoneSelected
              ? 'bg-white text-black border-white'
              : 'bg-[#1c1d22] text-zinc-300 border-white/10 hover:text-white'
          }`}
        >
          <Ban className="w-3.5 h-3.5" />
        </button>

        <div
          style={{ WebkitOverflowScrolling: 'touch' }}
          className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x"
        >
          {FILMORA_EFFECT_CATEGORIES.map((cat) => {
            const isActive = cat.id === activeCategoryId && !trimmedQuery;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className={`relative px-2 h-8 inline-flex items-center text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#00e676] font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200 font-normal'
                }`}
              >
                <span>{cat.name}</span>
                {isActive && (
                  <span className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#00e676] rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4-COLUMN EFFECTS GRID - FIXED 120PX CARDS, STABLE KEYS, VERTICAL SCROLL */}
      <div
        ref={gridRef}
        key={listKey}
        className={`grid grid-cols-4 auto-rows-[120px] gap-x-2 gap-y-2.5 overflow-y-auto overscroll-contain pr-0.5 ${
          fillHeight ? 'flex-1 min-h-0' : 'h-[288px]'
        }`}
      >
        {displayedEffects.map((fx) => (
          <EffectGridCard
            key={fx.id}
            fx={fx}
            isSelected={currentId === fx.id}
            onSelect={handleSelectEffect}
          />
        ))}

        {displayedEffects.length === 0 && (
          <div className="col-span-full py-8 text-center text-xs text-zinc-400">
            No effects found for &ldquo;{searchQuery}&rdquo;
          </div>
        )}
      </div>
    </div>
  );
};

export const FilmoraEffectsBrowser = memo(FilmoraEffectsBrowserInner);
