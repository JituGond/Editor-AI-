import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Instagram,
  MessageCircle,
  Share2,
  X,
  Youtube,
} from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { formatMinutesSeconds } from '../utils/autoCutAnalyzer';

export interface SharePayload {
  title: string;
  durationSec?: number;
  downloadUrl?: string;
  blob?: Blob;
  thumbnailUrl?: string;
}

interface ShareModalProps {
  t: TranslationBundle;
  payload: SharePayload;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ t, payload, onClose }) => {
  const [notice, setNotice] = useState<string | null>(null);

  const safeTitle = (payload.title || 'Editor_AI_Video').replace(/[^\w\-]+/g, '_');
  const durText = payload.durationSec ? ` (${formatMinutesSeconds(payload.durationSec)})` : '';
  const shareText = `${payload.title}${durText} — Edited with Editor AI`;

  const triggerDownloadFirst = () => {
    if (!payload.downloadUrl) return;
    const a = document.createElement('a');
    a.href = payload.downloadUrl;
    a.download = `${safeTitle}_EditorAI.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleNativeShare = async (platformLabel: string) => {
    setNotice(null);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        let shareData: ShareData = {
          title: payload.title,
          text: shareText,
        };

        if (payload.blob) {
          const mp4File = new File([payload.blob], `${safeTitle}.mp4`, {
            type: payload.blob.type || 'video/mp4',
          });
          if (!navigator.canShare || navigator.canShare({ files: [mp4File] })) {
            shareData = { ...shareData, files: [mp4File] };
          }
        } else if (payload.downloadUrl && payload.downloadUrl.startsWith('blob:')) {
          const resp = await fetch(payload.downloadUrl);
          const blob = await resp.blob();
          const mp4File = new File([blob], `${safeTitle}.mp4`, {
            type: blob.type || 'video/mp4',
          });
          if (!navigator.canShare || navigator.canShare({ files: [mp4File] })) {
            shareData = { ...shareData, files: [mp4File] };
          }
        }

        await navigator.share(shareData);
        setNotice(`Shared to ${platformLabel}!`);
        return true;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return true;
      }
    }
    return false;
  };

  const handlePlatformClick = async (platform: 'youtube' | 'instagram' | 'whatsapp') => {
    const label =
      platform === 'youtube'
        ? t.projects.youtube
        : platform === 'instagram'
        ? t.projects.instagram
        : t.projects.whatsapp;

    const shared = await handleNativeShare(label);
    if (shared) return;

    if (payload.downloadUrl) {
      triggerDownloadFirst();
    }
    setNotice(
      platform === 'whatsapp'
        ? 'MP4 downloaded! Use the WhatsApp link below or attach the saved MP4 in WhatsApp.'
        : `MP4 saved! Open ${label} below to upload your video.`
    );
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#111318] border border-white/15 p-5 space-y-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#00E5B0]/15 border border-[#00E5B0]/35 flex items-center justify-center text-[#00E5B0]">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-display font-bold">{t.projects.shareTo}</h2>
              <p className="text-xs text-zinc-400 truncate max-w-[230px]">
                {payload.title}
                {durText}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Direct Platform Share Cards */}
        <div className="grid grid-cols-3 gap-2.5">
          {/* YouTube */}
          <button
            type="button"
            onClick={() => void handlePlatformClick('youtube')}
            className="rounded-2xl bg-[#181A20] hover:bg-red-500/15 border border-white/10 hover:border-red-500/40 p-3.5 flex flex-col items-center gap-2 cursor-pointer transition-colors"
          >
            <div className="w-11 h-11 rounded-2xl bg-red-600 flex items-center justify-center text-white shadow-lg shadow-red-600/20">
              <Youtube className="w-6 h-6" />
            </div>
            <span className="text-xs font-display font-bold">{t.projects.youtube}</span>
          </button>

          {/* Instagram */}
          <button
            type="button"
            onClick={() => void handlePlatformClick('instagram')}
            className="rounded-2xl bg-[#181A20] hover:bg-pink-500/15 border border-white/10 hover:border-pink-500/40 p-3.5 flex flex-col items-center gap-2 cursor-pointer transition-colors"
          >
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
              <Instagram className="w-6 h-6" />
            </div>
            <span className="text-xs font-display font-bold">{t.projects.instagram}</span>
          </button>

          {/* WhatsApp */}
          <button
            type="button"
            onClick={() => void handlePlatformClick('whatsapp')}
            className="rounded-2xl bg-[#181A20] hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-500/40 p-3.5 flex flex-col items-center gap-2 cursor-pointer transition-colors"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#25D366] flex items-center justify-center text-black shadow-lg shadow-[#25D366]/20">
              <MessageCircle className="w-6 h-6 fill-black/15" />
            </div>
            <span className="text-xs font-display font-bold">{t.projects.whatsapp}</span>
          </button>
        </div>

        {/* Direct Links + Download Fallback */}
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-3 gap-2">
            <a
              href="https://studio.youtube.com"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-zinc-200 flex items-center justify-center gap-1"
            >
              <span>YT Studio</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-zinc-200 flex items-center justify-center gap-1"
            >
              <span>Reels</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/35 text-[11px] font-semibold text-[#25D366] flex items-center justify-center gap-1"
            >
              <span>WhatsApp</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {payload.downloadUrl && (
            <a
              href={payload.downloadUrl}
              download={`${safeTitle}_EditorAI.mp4`}
              className="w-full h-11 rounded-xl bg-white text-black font-display font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#00E5B0] transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{t.autoCut.saveToGallery}</span>
            </a>
          )}
        </div>

        {notice && (
          <div className="rounded-xl bg-[#00E5B0]/15 border border-[#00E5B0]/40 px-3 py-2 text-xs text-[#00E5B0] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}
      </div>
    </div>
  );
};
