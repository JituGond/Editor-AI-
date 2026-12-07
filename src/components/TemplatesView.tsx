import React, { useState } from 'react';
import { Play, Search } from 'lucide-react';
import { CatalogCardItem } from '../types/editor';
import { TranslationBundle } from '../i18n/translations';
import { PRO_TEMPLATES_40 } from '../data/filtersAndTemplatesCatalog';
import { CardVisual } from './CardVisual';

interface TemplatesViewProps {
  t: TranslationBundle;
  onUseTemplate: (card: CatalogCardItem) => void;
}

type TemplateFilter =
  | 'all'
  | 'travel-vlogs'
  | 'daily-life'
  | 'product-ads'
  | 'beauty'
  | 'fashion';

export const TemplatesView: React.FC<TemplatesViewProps> = ({ t, onUseTemplate }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TemplateFilter>('all');

  const filtered = PRO_TEMPLATES_40.filter((item) => {
    const matchesCategory = filter === 'all' || item.category === filter;
    const title = item.fallbackTitle.toLowerCase();
    const matchesSearch =
      !query.trim() ||
      title.includes(query.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-black text-white pb-24">
      <div className="max-w-6xl mx-auto px-4 pt-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-display font-bold">{t.nav.templates}</h1>
            <p className="text-xs text-zinc-400">
              {PRO_TEMPLATES_40.length} Pro Templates · Click any template to edit
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Travel, Daily Life, Ads, Beauty..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#14161A] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00E5B0]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {(
            [
              { id: 'all', label: `All (${PRO_TEMPLATES_40.length})` },
              { id: 'travel-vlogs', label: 'Travel Vlogs' },
              { id: 'daily-life', label: 'Daily Life' },
              { id: 'product-ads', label: 'Product Ads' },
              { id: 'beauty', label: 'Beauty' },
              { id: 'fashion', label: 'Fashion' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                filter === tab.id
                  ? 'bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black'
                  : 'bg-[#14161A] text-zinc-300 border border-white/10 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {filtered.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onUseTemplate(card)}
              className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#14161A] border border-white/10 hover:border-[#00E5B0]/60 group text-left cursor-pointer"
            >
              <CardVisual
                id={card.id}
                image={card.image}
                gradient={card.gradient}
                alt={card.fallbackTitle}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
              <div className="absolute inset-0 flex items-center justify-center opacity-85 group-hover:opacity-100">
                <div className="w-10 h-10 rounded-full bg-black/55 border border-white/25 flex items-center justify-center group-hover:bg-[#00E5B0] group-hover:text-black transition-colors">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-3">
                <p className="text-sm font-display font-semibold text-white truncate">
                  {card.fallbackTitle}
                </p>
                <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                  {card.subtitle} · {card.durationSec}s
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
