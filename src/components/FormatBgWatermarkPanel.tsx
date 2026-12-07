import React, { useRef } from 'react';
import { Check, Image as ImageIcon, Maximize2, Palette, Type, Upload } from 'lucide-react';
import { AspectRatio, ProjectDraft, WatermarkPosition } from '../types/editor';
import { GENERATED_IMAGES } from '../data/filmoraCatalog';

export type CanvasSettingMode = 'format' | 'background' | 'watermark';

interface FormatBgWatermarkPanelProps {
  mode: CanvasSettingMode;
  project: ProjectDraft;
  onUpdateProject: (updated: ProjectDraft) => void;
  onToast: (msg: string) => void;
}

const RATIO_OPTIONS: Array<{ id: AspectRatio; label: string; sub: string }> = [
  { id: 'original', label: 'Original', sub: 'Auto' },
  { id: '16:9', label: '16:9', sub: 'YouTube' },
  { id: '9:16', label: '9:16', sub: 'Reels / Shorts' },
  { id: '1:1', label: '1:1', sub: 'Square' },
  { id: '4:3', label: '4:3', sub: 'Classic TV' },
  { id: '3:4', label: '3:4', sub: 'Portrait' },
];

const BG_COLOR_SWATCHES = [
  '#000000',
  '#111827',
  '#064e3b',
  '#1e1b4b',
  '#7c2d12',
  '#831843',
  '#f8fafc',
  '#fef3c7',
];

const BG_PRESET_IMAGES = [
  { id: 'bg-travel', label: 'Coastline', url: GENERATED_IMAGES.travelVlog },
  { id: 'bg-cyber', label: 'Neon', url: '/src/assets/images/fx_glitch_cyber_portrait_1796285431750.jpg' },
  { id: 'bg-winter', label: 'Winter', url: '/src/assets/images/fx_holiday_bokeh_lights_1796285436771.jpg' },
  { id: 'bg-fire', label: 'Embers', url: '/src/assets/images/fx_fire_explosion_sparks_1796285432093.jpg' },
  { id: 'bg-love', label: 'Mist', url: '/src/assets/images/fx_nature_mist_waterfall_1796285433210.jpg' },
];

const WM_POSITIONS: Array<{ id: WatermarkPosition; label: string }> = [
  { id: 'tl', label: 'Top Left' },
  { id: 'tr', label: 'Top Right' },
  { id: 'center', label: 'Center' },
  { id: 'bl', label: 'Bottom Left' },
  { id: 'br', label: 'Bottom Right' },
];

