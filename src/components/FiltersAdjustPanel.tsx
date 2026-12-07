import React, { useState } from 'react';
import { Check, RotateCcw, Sliders, Sparkles } from 'lucide-react';
import { ProjectDraft, TimelineClip, VideoEffects } from '../types/editor';
import {
  FILTER_CATEGORIES,
  FilterCategory,
  PRO_FILTERS_CATALOG,
  PRO_PRESETS_CATALOG,
  ProFilterItem,
} from '../data/filtersAndTemplatesCatalog';

export type FiltersAdjustTab = 'presets' | 'filters' | 'adjust';

interface FiltersAdjustPanelProps {
  initialTab?: FiltersAdjustTab;
  project: ProjectDraft;
  selectedClip: TimelineClip | null;
  onUpdateProject: (updated: ProjectDraft) => void;
  onToast: (msg: string) => void;
}

const PALETTE_OPTIONS: Array<{
  id: NonNullable<VideoEffects['adjustPaletteTint']>;
  label: string;
  swatch: string;
}> = [
  { id: 'none', label: 'None', swatch: '#27272a' },
  { id: 'warm', label: 'Warm', swatch: '#f59e0b' },
  { id: 'cool', label: 'Cool', swatch: '#38bdf8' },
  { id: 'rose', label: 'Rose', swatch: '#f472b6' },
  { id: 'emerald', label: 'Emerald', swatch: '#10b981' },
  { id: 'amber', label: 'Amber', swatch: '#d97706' },
  { id: 'violet', label: 'Violet', swatch: '#8b5cf6' },
];

type AdjustKey =
  | 'adjustExposure'
  | 'adjustContrast'
  | 'adjustBrightness'
  | 'adjustSaturation'
  | 'adjustSharpness'
  | 'adjustHighlight'
  | 'adjustShadow'
  | 'adjustTemp'
  | 'adjustTone'
  | 'adjustVignette'
  | 'adjustHslHue'
  | 'adjustColorCorrection';

const ADJUST_SLIDERS: Array<{
  key: AdjustKey;
  label: string;
  min: number;
  max: number;
  defaultVal: number;
}> = [
  { key: 'adjustExposure', label: 'Exposure', min: -50, max: 50, defaultVal: 0 },
  { key: 'adjustContrast', label: 'Contrast', min: -50, max: 50, defaultVal: 0 },
  { key: 'adjustBrightness', label: 'Brightness', min: -50, max: 50, defaultVal: 0 },
  { key: 'adjustSaturation', label: 'Saturation', min: -50, max: 50, defaultVal: 0 },
  { key: 'adjustSharpness', label: 'Sharpness', min: 0, max: 100, defaultVal: 0 },
  { key: 'adjustHighlight', label: 'Highlight', min: -50, max: 50, defaultVal: 0 },
  { key: 'adjustShadow', label: 'Shadow', min: -50, max: 50, defaultVal: 0 },
  { key: 'adjustTemp', label: 'Temperature', min: -50, max: 50, defaultVal: 0 },
  { key: 'adjustTone', label: 'Tone', min: -50, max: 50, defaultVal: 0 },
  { key: 'adjustVignette', label: 'Vignette', min: 0, max: 100, defaultVal: 0 },
  { key: 'adjustHslHue', label: 'HSL', min: -180, max: 180, defaultVal: 0 },
  { key: 'adjustColorCorrection', label: 'Color Correction', min: 0, max: 100, defaultVal: 0 },
];

