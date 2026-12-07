import React, { memo, useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import {
  ALL_FILMORA_STICKERS_FLAT,
  FILMORA_STICKERS_BY_CATEGORY,
  FILMORA_STICKER_CATEGORIES,
  FilmoraStickerItem,
  StickerCategoryId,
} from '../data/filmoraStickers';

interface FilmoraStickerBrowserProps {
  activeStickerId?: string;
  onSelectSticker: (sticker: FilmoraStickerItem) => void;
  onClose: () => void;
}

interface StickerCardProps {
  sticker: FilmoraStickerItem;
  isSelected: boolean;
  onSelect: (sticker: FilmoraStickerItem) => void;
}

const StickerThumbnailCard = memo<StickerCardProps>(({ sticker, isSelected, onSelect }) => (
  <button
    type="button"
    onClick={() => onSelect(sticker)}
    title={sticker.name}
    className={`w-full aspect-square rounded-xl p-2 flex flex-col items-center justify-center bg-[#181a20] hover:bg-[#22252e] border transition-transform active:scale-90 cursor-pointer select-none relative ${
      isSelected ? 'border-[#00E5B0] ring-2 ring-[#00E5B0]/70' : 'border-white/10'
    }`}
  >
    <img
      src={sticker.imageUrl}
      alt={sticker.name}
      draggable={false}
      decoding="async"
      className="w-full h-full object-contain pointer-events-none select-none"
    />
    {isSelected && (
      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#00E5B0] text-black flex items-center justify-center shadow pointer-events-none">
        <Check className="w-2.5 h-2.5 stroke-[3]" />
      </span>
    )}
  </button>
));
StickerThumbnailCard.displayName = 'StickerThumbnailCard';

export const FilmoraStickerBrowser: React.FC<FilmoraStickerBrowserProps> = ({
  activeStickerId,
  onSelectSticker,
  onClose,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<StickerCategoryId>('Trending');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lastPickedId, setLastPickedId] = useState<string>(activeStickerId || '');

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const visibleStickers = useMemo(() => {
    if (!trimmedQuery) {
      return FILMORA_STICKERS_BY_CATEGORY[selectedCategory];
    }
    const terms = trimmedQuery.split(/[\s,]+/).filter(Boolean);
    return ALL_FILMORA_STICKERS_FLAT.filter((item) =>
      terms.some((term) => item.keywords.includes(term))
    );
  }, [selectedCategory, trimmedQuery]);

  const handlePick = (sticker: FilmoraStickerItem) => {
    setLastPickedId(sticker.id);
    onSelectSticker(sticker);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full text-white select-none">
      {/* Header Row: X | Stickers | Tick */}
      <div className="flex items-center justify-between pb-2 shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Stickers"
          className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-200 hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-sm font-display font-bold text-white tracking-wide">
          Stickers ({ALL_FILMORA_STICKERS_FLAT.length})
        </h2>

        <button
          type="button"
          onClick={onClose}
          aria-label="Done Stickers"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#00E5B0] hover:bg-white/10 cursor-pointer"
        >
          <Check className="w-5 h-5 stroke-[2.6]" />
        </button>
      </div>

      {/* Top Search Bar */}
      <div className="flex items-center gap-2 pb-2.5 shrink-0">
        <div className="flex-1 h-10 rounded-xl bg-[#1a1c22] border border-white/10 focus-within:border-[#00E5B0] px-3 flex items-center gap-2">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search stickers (love, fire, happy...)"
            aria-label="Search stickers"
            className="w-full bg-transparent text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="w-5 h-5 rounded-full bg-white/15 flex items-center justify-center text-white cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* 13 Categories Horizontal Scroll Row */}
      <div
        style={{ WebkitOverflowScrolling: 'touch' }}
        className="w-full flex flex-row flex-nowrap items-center gap-2 overflow-x-auto overflow-y-hidden no-scrollbar touch-pan-x pb-2.5 shrink-0 border-b border-white/10"
      >
        {FILMORA_STICKER_CATEGORIES.map((cat) => {
          const isActive = !trimmedQuery && selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory(cat);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[#00E5B0] text-black'
                  : 'bg-[#1a1c22] text-zinc-300 hover:text-white border border-white/10'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Stickers Image Thumbnail Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto pt-2.5 pb-4">
        {visibleStickers.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-xs text-zinc-400">
            No stickers found for &ldquo;{searchQuery}&rdquo;
          </div>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
            {visibleStickers.map((stk) => (
              <StickerThumbnailCard
                key={stk.id}
                sticker={stk}
                isSelected={lastPickedId === stk.id}
                onSelect={handlePick}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
