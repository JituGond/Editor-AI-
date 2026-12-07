import React from 'react';
import {
  Check,
  Crown,
  Download,
  Film,
  FolderDown,
  Globe,
  Maximize2,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  AppLanguage,
  AspectRatio,
  ExportResolution,
  SavedExport,
  SubscriptionState,
} from '../types/editor';
import { TranslationBundle } from '../i18n/translations';
import { formatMinutesSeconds } from '../utils/autoCutAnalyzer';
import { SharePayload } from './ShareModal';

interface MineViewProps {
  t: TranslationBundle;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  defaultRatio: AspectRatio;
  onChangeDefaultRatio: (ratio: AspectRatio) => void;
  defaultRes: ExportResolution;
  onChangeDefaultRes: (res: ExportResolution) => void;
  noWatermark: boolean;
  onToggleNoWatermark: (val: boolean) => void;
  exportsHistory: SavedExport[];
  subscription: SubscriptionState;
  onOpenProModal: () => void;
  onShareExport: (payload: SharePayload) => void;
}

export const MineView: React.FC<MineViewProps> = ({
  t,
  language,
  onChangeLanguage,
  defaultRatio,
  onChangeDefaultRatio,
  defaultRes,
  onChangeDefaultRes,
  noWatermark,
  onToggleNoWatermark,
  exportsHistory,
  subscription,
  onOpenProModal,
  onShareExport,
}) => {
  const freeRemaining = Math.max(0, 3 - subscription.monthlyExportsUsed);

  return (
    <div className="min-h-screen bg-black text-white pb-24">
      <div className="max-w-4xl mx-auto px-4 pt-4 space-y-5">
        {/* Profile + Pro Membership Card */}
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${
            subscription.isPro
              ? 'bg-gradient-to-r from-[#0B2E26] via-[#101A26] to-[#14161A] border-[#00E5B0]/50'
              : 'bg-[#14161A] border-white/10'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#00E5B0] to-[#0099FF] flex items-center justify-center text-black font-display font-extrabold text-lg">
              EA
            </div>
            <div>
              <h1 className="text-lg font-display font-bold flex items-center gap-2">
                <span>Editor AI Studio</span>
                {subscription.isPro ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black text-[11px] font-extrabold flex items-center gap-1">
                    <Crown className="w-3 h-3 fill-black" />
                    <span>{t.pro.youArePro}</span>
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-zinc-300 text-[10px] font-bold">
                    {t.pro.freePlan} · {freeRemaining}/3 left
                  </span>
                )}
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                {subscription.isPro
                  ? `Unlimited Video · ${t.workspace.noWatermark} · All AI Features`
                  : `${t.pro.freeLimit} · ${t.pro.freeWatermark}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenProModal}
            className={`h-10 px-4 rounded-xl font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 ${
              subscription.isPro
                ? 'bg-amber-400/15 border border-amber-400/50 text-amber-300'
                : 'bg-gradient-to-r from-amber-400 to-orange-500 text-black shadow-lg shadow-amber-500/20'
            }`}
          >
            {subscription.isPro ? <Sparkles className="w-4 h-4" /> : <Crown className="w-4 h-4 fill-black" />}
            <span>{subscription.isPro ? t.pro.youArePro : 'PRO ₹99/mo'}</span>
          </button>
        </div>

        {/* Language Selection: Odia (Default) + English + Hindi */}
        <section className="rounded-2xl bg-[#14161A] border border-white/10 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-display font-semibold">
            <Globe className="w-4 h-4 text-[#00E5B0]" />
            <span>Language / ଭାଷା / भाषा</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { code: 'or', label: 'ଓଡ଼ିଆ', sub: 'Odia (Default)' },
                { code: 'en', label: 'English', sub: 'English' },
                { code: 'hi', label: 'हिन्दी', sub: 'Hindi' },
              ] as const
            ).map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => onChangeLanguage(lang.code)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  language === lang.code
                    ? 'bg-[#00E5B0]/15 border-[#00E5B0] text-white'
                    : 'bg-black/50 border-white/10 text-zinc-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{lang.label}</span>
                  {language === lang.code && <Check className="w-4 h-4 text-[#00E5B0]" />}
                </div>
                <span className="text-[11px] text-zinc-400 block mt-0.5">{lang.sub}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Export & Default Ratio Preferences */}
        <section className="rounded-2xl bg-[#14161A] border border-white/10 p-4 space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-display font-semibold">
              <Maximize2 className="w-4 h-4 text-[#00E5B0]" />
              <span>Default Ratio</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'original', label: 'Original' },
                  { id: '16:9', label: '16:9' },
                  { id: '9:16', label: '9:16' },
                  { id: '1:1', label: '1:1' },
                  { id: '4:3', label: '4:3' },
                  { id: '3:4', label: '3:4' },
                  { id: '4:5', label: '4:5' },
                ] as const
              ).map((ratio) => (
                <button
                  key={ratio.id}
                  type="button"
                  onClick={() => onChangeDefaultRatio(ratio.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono-tabular font-semibold cursor-pointer transition-colors ${
                    defaultRatio === ratio.id
                      ? 'bg-[#00E5B0] text-black'
                      : 'bg-black/60 text-zinc-300 border border-white/10 hover:text-white'
                  }`}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <div className="flex items-center gap-2 text-sm font-display font-semibold">
              <Film className="w-4 h-4 text-[#0099FF]" />
              <span>Export Quality</span>
            </div>
            <div className="flex items-center gap-1.5">
              {(['720p', '1080p', '4k'] as const).map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() => onChangeDefaultRes(res)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono-tabular font-semibold uppercase cursor-pointer transition-colors ${
                    defaultRes === res
                      ? 'bg-white text-black'
                      : 'bg-black/60 text-zinc-400 border border-white/10 hover:text-white'
                  }`}
                >
                  {res}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#00E5B0]" />
              <div>
                <p className="text-sm font-medium">{t.workspace.noWatermark}</p>
                <p className="text-xs text-zinc-400">
                  {subscription.isPro
                    ? 'Clean export & Save to Gallery enabled'
                    : 'PRO required for No Watermark exports'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!subscription.isPro) {
                  onOpenProModal();
                  return;
                }
                onToggleNoWatermark(!noWatermark);
              }}
              className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer ${
                subscription.isPro && noWatermark ? 'bg-[#00E5B0]' : 'bg-zinc-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-black transition-transform ${
                  subscription.isPro && noWatermark ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Saved Exports Gallery */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-display font-semibold text-zinc-300">Saved Gallery Exports</h2>
          {exportsHistory.length === 0 ? (
            <div className="rounded-2xl bg-[#14161A] border border-white/10 p-6 text-center text-xs text-zinc-500">
              Exported 720p / 1080p / 4K 60FPS videos will appear here for instant download & share.
            </div>
          ) : (
            <div className="space-y-2.5">
              {exportsHistory.map((item) => {
                const dur = item.verifiedDuration || item.duration;
                const durLabel = formatMinutesSeconds(dur);
                const sizeLabel = item.sizeBytes
                  ? item.sizeBytes < 1024 * 1024
                    ? `${(item.sizeBytes / 1024).toFixed(1)} KB`
                    : `${(item.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
                  : null;
                const ext = item.mimeType?.includes('webm') ? 'webm' : 'mp4';
                const safeTitle = item.title.replace(/[^\w\-]+/g, '_');

                return (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#14161A] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="w-16 h-11 rounded-lg object-cover border border-white/15 shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-11 rounded-lg bg-black/60 border border-white/10 flex items-center justify-center shrink-0">
                          <Film className="w-4 h-4 text-[#00E5B0]" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                        <p className="text-xs text-zinc-400 font-mono-tabular">
                          {durLabel}
                          {item.originalDuration
                            ? ` / ${formatMinutesSeconds(item.originalDuration)} ${t.autoCut.original}`
                            : ''}
                          {sizeLabel ? ` · ${sizeLabel}` : ''} · {item.resolution.toUpperCase()} {item.fps}FPS
                        </p>
                        {item.cutDuration !== undefined && item.cutDuration > 0 && (
                          <p className="text-[11px] text-[#00E5B0] font-mono-tabular mt-0.5">
                            {t.autoCut.cutLabel} {formatMinutesSeconds(item.cutDuration)}, {t.autoCut.keptLabel}{' '}
                            {durLabel}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {item.downloadUrl && (
                        <>
                          <a
                            href={item.downloadUrl}
                            download={`${safeTitle}_Gallery_${item.resolution}.${ext}`}
                            className="px-2.5 py-1.5 rounded-lg bg-white text-black hover:bg-[#00E5B0] text-[11px] font-bold flex items-center gap-1 transition-colors"
                          >
                            <Download className="w-3 h-3" />
                            <span>{t.autoCut.saveToGallery}</span>
                          </a>
                          <a
                            href={item.downloadUrl}
                            download={`${safeTitle}_${item.resolution}.${ext}`}
                            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
                          >
                            <FolderDown className="w-3 h-3 text-[#00E5B0]" />
                            <span>{t.autoCut.saveToFile}</span>
                          </a>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onShareExport({
                            title: item.title,
                            durationSec: dur,
                            downloadUrl: item.downloadUrl,
                            thumbnailUrl: item.thumbnailUrl,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#00E5B0]/15 hover:bg-[#00E5B0]/25 border border-[#00E5B0]/40 text-[#00E5B0] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>{t.projects.share}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
