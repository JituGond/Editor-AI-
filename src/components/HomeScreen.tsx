import React, { useRef, useState } from 'react';
import {
  Crown,
  Plus,
  Play,
  Scissors,
  Captions,
  FileText,
  ChevronRight,
  Film,
  Globe,
  Rocket,
  Monitor,
  Smartphone,
  Clapperboard,
  Sparkles,
  Wand2,
  Eraser,
  Activity,
  Mic,
  Palette,
  Volume2,
  Waves,
  Gauge,
  Zap,
  Layers,
  MessageSquareQuote,
  Smile,
  Music,
  AudioLines,
  Crop,
  ImagePlus,
  Maximize2,
  Sparkle,
  LayoutTemplate,
  Mic2,
  Shirt,
  Languages,
  ScanFace,
  Crosshair,
  Wallpaper,
} from 'lucide-react';
import { AppLanguage, CatalogCardItem, ExtendedAIToolId, ToolId } from '../types/editor';
import { TranslationBundle } from '../i18n/translations';
import {
  AI_AUTOCUT_CARDS,
  ENTERTAINMENT_CARDS,
  GENERATED_IMAGES,
  MARKETING_CARDS,
  PRODUCT_ADS_CARDS,
  TRENDING_CARDS,
} from '../data/filmoraCatalog';
import { CardVisual } from './CardVisual';
import {
  CommonToolPanel,
  CommonToolStrip,
  CommonToolType,
  HomeStripToolId,
} from './CommonToolPanel';

export type Row2GalleryToolId =
  | 'commentary'
  | 'meme'
  | 'hook'
  | 'faceswap'
  | 'clipper'
  | 'broll'
  | 'tracking'
  | 'greenscreen';