export const FormatBgWatermarkPanel: React.FC<FormatBgWatermarkPanelProps> = ({
  mode,
  project,
  onUpdateProject,
  onToast,
}) => {
  const bgImgInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const bgMode = project.effects.bgMode || 'none';
  const wmEnabled = Boolean(project.effects.customWatermarkEnabled);
  const wmType = project.effects.customWatermarkType || 'text';
  const wmPos = project.effects.customWatermarkPosition || 'br';

  const handleUploadBgImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUpdateProject({
      ...project,
      updatedAt: Date.now(),
      effects: {
        ...project.effects,
        bgMode: 'image',
        bgImageUrl: url,
      },
    });
    onToast(`Background Image: ${file.name}`);
  };

  const handleUploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUpdateProject({
      ...project,
      updatedAt: Date.now(),
      effects: {
        ...project.effects,
        customWatermarkEnabled: true,
        customWatermarkType: 'logo',
        customWatermarkLogoUrl: url,
      },
    });
    onToast(`Logo Watermark: ${file.name}`);
  };

  return (
    <div className="space-y-3 text-xs text-white">
      <input
        ref={bgImgInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadBgImage}
        className="sr-only"
      />
      <input
        ref={logoInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadLogo}
        className="sr-only"
      />

      {/* FORMAT: 16:9, 9:16, 1:1, 4:3, 3:4 + Fit/Fill */}
      {mode === 'format' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-zinc-400 flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5 text-[#00E5B0]" />
              <span>Select Canvas Aspect Ratio</span>
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateProject({
                  ...project,
                  updatedAt: Date.now(),
                  scaleMode: (project.scaleMode || 'fit') === 'fit' ? 'fill' : 'fit',
                })
              }
              className="px-2.5 py-1 rounded-lg bg-[#1b1e26] border border-white/15 text-[11px] font-bold text-[#00E5B0] cursor-pointer"
            >
              Scale: {(project.scaleMode || 'fit') === 'fit' ? 'Fit' : 'Fill'}
            </button>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {RATIO_OPTIONS.map((ar) => {
              const active = project.aspectRatio === ar.id;
              return (
                <button
                  key={ar.id}
                  type="button"
                  onClick={() => {
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      aspectRatio: ar.id,
                    });
                    onToast(`Format changed to ${ar.label}`);
                  }}
                  className={`py-2.5 px-2 rounded-xl border text-center cursor-pointer transition-all ${
                    active
                      ? 'bg-[#00E5B0]/20 border-[#00E5B0] text-white'
                      : 'bg-[#171920] border-white/10 text-zinc-300 hover:border-white/30'
                  }`}
                >
                  <p className="text-xs font-mono-tabular font-bold">{ar.label}</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5">{ar.sub}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* BACKGROUND: Color, Blur, Image */}
      {mode === 'background' && (
        <div className="space-y-3">
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                { id: 'none', label: 'None' },
                { id: 'color', label: 'Color' },
                { id: 'blur', label: 'Blur' },
                { id: 'image', label: 'Image' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onUpdateProject({
                    ...project,
                    updatedAt: Date.now(),
                    effects: {
                      ...project.effects,
                      bgMode: opt.id,
                      bgColor: project.effects.bgColor || '#1e1b4b',
                      bgBlur: project.effects.bgBlur ?? 18,
                      bgImageUrl:
                        opt.id === 'image'
                          ? project.effects.bgImageUrl || BG_PRESET_IMAGES[0].url
                          : project.effects.bgImageUrl,
                    },
                  })
                }
                className={`py-2 rounded-xl border font-semibold cursor-pointer ${
                  bgMode === opt.id
                    ? 'bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black border-transparent'
                    : 'bg-[#171920] border-white/10 text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {bgMode === 'color' && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <Palette className="w-4 h-4 text-[#00E5B0] shrink-0" />
              {BG_COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() =>
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      effects: { ...project.effects, bgMode: 'color', bgColor: hex },
                    })
                  }
                  style={{ backgroundColor: hex }}
                  className={`w-8 h-8 rounded-lg border shrink-0 cursor-pointer flex items-center justify-center ${
                    project.effects.bgColor === hex ? 'border-[#00E5B0] ring-2 ring-[#00E5B0]' : 'border-white/25'
                  }`}
                >
                  {project.effects.bgColor === hex && (
                    <Check className="w-3.5 h-3.5 text-[#00E5B0]" />
                  )}
                </button>
              ))}
              <input
                type="color"
                value={project.effects.bgColor || '#1e1b4b'}
                onChange={(e) =>
                  onUpdateProject({
                    ...project,
                    updatedAt: Date.now(),
                    effects: { ...project.effects, bgMode: 'color', bgColor: e.target.value },
                  })
                }
                aria-label="Pick background color"
                className="w-8 h-8 rounded-lg bg-transparent cursor-pointer shrink-0"
              />
            </div>
          )}

          {bgMode === 'blur' && (
            <div className="flex items-center gap-3 bg-black/50 border border-white/10 rounded-xl px-3 py-2">
              <span className="text-[11px] text-zinc-300">Blur Strength</span>
              <input
                type="range"
                min={4}
                max={30}
                value={project.effects.bgBlur ?? 18}
                onChange={(e) =>
                  onUpdateProject({
                    ...project,
                    updatedAt: Date.now(),
                    effects: {
                      ...project.effects,
                      bgMode: 'blur',
                      bgBlur: Number(e.target.value),
                    },
                  })
                }
                className="flex-1 accent-[#00E5B0]"
              />
              <span className="font-mono-tabular text-[#00E5B0]">{project.effects.bgBlur ?? 18}px</span>
            </div>
          )}

          {bgMode === 'image' && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => bgImgInputRef.current?.click()}
                className="w-16 h-14 rounded-xl border border-dashed border-[#00E5B0]/60 bg-[#00E5B0]/10 flex flex-col items-center justify-center gap-1 shrink-0 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#00E5B0]" />
                <span className="text-[9px] font-bold text-[#00E5B0]">Upload</span>
              </button>
              {BG_PRESET_IMAGES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onUpdateProject({
                      ...project,
                      updatedAt: Date.now(),
                      effects: { ...project.effects, bgMode: 'image', bgImageUrl: item.url },
                    })
                  }
                  className={`w-16 h-14 rounded-xl overflow-hidden border shrink-0 cursor-pointer relative ${
                    project.effects.bgImageUrl === item.url
                      ? 'border-[#00E5B0] ring-1 ring-[#00E5B0]'
                      : 'border-white/15'
                  }`}
                >
                  <img src={item.url} alt={item.label} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* WATERMARK: Add Text / Logo Watermark with Position Control */}
      {mode === 'watermark' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={wmEnabled}
                onChange={(e) =>
                  onUpdateProject({
                    ...project,
                    updatedAt: Date.now(),
                    effects: {
                      ...project.effects,
                      customWatermarkEnabled: e.target.checked,
                      customWatermarkText:
                        project.effects.customWatermarkText || '@MyChannel',
                      customWatermarkPosition: project.effects.customWatermarkPosition || 'br',
                    },
                  })
                }
                className="accent-[#00E5B0] w-4 h-4"
              />
              <span className="font-bold">Show Custom Watermark</span>
            </label>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateProject({
                    ...project,
                    updatedAt: Date.now(),
                    effects: {
                      ...project.effects,
                      customWatermarkEnabled: true,
                      customWatermarkType: 'text',
                      customWatermarkText: project.effects.customWatermarkText || '@MyChannel',
                    },
                  })
                }
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer font-semibold ${
                  wmType === 'text' ? 'bg-white text-black' : 'bg-[#1a1c24] text-zinc-300'
                }`}
              >
                <Type className="w-3 h-3" />
                <span>Text</span>
              </button>
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer font-semibold ${
                  wmType === 'logo' ? 'bg-white text-black' : 'bg-[#1a1c24] text-zinc-300'
                }`}
              >
                <ImageIcon className="w-3 h-3" />
                <span>Logo</span>
              </button>
            </div>
          </div>

          {wmType === 'text' ? (
            <input
              type="text"
              value={project.effects.customWatermarkText ?? '@MyChannel'}
              onChange={(e) =>
                onUpdateProject({
                  ...project,
                  updatedAt: Date.now(),
                  effects: {
                    ...project.effects,
                    customWatermarkEnabled: true,
                    customWatermarkType: 'text',
                    customWatermarkText: e.target.value,
                  },
                })
              }
              placeholder="Enter watermark text (e.g. @YourBrand)"
              className="w-full h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white focus:outline-none focus:border-[#00E5B0]"
            />
          ) : (
            <div className="flex items-center justify-between gap-2 bg-black/50 border border-white/10 rounded-xl px-3 py-2">
              <span className="text-[11px] text-zinc-300 truncate">
                {project.effects.customWatermarkLogoUrl ? 'Logo uploaded & active' : 'No logo selected yet'}
              </span>
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="px-2.5 py-1 rounded-lg bg-[#00E5B0] text-black text-[11px] font-bold cursor-pointer shrink-0"
              >
                Upload Logo
              </button>
            </div>
          )}

          {/* Position Control */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {WM_POSITIONS.map((pos) => (
              <button
                key={pos.id}
                type="button"
                onClick={() =>
                  onUpdateProject({
                    ...project,
                    updatedAt: Date.now(),
                    effects: {
                      ...project.effects,
                      customWatermarkEnabled: true,
                      customWatermarkPosition: pos.id,
                    },
                  })
                }
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  wmPos === pos.id
                    ? 'bg-[#00E5B0] text-black'
                    : 'bg-[#171920] text-zinc-300 border border-white/10'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 bg-black/45 border border-white/10 rounded-xl px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-zinc-400">Size</span>
              <input
                type="range"
                min={12}
                max={48}
                value={project.effects.customWatermarkSize ?? 20}
                onChange={(e) =>
                  onUpdateProject({
                    ...project,
                    updatedAt: Date.now(),
                    effects: {
                      ...project.effects,
                      customWatermarkEnabled: true,
                      customWatermarkSize: Number(e.target.value),
                    },
                  })
                }
                className="flex-1 accent-[#00E5B0]"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-zinc-400">Opacity</span>
              <input
                type="range"
                min={15}
                max={100}
                value={project.effects.customWatermarkOpacity ?? 80}
                onChange={(e) =>
                  onUpdateProject({
                    ...project,
                    updatedAt: Date.now(),
                    effects: {
                      ...project.effects,
                      customWatermarkEnabled: true,
                      customWatermarkOpacity: Number(e.target.value),
                    },
                  })
                }
                className="flex-1 accent-[#00E5B0]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