export const FiltersAdjustPanel: React.FC<FiltersAdjustPanelProps> = ({
  initialTab = 'filters',
  project,
  selectedClip,
  onUpdateProject,
  onToast,
}) => {
  const [tab, setTab] = useState<FiltersAdjustTab>(initialTab);
  const [activeCategory, setActiveCategory] = useState<FilterCategory>(
    (project.effects.proFilterCategory as FilterCategory) || 'Trending'
  );
  const [selectedAdjustKey, setSelectedAdjustKey] = useState<AdjustKey | 'adjustPaletteTint'>(
    'adjustExposure'
  );

  const applyAll = project.effects.proFilterApplyAll !== false;
  const activeFilterId = applyAll
    ? project.effects.proFilterId
    : selectedClip?.clipFilterId || project.effects.proFilterId;
  const currentIntensity = applyAll
    ? (project.effects.proFilterIntensity ?? 85)
    : (selectedClip?.clipFilterIntensity ?? project.effects.proFilterIntensity ?? 85);

  const categoryFilters = PRO_FILTERS_CATALOG.filter((f) => f.category === activeCategory);

  const handleSelectFilter = (item: ProFilterItem | null) => {
    const now = Date.now();
    if (!item) {
      if (applyAll) {
        onUpdateProject({
          ...project,
          updatedAt: now,
          clips: project.clips.map((c) => ({
            ...c,
            clipFilterId: undefined,
            clipFilterCss: undefined,
            clipFilterIntensity: undefined,
          })),
          effects: {
            ...project.effects,
            proFilterId: undefined,
            proFilterCss: undefined,
          },
        });
      } else if (selectedClip) {
        onUpdateProject({
          ...project,
          updatedAt: now,
          clips: project.clips.map((c) =>
            c.id === selectedClip.id
              ? { ...c, clipFilterId: undefined, clipFilterCss: undefined }
              : c
          ),
          effects: {
            ...project.effects,
            proFilterId: undefined,
            proFilterCss: undefined,
          },
        });
      }
      onToast('Filter Cleared');
      return;
    }

    if (applyAll) {
      onUpdateProject({
        ...project,
        updatedAt: now,
        clips: project.clips.map((c) => ({
          ...c,
          clipFilterId: item.id,
          clipFilterCss: item.cssFilter,
          clipFilterIntensity: currentIntensity,
        })),
        effects: {
          ...project.effects,
          proFilterId: item.id,
          proFilterCategory: item.category,
          proFilterCss: item.cssFilter,
          proFilterIntensity: currentIntensity,
          proFilterApplyAll: true,
        },
      });
    } else if (selectedClip) {
      onUpdateProject({
        ...project,
        updatedAt: now,
        clips: project.clips.map((c) =>
          c.id === selectedClip.id
            ? {
                ...c,
                clipFilterId: item.id,
                clipFilterCss: item.cssFilter,
                clipFilterIntensity: currentIntensity,
              }
            : c
        ),
        effects: {
          ...project.effects,
          proFilterId: item.id,
          proFilterCategory: item.category,
          proFilterApplyAll: false,
        },
      });
    }
    onToast(`Filter: ${item.name}`);
  };

  const handleIntensityChange = (val: number) => {
    const now = Date.now();
    if (applyAll) {
      onUpdateProject({
        ...project,
        updatedAt: now,
        clips: project.clips.map((c) => ({ ...c, clipFilterIntensity: val })),
        effects: {
          ...project.effects,
          proFilterIntensity: val,
        },
      });
    } else if (selectedClip) {
      onUpdateProject({
        ...project,
        updatedAt: now,
        clips: project.clips.map((c) =>
          c.id === selectedClip.id ? { ...c, clipFilterIntensity: val } : c
        ),
        effects: {
          ...project.effects,
          proFilterIntensity: val,
        },
      });
    }
  };

  const handleToggleApplyAll = (checked: boolean) => {
    onUpdateProject({
      ...project,
      updatedAt: Date.now(),
      effects: {
        ...project.effects,
        proFilterApplyAll: checked,
      },
    });
  };

  const handleAdjustChange = (key: AdjustKey, val: number) => {
    onUpdateProject({
      ...project,
      updatedAt: Date.now(),
      effects: {
        ...project.effects,
        [key]: val,
      },
    });
  };

  const handleResetAllAdjust = () => {
    onUpdateProject({
      ...project,
      updatedAt: Date.now(),
      effects: {
        ...project.effects,
        adjustExposure: 0,
        adjustContrast: 0,
        adjustBrightness: 0,
        adjustSaturation: 0,
        adjustSharpness: 0,
        adjustHighlight: 0,
        adjustShadow: 0,
        adjustTemp: 0,
        adjustTone: 0,
        adjustVignette: 0,
        adjustHslHue: 0,
        adjustPaletteTint: 'none',
        adjustColorCorrection: 0,
      },
    });
    onToast('All Adjust Sliders Reset');
  };

  return (
    <div className="space-y-3 text-xs text-white">
      {/* Top Tabs: Presets | Filters | Adjust */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'presets', label: 'Presets' },
              { id: 'filters', label: 'Filters' },
              { id: 'adjust', label: 'Adjust' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 rounded-xl font-display font-bold text-xs cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black'
                  : 'bg-[#1b1d24] text-zinc-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'adjust' && (
          <button
            type="button"
            onClick={handleResetAllAdjust}
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-200 text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* PRESETS TAB */}
      {tab === 'presets' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {PRO_PRESETS_CATALOG.map((preset) => {
              const active = project.effects.proFilterId === preset.proFilterId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      effects: {
                        ...project.effects,
                        ...preset.effectsPatch,
                        proFilterId: preset.proFilterId,
                        proFilterCss: preset.proFilterCss,
                        proFilterIntensity: 85,
                        proFilterApplyAll: true,
                      },
                    });
                    onToast(`Preset: ${preset.name}`);
                  }}
                  className={`rounded-xl overflow-hidden border text-left cursor-pointer transition-all ${
                    active ? 'border-[#00E5B0] ring-1 ring-[#00E5B0]' : 'border-white/10 hover:border-white/30'
                  } bg-[#16181f]`}
                >
                  <div className="h-16 overflow-hidden relative bg-black">
                    <img
                      src={preset.thumbnail}
                      alt={preset.name}
                      style={{ filter: preset.proFilterCss }}
                      className="w-full h-full object-cover"
                    />
                    {active && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#00E5B0] text-black flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="p-1.5">
                    <p className="text-[11px] font-bold text-white truncate">{preset.name}</p>
                    <p className="text-[9px] text-zinc-400 truncate">{preset.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* FILTERS TAB: 15 Categories + Real Thumbnail Preview + Intensity Slider 0-100 + Apply To All */}
      {tab === 'filters' && (
        <div className="space-y-2.5">
          {/* 15 Categories Row */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {FILTER_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeCategory === cat
                    ? 'bg-white text-black'
                    : 'bg-[#181a20] text-zinc-300 border border-white/10 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Real Thumbnail Filter Cards */}
          <div className="flex items-start gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => handleSelectFilter(null)}
              className={`w-[72px] shrink-0 rounded-xl overflow-hidden border cursor-pointer ${
                !activeFilterId ? 'border-[#00E5B0]' : 'border-white/10'
              } bg-[#181a20]`}
            >
              <div className="h-[68px] flex items-center justify-center text-zinc-400 text-lg font-bold">
                ⊘
              </div>
              <p className="text-[10px] font-medium text-center py-1 truncate px-1">Original</p>
            </button>

            {categoryFilters.map((item) => {
              const isSelected = activeFilterId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectFilter(item)}
                  className={`w-[76px] shrink-0 rounded-xl overflow-hidden border cursor-pointer transition-all ${
                    isSelected ? 'border-[#00E5B0] ring-1 ring-[#00E5B0]' : 'border-white/10 hover:border-white/30'
                  } bg-[#181a20]`}
                >
                  <div className="h-[68px] relative overflow-hidden bg-black">
                    <img
                      src={item.thumbnail}
                      alt={item.name}
                      style={{ filter: item.cssFilter }}
                      className="w-full h-full object-cover"
                    />
                    {isSelected && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#00E5B0] text-black flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] font-semibold text-white text-center py-1 truncate px-1">
                    {item.name}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Intensity Slider (0-100) + Apply To All Checkbox */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-black/55 border border-white/10 rounded-xl px-3 py-2">
            <div className="flex items-center gap-2.5 flex-1 min-w-[180px]">
              <span className="text-[11px] font-semibold text-zinc-300 shrink-0">Intensity</span>
              <input
                type="range"
                min={0}
                max={100}
                value={currentIntensity}
                onChange={(e) => handleIntensityChange(Number(e.target.value))}
                className="flex-1 accent-[#00E5B0]"
              />
              <span className="font-mono-tabular text-[#00E5B0] font-bold w-8 text-right">
                {currentIntensity}
              </span>
            </div>

            <label className="flex items-center gap-1.5 cursor-pointer select-none shrink-0">
              <input
                type="checkbox"
                checked={applyAll}
                onChange={(e) => handleToggleApplyAll(e.target.checked)}
                className="accent-[#00E5B0] w-4 h-4 cursor-pointer"
              />
              <span className="text-[11px] font-semibold text-zinc-200">Apply To All</span>
            </label>
          </div>
        </div>
      )}

      {/* ADJUST TAB: All 13 Live Controls */}
      {tab === 'adjust' && (
        <div className="space-y-3">
          {/* Selected Slider Control on Top for Instant Live Tweaking */}
          <div className="bg-black/60 border border-white/10 rounded-xl p-2.5 space-y-2">
            {selectedAdjustKey === 'adjustPaletteTint' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#00E5B0] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Color Palette
                  </span>
                  <span className="text-zinc-400 uppercase">
                    {project.effects.adjustPaletteTint || 'none'}
                  </span>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {PALETTE_OPTIONS.map((pal) => {
                    const active = (project.effects.adjustPaletteTint || 'none') === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() =>
                          onUpdateProject({
                            ...project,
                            updatedAt: Date.now(),
                            effects: { ...project.effects, adjustPaletteTint: pal.id },
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 shrink-0 cursor-pointer ${
                          active ? 'border-[#00E5B0] bg-[#00E5B0]/15 text-white' : 'border-white/10 bg-[#181a20] text-zinc-300'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/30"
                          style={{ backgroundColor: pal.swatch }}
                        />
                        <span className="text-[11px] font-medium">{pal.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              (() => {
                const activeMeta =
                  ADJUST_SLIDERS.find((s) => s.key === selectedAdjustKey) || ADJUST_SLIDERS[0];
                const curVal = Number(project.effects[activeMeta.key] ?? activeMeta.defaultVal);
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#00E5B0] flex items-center gap-1">
                        <Sliders className="w-3.5 h-3.5" /> {activeMeta.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular font-bold text-white">{curVal}</span>
                        {curVal !== activeMeta.defaultVal && (
                          <button
                            type="button"
                            onClick={() => handleAdjustChange(activeMeta.key, activeMeta.defaultVal)}
                            className="text-[10px] text-zinc-400 hover:text-white underline cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={activeMeta.min}
                      max={activeMeta.max}
                      value={curVal}
                      onChange={(e) => handleAdjustChange(activeMeta.key, Number(e.target.value))}
                      className="w-full accent-[#00E5B0]"
                    />
                  </div>
                );
              })()
            )}
          </div>

          {/* All 13 Adjust Buttons Grid (Horizontal Scrollable Row) */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {ADJUST_SLIDERS.map((tool) => {
              const val = Number(project.effects[tool.key] ?? tool.defaultVal);
              const isSelected = selectedAdjustKey === tool.key;
              const isModified = val !== tool.defaultVal;
              return (
                <button
                  key={tool.key}
                  type="button"
                  onClick={() => setSelectedAdjustKey(tool.key)}
                  className={`px-3 py-2 rounded-xl border shrink-0 text-center min-w-[82px] cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#00E5B0]/20 border-[#00E5B0] text-white'
                      : isModified
                      ? 'bg-[#1a2224] border-[#00E5B0]/40 text-zinc-100'
                      : 'bg-[#16181f] border-white/10 text-zinc-300 hover:border-white/25'
                  }`}
                >
                  <p className="text-[11px] font-semibold whitespace-nowrap">{tool.label}</p>
                  <p className="text-[10px] font-mono-tabular text-[#00E5B0] mt-0.5">{val}</p>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSelectedAdjustKey('adjustPaletteTint')}
              className={`px-3 py-2 rounded-xl border shrink-0 text-center min-w-[92px] cursor-pointer transition-colors ${
                selectedAdjustKey === 'adjustPaletteTint'
                  ? 'bg-[#00E5B0]/20 border-[#00E5B0] text-white'
                  : project.effects.adjustPaletteTint && project.effects.adjustPaletteTint !== 'none'
                  ? 'bg-[#1a2224] border-[#00E5B0]/40 text-zinc-100'
                  : 'bg-[#16181f] border-white/10 text-zinc-300 hover:border-white/25'
              }`}
            >
              <p className="text-[11px] font-semibold whitespace-nowrap">Color Palette</p>
              <p className="text-[10px] font-mono-tabular text-[#00E5B0] mt-0.5 uppercase">
                {project.effects.adjustPaletteTint || 'none'}
              </p>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