interface HomeScreenProps {
  t: TranslationBundle;
  language: AppLanguage;
  isPro: boolean;
  onChangeLanguage: (lang: AppLanguage) => void;
  onOpenProModal: () => void;
  onOpenAICaptain: (focusBRoll?: boolean) => void;
  onOpenVideoToScript: () => void;
  onOpenLongEdit: () => void;
  onOpenShortEdit: () => void;
  onNewProject: () => void;
  onOpenMarketingModal: () => void;
  onSelectTool: (tool: ToolId) => void;
  onSelectExtendedTool: (tool: ExtendedAIToolId) => void;
  onOpenRow2GalleryTool: (tool: Row2GalleryToolId, file: File) => void;
  onLaunchWorkspaceTool: (
    tool: 'filters' | 'adjust' | 'format' | 'export' | 'trim' | 'background' | 'ultra-hd'
  ) => void;
  onOpenCardTemplate: (card: CatalogCardItem) => void;
  onGoToTemplates: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  t,
  language,
  isPro,
  onChangeLanguage,
  onOpenProModal,
  onOpenAICaptain,
  onOpenVideoToScript,
  onOpenLongEdit,
  onOpenShortEdit,
  onNewProject,
  onOpenMarketingModal,
  onSelectTool,
  onSelectExtendedTool,
  onOpenRow2GalleryTool,
  onLaunchWorkspaceTool,
  onOpenCardTemplate,
  onGoToTemplates,
}) => {
  const [activeTab, setActiveTab] = useState<'entertainment' | 'marketing'>('entertainment');
  const [activeCommonTool, setActiveCommonTool] = useState<CommonToolType | null>(null);

  const pendingGalleryToolRef = useRef<Row2GalleryToolId | null>(null);
  const photoGalleryInputRef = useRef<HTMLInputElement | null>(null);
  const videoGalleryInputRef = useRef<HTMLInputElement | null>(null);
  const bothGalleryInputRef = useRef<HTMLInputElement | null>(null);

  const pickFromGallery = (type: 'photo' | 'video' | 'both', tool: Row2GalleryToolId) => {
    pendingGalleryToolRef.current = tool;
    if (type === 'photo') {
      photoGalleryInputRef.current?.click();
    } else if (type === 'video') {
      videoGalleryInputRef.current?.click();
    } else {
      bothGalleryInputRef.current?.click();
    }
  };

  const handleGalleryInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const targetTool = pendingGalleryToolRef.current;
    pendingGalleryToolRef.current = null;
    if (file && targetTool) {
      onOpenRow2GalleryTool(targetTool, file);
    }
  };

  const handleOpenHomeStripTool = (tool: HomeStripToolId) => {
    if (tool === 'filters' || tool === 'adjust' || tool === 'format' || tool === 'export') {
      setActiveCommonTool(null);
      onLaunchWorkspaceTool(tool);
      return;
    }
    setActiveCommonTool((prev) => (prev === tool ? null : tool));
  };

  const activeTabCards = activeTab === 'entertainment' ? ENTERTAINMENT_CARDS : MARKETING_CARDS;

  const getCardTitle = (card: CatalogCardItem) => {
    const key = card.titleKey as keyof TranslationBundle['cards'];
    return t.cards[key] || card.fallbackTitle;
  };

  return (
    <div className="min-h-screen bg-black text-white pb-24 overflow-x-clip">
      <div className="max-w-6xl mx-auto px-4 pt-3 space-y-4">
        {/* TOP BAR: Left Crown Logo + Editor AI + Odia/EN/HI, Right Pro ₹99/month (or You Are Pro) + Try It */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20">
              <Crown className="w-5 h-5 text-black fill-black/80" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-white truncate">
                  {t.appName}
                </span>
                <span className="hidden sm:inline text-xs text-zinc-400 truncate">
                  · {t.viralSalesVideos}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Globe className="w-3 h-3 text-zinc-400 shrink-0" />
                <div className="flex items-center gap-1 text-[11px] font-medium">
                  {(
                    [
                      { code: 'or', label: 'ଓଡ଼ିଆ' },
                      { code: 'en', label: 'EN' },
                      { code: 'hi', label: 'हिं' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => onChangeLanguage(item.code)}
                      className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                        language === item.code
                          ? 'bg-white/15 text-[#00E5B0] font-semibold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* PRO Button on Top: ₹99/month OR You Are Pro Badge */}
            <button
              type="button"
              onClick={onOpenProModal}
              className={`h-9 px-3 rounded-xl font-display font-extrabold text-[11px] flex items-center gap-1.5 shrink-0 cursor-pointer transition-transform active:scale-95 ${
                isPro
                  ? 'bg-[#00E5B0]/15 border border-[#00E5B0] text-[#00E5B0]'
                  : 'bg-gradient-to-r from-amber-400 to-orange-500 text-black shadow-lg shadow-amber-500/20'
              }`}
            >
              <Crown className="w-3.5 h-3.5 fill-current" />
              <span>{isPro ? t.pro.youArePro : t.pro.topBtn}</span>
            </button>

            {/* Right side small video preview card with "Try it" button */}
            <button
              type="button"
              onClick={onOpenMarketingModal}
              className="hidden sm:flex items-center gap-2 bg-[#14161A] hover:bg-[#1C1F26] border border-white/10 rounded-xl p-1 pr-2.5 transition-colors shrink-0 cursor-pointer group"
            >
              <div className="relative w-8 h-9 rounded-lg overflow-hidden bg-zinc-900 shrink-0">
                <img
                  src={GENERATED_IMAGES.viralSales}
                  alt="Viral Sales Preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                  <Play className="w-3 h-3 text-white fill-white" />
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black text-xs font-bold whitespace-nowrap">
                {t.tryIt}
              </span>
            </button>
          </div>
        </header>

        {/* HERO BIG BUTTON: AI CAPTAIN - Full Auto Edit */}
        <section className="space-y-2.5">
          <button
            type="button"
            onClick={() => onOpenAICaptain(false)}
            className="w-full rounded-2xl bg-gradient-to-r from-[#00E5B0] via-[#00B8D9] to-[#0080FF] p-[1px] shadow-xl shadow-[#00E5B0]/15 active:scale-[0.99] transition-transform cursor-pointer"
          >
            <div className="w-full rounded-2xl bg-gradient-to-r from-[#00E5B0] via-[#00C2DB] to-[#0088FF] px-4 py-3.5 flex items-center justify-between gap-3 text-black">
              <div className="flex items-center gap-3 min-w-0 text-left">
                <div className="w-11 h-11 rounded-xl bg-black/15 flex items-center justify-center shrink-0">
                  <Rocket className="w-6 h-6 text-black" />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-base sm:text-lg leading-tight truncate">
                    {t.captain.title}
                  </p>
                  <p className="text-[11px] font-semibold text-black/80 truncate mt-0.5">
                    {t.captain.subtitle}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-black text-[#00E5B0] font-display font-extrabold text-xs shrink-0">
                GO
              </span>
            </div>
          </button>

          {/* 4 QUICK ACTION BUTTONS: Long Video Edit, Short Video Edit, Caption, B-Roll */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={onOpenLongEdit}
              className="h-12 rounded-xl bg-[#14161A] hover:bg-[#1C2027] border border-white/10 hover:border-[#00E5B0]/50 px-3 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
            >
              <Monitor className="w-4 h-4 text-[#00E5B0] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-display font-bold text-white truncate">
                  {t.quickActions.longVideoEdit}
                </p>
                <p className="text-[10px] text-zinc-400 font-mono-tabular">16:9 / Original</p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenShortEdit}
              className="h-12 rounded-xl bg-[#14161A] hover:bg-[#1C2027] border border-white/10 hover:border-[#0099FF]/50 px-3 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
            >
              <Smartphone className="w-4 h-4 text-[#0099FF] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-display font-bold text-white truncate">
                  {t.quickActions.shortVideoEdit}
                </p>
                <p className="text-[10px] text-zinc-400 font-mono-tabular">9:16 Reels</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectTool('ai-captions')}
              className="h-12 rounded-xl bg-[#14161A] hover:bg-[#1C2027] border border-white/10 hover:border-amber-400/50 px-3 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
            >
              <Captions className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-display font-bold text-white truncate">
                  {t.quickActions.caption}
                </p>
                <p className="text-[10px] text-zinc-400 truncate">ଓଡ଼ିଆ / EN / हिं</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenAICaptain(true)}
              className="h-12 rounded-xl bg-[#14161A] hover:bg-[#1C2027] border border-white/10 hover:border-[#00E5B0]/50 px-3 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
            >
              <Clapperboard className="w-4 h-4 text-[#00E5B0] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-display font-bold text-white truncate">
                  {t.quickActions.bRoll}
                </p>
                <p className="text-[10px] text-zinc-400 truncate">Auto Cutaways</p>
              </div>
            </button>
          </div>

          {/* Video To Script - Gameplay Analyzer Quick Launcher */}
          <button
            type="button"
            onClick={onOpenVideoToScript}
            className="w-full h-12 rounded-xl bg-[#111418] hover:bg-[#171C22] border border-[#00ff88]/35 hover:border-[#00ff88] px-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <FileText className="w-4 h-4 text-[#00ff88] shrink-0" />
              <span className="text-xs sm:text-sm font-display font-bold text-white truncate">
                Video To Script - Gameplay Analyzer
              </span>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#00ff88] to-[#00bfff] text-black text-[11px] font-bold shrink-0">
              Open
            </span>
          </button>

          {/* HOME PAGE - SINGLE 10-TOOL HORIZONTAL ROW */}
          <CommonToolStrip
            activeTool={activeCommonTool}
            variant="home"
            onOpenTool={handleOpenHomeStripTool}
          />

          {activeCommonTool && (
            <CommonToolPanel
              activeTool={activeCommonTool}
              onClose={() => setActiveCommonTool(null)}
            />
          )}
        </section>

        {/* BIG BUTTONS: New Project & Marketing Video */}
        <section className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onNewProject}
            className="h-12 sm:h-14 rounded-2xl bg-[#14161A] hover:bg-[#1C2028] border border-white/15 text-white font-display font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer px-4"
          >
            <span className="w-6 h-6 rounded-lg bg-[#00E5B0] text-black flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4 stroke-[2.6]" />
            </span>
            <span className="truncate">{t.newProject}</span>
          </button>

          <button
            type="button"
            onClick={onOpenMarketingModal}
            className="h-12 sm:h-14 rounded-2xl bg-white hover:bg-zinc-100 text-black font-display font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer px-4"
          >
            <span className="px-1.5 py-0.5 rounded-md bg-black text-white font-mono-tabular font-extrabold text-[11px] tracking-tight shrink-0">
              AD
            </span>
            <span className="truncate">{t.marketingVideo}</span>
          </button>
        </section>

        {/* 26 AI TOOLS IN ONLY ONE SINGLE HORIZONTAL LINE BELOW NEW PROJECT */}
        <section aria-label="26 AI Video Tools">
          <div
            style={{ WebkitOverflowScrolling: 'touch' }}
            className="w-full flex flex-row flex-nowrap items-start gap-2.5 overflow-x-auto overflow-y-hidden no-scrollbar touch-pan-x overscroll-x-contain py-1"
          >
            {[
              {
                id: 'ai-auto-cut',
                label: 'AI Auto Cut',
                icon: <Scissors className="w-5 h-5" />,
                onClick: () => onSelectTool('ai-auto-cut'),
              },
              {
                id: 'ai-ultra-hd',
                label: 'AI Ultra HD',
                icon: <Sparkles className="w-5 h-5" />,
                onClick: () => onSelectTool('ai-ultra-hd'),
              },
              {
                id: 'retouch',
                label: 'Retouch',
                icon: <Wand2 className="w-5 h-5" />,
                onClick: () => onSelectTool('retouch'),
              },
              {
                id: 'ai-remover',
                label: 'AI Remover',
                icon: <Eraser className="w-5 h-5" />,
                onClick: () => onSelectTool('ai-remover'),
              },
              {
                id: 'ai-captions',
                label: 'AI Captions',
                icon: <Captions className="w-5 h-5" />,
                onClick: () => onSelectTool('ai-captions'),
              },
              {
                id: 'stabilize',
                label: 'Stabilize',
                icon: <Activity className="w-5 h-5" />,
                onClick: () => onSelectTool('stabilize'),
              },
              {
                id: 'ai-voice-cloning',
                label: 'AI Voice Cloning',
                icon: <Mic className="w-5 h-5" />,
                onClick: () => onSelectTool('ai-voice-cloning'),
              },
              {
                id: 'color-correction',
                label: 'Color Correction',
                icon: <Palette className="w-5 h-5" />,
                onClick: () => onLaunchWorkspaceTool('adjust'),
              },
              {
                id: 'text-to-speech',
                label: 'Text-To-Speech',
                icon: <Volume2 className="w-5 h-5" />,
                onClick: () => onSelectTool('text-to-speech'),
              },
              {
                id: 'optical-flow',
                label: 'Optical Flow',
                icon: <Waves className="w-5 h-5" />,
                onClick: () => onSelectTool('optical-flow'),
              },
              {
                id: 'script-to-video',
                label: 'Script To Video',
                icon: <FileText className="w-5 h-5" />,
                onClick: () => onSelectTool('script-to-video'),
              },
              {
                id: 'speed',
                label: 'Speed',
                icon: <Gauge className="w-5 h-5" />,
                onClick: () => onLaunchWorkspaceTool('trim'),
              },
              {
                id: 'ai-enhance',
                label: 'AI Enhance',
                icon: <Zap className="w-5 h-5" />,
                onClick: () => onLaunchWorkspaceTool('ultra-hd'),
              },
              {
                id: 'background-remover',
                label: 'Background Remover',
                icon: <Layers className="w-5 h-5" />,
                onClick: () => onLaunchWorkspaceTool('background'),
              },
              {
                id: 'ai-talking-photo',
                label: 'AI Talking Photo',
                icon: <MessageSquareQuote className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-talking-photo'),
              },
              {
                id: 'ai-lip-sync',
                label: 'AI Lip Sync',
                icon: <Smile className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-lip-sync'),
              },
              {
                id: 'ai-music-gen',
                label: 'AI Music Gen',
                icon: <Music className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-music-gen'),
              },
              {
                id: 'ai-beat-sync',
                label: 'AI Beat Sync',
                icon: <AudioLines className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-beat-sync'),
              },
              {
                id: 'ai-auto-reframe',
                label: 'AI Auto Reframe',
                icon: <Crop className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-auto-reframe'),
              },
              {
                id: 'ai-background-gen',
                label: 'AI Background Gen',
                icon: <ImagePlus className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-background-gen'),
              },
              {
                id: 'ai-expand',
                label: 'AI Expand',
                icon: <Maximize2 className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-expand'),
              },
              {
                id: 'ai-denoise',
                label: 'AI Denoise',
                icon: <Sparkle className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-denoise'),
              },
              {
                id: 'ai-thumbnail',
                label: 'AI Thumbnail',
                icon: <LayoutTemplate className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-thumbnail'),
              },
              {
                id: 'ai-voice-changer',
                label: 'AI Voice Changer',
                icon: <Mic2 className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-voice-changer'),
              },
              {
                id: 'ai-outfit-hair',
                label: 'AI Outfit / AI Hair',
                icon: <Shirt className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-outfit-hair'),
              },
              {
                id: 'ai-dubbing',
                label: 'AI Dubbing',
                icon: <Languages className="w-5 h-5" />,
                onClick: () => onSelectExtendedTool('ai-dubbing'),
              },
            ].map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={tool.onClick}
                className="w-[76px] flex-none flex flex-col items-center justify-start gap-1.5 cursor-pointer select-none group"
              >
                <div className="w-12 h-12 rounded-full bg-[#14161A] border border-white/10 group-hover:border-[#00E5B0]/60 flex items-center justify-center text-zinc-100 group-hover:text-[#00E5B0] shrink-0 transition-colors">
                  {tool.icon}
                </div>
                <span className="w-full text-[11px] leading-tight font-medium text-zinc-200 group-hover:text-white text-center whitespace-nowrap overflow-hidden text-ellipsis block">
                  {tool.label}
                </span>
              </button>
            ))}
          </div>

          {/* Hidden Gallery-Only Pickers for Row 2 (Photo / Video / Both — No Generic Files) */}
          <input
            ref={photoGalleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleGalleryInputChange}
            className="sr-only"
          />
          <input
            ref={videoGalleryInputRef}
            type="file"
            accept="video/*"
            onChange={handleGalleryInputChange}
            className="sr-only"
          />
          <input
            ref={bothGalleryInputRef}
            type="file"
            accept="image/*,video/*"
            onChange={handleGalleryInputChange}
            className="sr-only"
          />

          {/* Row 2 - New Tools - Direct Gallery Only, No File */}
          <div
            aria-label="New AI Tools Row 2"
            style={{ WebkitOverflowScrolling: 'touch' }}
            className="mt-[10px] w-full flex flex-row flex-nowrap items-start overflow-x-auto overflow-y-hidden no-scrollbar touch-pan-x overscroll-x-contain py-1"
          >
            {[
              {
                id: 'row2-live-commentary',
                label: 'AI Live Commentary',
                icon: <Mic className="w-7 h-7" />,
                onClick: () => pickFromGallery('video', 'commentary'),
              },
              {
                id: 'row2-meme-gen',
                label: 'AI Meme Generator',
                icon: <Smile className="w-7 h-7" />,
                onClick: () => pickFromGallery('both', 'meme'),
              },
              {
                id: 'row2-hook-gen',
                label: 'AI Hook Generator',
                icon: <Zap className="w-7 h-7" />,
                onClick: () => pickFromGallery('video', 'hook'),
              },
              {
                id: 'row2-face-swap',
                label: 'AI Face Swap',
                icon: <ScanFace className="w-7 h-7" />,
                onClick: () => pickFromGallery('photo', 'faceswap'),
              },
              {
                id: 'row2-podcast-clipper',
                label: 'AI Podcast Clipper',
                icon: <Clapperboard className="w-7 h-7" />,
                onClick: () => pickFromGallery('video', 'clipper'),
              },
              {
                id: 'row2-auto-broll',
                label: 'AI Auto B-Roll',
                icon: <Film className="w-7 h-7" />,
                onClick: () => pickFromGallery('video', 'broll'),
              },
              {
                id: 'row2-object-tracking',
                label: 'AI Object Tracking',
                icon: <Crosshair className="w-7 h-7" />,
                onClick: () => pickFromGallery('video', 'tracking'),
              },
              {
                id: 'row2-green-screen-pro',
                label: 'AI Green Screen Pro',
                icon: <Wallpaper className="w-7 h-7" />,
                onClick: () => pickFromGallery('both', 'greenscreen'),
              },
            ].map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={tool.onClick}
                className="w-[75px] mr-[10px] last:mr-0 flex-none flex flex-col items-center cursor-pointer select-none group"
              >
                <div className="w-[55px] h-[55px] rounded-[15px] bg-[#1C2026] border border-white/12 group-hover:border-[#00E5B0]/70 flex items-center justify-center text-zinc-100 group-hover:text-[#00E5B0] shrink-0 transition-colors">
                  {tool.icon}
                </div>
                <span className="mt-[5px] w-full text-[11px] leading-[1.2] font-medium text-zinc-200 group-hover:text-white text-center line-clamp-2">
                  {tool.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* TABS: Entertainment | Marketing + CARDS SECTION */}
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setActiveTab('entertainment')}
                className={`pb-2.5 text-sm sm:text-base font-display font-bold relative transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'entertainment' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {t.tabs.entertainment}
                {activeTab === 'entertainment' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-gradient-to-r from-[#00E5B0] to-[#0099FF]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('marketing')}
                className={`pb-2.5 text-sm sm:text-base font-display font-bold relative transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'marketing' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {t.tabs.marketing}
                {activeTab === 'marketing' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-gradient-to-r from-[#00E5B0] to-[#0099FF]" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onGoToTemplates}
              className="pb-2 text-xs text-zinc-400 hover:text-white flex items-center gap-0.5 cursor-pointer"
            >
              <span>{t.sections.seeAll}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Cards Grid / Horizontal Carousel */}
          <div className="flex gap-3 overflow-x-auto overflow-y-hidden no-scrollbar touch-pan-x pb-1 lg:grid lg:grid-cols-5 lg:overflow-visible">
            {activeTabCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onOpenCardTemplate(card)}
                className="relative w-32 sm:w-36 lg:w-full aspect-[3/4] rounded-2xl overflow-hidden bg-[#14161A] border border-white/10 hover:border-[#00E5B0]/50 shrink-0 group text-left cursor-pointer transition-colors"
              >
                <CardVisual
                  id={card.id}
                  image={card.image}
                  gradient={card.gradient}
                  alt={getCardTitle(card)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-2.5">
                  <p className="text-xs sm:text-sm font-display font-semibold text-white leading-snug line-clamp-2">
                    {getCardTitle(card)}
                  </p>
                  <p className="text-[10px] text-zinc-400 mt-0.5 truncate">{card.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* TRENDING SECTION: Cards with Play Button */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-display font-bold text-white">
              {t.sections.trending}
            </h2>
            <button
              type="button"
              onClick={onGoToTemplates}
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-0.5 cursor-pointer"
            >
              <span>{t.sections.seeAll}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto overflow-y-hidden no-scrollbar touch-pan-x pb-1 lg:grid lg:grid-cols-7 lg:overflow-visible">
            {TRENDING_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onOpenCardTemplate(card)}
                className="relative w-32 sm:w-36 lg:w-full aspect-[3/4] rounded-2xl overflow-hidden bg-[#14161A] border border-white/10 hover:border-white/30 shrink-0 group text-left cursor-pointer"
              >
                <CardVisual
                  id={card.id}
                  image={card.image}
                  gradient={card.gradient}
                  alt={getCardTitle(card)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                {/* Centered Play Button */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/25 flex items-center justify-center group-hover:scale-110 group-hover:bg-[#00E5B0] group-hover:text-black transition-all">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-2.5">
                  <p className="text-xs sm:text-sm font-display font-semibold text-white leading-tight line-clamp-2">
                    {getCardTitle(card)}
                  </p>
                  <p className="text-[10px] text-zinc-400 mt-0.5 font-mono-tabular">{card.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* AI AUTO CUT SECTION: Filmstrip Cards */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-display font-bold text-white flex items-center gap-2">
              <Film className="w-4 h-4 text-[#00E5B0]" />
              <span>{t.sections.aiAutoCut}</span>
            </h2>
            <button
              type="button"
              onClick={() => onSelectTool('ai-auto-cut')}
              className="text-xs text-[#00E5B0] hover:underline cursor-pointer font-medium"
            >
              {t.tryIt}
            </button>
          </div>

          <div className="flex gap-3.5 overflow-x-auto overflow-y-hidden no-scrollbar touch-pan-x pb-1 lg:grid lg:grid-cols-3 lg:overflow-visible">
            {AI_AUTOCUT_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onOpenCardTemplate(card)}
                className="w-64 sm:w-72 lg:w-full rounded-2xl overflow-hidden bg-[#121418] border border-white/10 hover:border-[#00E5B0]/50 shrink-0 text-left group cursor-pointer"
              >
                {/* Top Filmstrip Sprocket Perforations */}
                <div className="h-2.5 w-full bg-black filmstrip-holes border-b border-white/10" />

                {/* 3-Frame Filmstrip Row */}
                <div className="grid grid-cols-3 gap-0.5 bg-black p-1">
                  <div className="aspect-[4/3] overflow-hidden rounded-sm">
                    <CardVisual
                      id={`${card.id}_1`}
                      image={card.image}
                      gradient={card.gradient}
                      alt={card.fallbackTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="aspect-[4/3] overflow-hidden rounded-sm">
                    <CardVisual
                      id={`${card.id}_2`}
                      image={GENERATED_IMAGES.viralSales}
                      gradient={card.gradient}
                      alt={card.fallbackTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="aspect-[4/3] overflow-hidden rounded-sm relative">
                    <CardVisual
                      id={`${card.id}_3`}
                      image={GENERATED_IMAGES.aiStory}
                      gradient={card.gradient}
                      alt={card.fallbackTitle}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                      <Scissors className="w-4 h-4 text-[#00E5B0]" />
                    </div>
                  </div>
                </div>

                {/* Bottom Filmstrip Sprocket Perforations */}
                <div className="h-2.5 w-full bg-black filmstrip-holes border-t border-white/10" />

                <div className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-display font-semibold text-white truncate">
                      {card.fallbackTitle}
                    </p>
                    <p className="text-[11px] text-zinc-400 truncate">{card.subtitle}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-white/10 group-hover:bg-[#00E5B0] group-hover:text-black text-xs font-semibold transition-colors shrink-0">
                    {t.tryIt}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* PRODUCT ADS SECTION: Beauty, Fashion, Product Ads Cards */}
        <section className="space-y-3 pb-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-display font-bold text-white">
              {t.sections.productAds}
            </h2>
            <button
              type="button"
              onClick={onOpenMarketingModal}
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-0.5 cursor-pointer"
            >
              <span>{t.sections.seeAll}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {PRODUCT_ADS_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onOpenCardTemplate(card)}
                className="relative aspect-[3/4] sm:aspect-[4/3] rounded-2xl overflow-hidden bg-[#14161A] border border-white/10 hover:border-[#00E5B0]/60 group text-left cursor-pointer"
              >
                <CardVisual
                  id={card.id}
                  image={card.image}
                  gradient={card.gradient}
                  alt={getCardTitle(card)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                <div className="absolute top-2 left-2">
                  <span className="px-1.5 py-0.5 rounded bg-white text-black font-mono-tabular font-bold text-[10px]">
                    AD
                  </span>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-3">
                  <p className="text-xs sm:text-sm font-display font-bold text-white truncate">
                    {getCardTitle(card)}
                  </p>
                  <p className="text-[10px] sm:text-xs text-zinc-400 truncate">{card.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
