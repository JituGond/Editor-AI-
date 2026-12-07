import React from 'react';
import { Clock, Download, Film, Play, Plus, Rocket, Share2, Trash2 } from 'lucide-react';
import { ProjectDraft, SavedExport } from '../types/editor';
import { TranslationBundle } from '../i18n/translations';
import { GENERATED_IMAGES } from '../data/filmoraCatalog';
import { formatMinutesSeconds } from '../utils/autoCutAnalyzer';
import { SharePayload } from './ShareModal';

interface DraftsViewProps {
  t: TranslationBundle;
  drafts: ProjectDraft[];
  exportsHistory: SavedExport[];
  onOpenDraft: (draft: ProjectDraft) => void;
  onDeleteDraft: (id: string) => void;
  onNewProject: () => void;
  onShareVideo: (payload: SharePayload) => void;
}

export const DraftsView: React.FC<DraftsViewProps> = ({
  t,
  drafts,
  exportsHistory,
  onOpenDraft,
  onDeleteDraft,
  onNewProject,
  onShareVideo,
}) => {
  const formatTimeAgo = (ts: number) => {
    const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return new Date(ts).toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-black text-white pb-24">
      <div className="max-w-5xl mx-auto px-4 pt-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-display font-bold">{t.nav.drafts}</h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Saved Draft Projects · {t.workspace.autoSaved}
            </p>
          </div>
          <button
            type="button"
            onClick={onNewProject}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{t.newProject}</span>
          </button>
        </div>

        {/* Exported Ready-to-Share Videos */}
        {exportsHistory.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-display font-bold text-[#00E5B0] flex items-center gap-2">
              <Film className="w-4 h-4" />
              <span>Exported MP4 Videos ({exportsHistory.length})</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {exportsHistory.map((exp) => {
                const dur = exp.verifiedDuration || exp.duration;
                const durLabel = formatMinutesSeconds(dur);
                const ext = exp.mimeType?.includes('webm') ? 'webm' : 'mp4';
                const safeTitle = exp.title.replace(/[^\w\-]+/g, '_');

                return (
                  <div
                    key={exp.id}
                    className="rounded-2xl bg-[#14161A] border border-[#00E5B0]/30 p-3 flex items-center gap-3"
                  >
                    {exp.thumbnailUrl ? (
                      <img
                        src={exp.thumbnailUrl}
                        alt={exp.title}
                        className="w-20 h-14 rounded-xl object-cover border border-white/15 shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-14 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center shrink-0">
                        <Film className="w-5 h-5 text-[#00E5B0]" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-display font-bold text-white truncate">
                        {exp.title}
                      </p>
                      <p className="text-xs text-zinc-400 font-mono-tabular mt-0.5">
                        {durLabel}
                        {exp.originalDuration
                          ? ` / ${formatMinutesSeconds(exp.originalDuration)}`
                          : ''}{' '}
                        · {exp.resolution.toUpperCase()} {exp.fps}FPS
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {formatTimeAgo(exp.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {exp.downloadUrl && (
                        <a
                          href={exp.downloadUrl}
                          download={`${safeTitle}_${exp.resolution}.${ext}`}
                          aria-label={t.autoCut.saveToGallery}
                          className="w-9 h-9 rounded-xl bg-white text-black hover:bg-[#00E5B0] flex items-center justify-center transition-colors"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onShareVideo({
                            title: exp.title,
                            durationSec: dur,
                            downloadUrl: exp.downloadUrl,
                            thumbnailUrl: exp.thumbnailUrl,
                          })
                        }
                        className="h-9 px-3 rounded-xl bg-[#00E5B0]/15 hover:bg-[#00E5B0]/25 border border-[#00E5B0]/40 text-[#00E5B0] text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{t.projects.share}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Active / Auto-Saved Edited Video Projects */}
        <section className="space-y-3">
          <h2 className="text-sm font-display font-bold text-zinc-200">
            Edited Video Projects ({drafts.length})
          </h2>

          {drafts.length === 0 ? (
            <div className="rounded-2xl bg-[#14161A] border border-white/10 p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto">
                <Film className="w-6 h-6 text-zinc-400" />
              </div>
              <p className="text-sm font-medium text-zinc-300">No saved projects yet</p>
              <p className="text-xs text-zinc-500">
                Use AI CAPTAIN or start a new project — every edited video appears here automatically.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {drafts.map((draft) => {
                const totalDur = draft.clips.reduce((acc, c) => acc + c.duration, 0);
                const thumb =
                  draft.clips.find((c) => c.kind === 'image' && c.src)?.src ||
                  GENERATED_IMAGES.viralSales;
                const videoClip = draft.clips.find((c) => c.kind === 'video' && c.src);
                const matchingExport = exportsHistory.find((e) => e.title === draft.title);

                return (
                  <div
                    key={draft.id}
                    className="rounded-2xl bg-[#14161A] border border-white/10 overflow-hidden flex flex-col gap-2.5 p-3 hover:border-[#00E5B0]/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenDraft(draft)}
                        className="w-24 h-16 rounded-xl overflow-hidden bg-zinc-900 shrink-0 cursor-pointer relative group"
                      >
                        {videoClip?.src ? (
                          <video
                            src={videoClip.src}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={thumb}
                            alt={draft.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <Play className="w-4 h-4 text-white fill-white" />
                        </div>
                      </button>

                      <div className="flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenDraft(draft)}
                          className="text-left w-full cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5">
                            {draft.captainStyle && (
                              <Rocket className="w-3.5 h-3.5 text-[#00E5B0] shrink-0" />
                            )}
                            <p className="text-sm font-display font-semibold text-white truncate">
                              {draft.title}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-1 font-mono-tabular">
                            <span>{formatMinutesSeconds(totalDur)}</span>
                            {draft.autoCutMeta && (
                              <span className="text-[#00E5B0]">
                                (from {formatMinutesSeconds(draft.autoCutMeta.originalDuration)})
                              </span>
                            )}
                            <span>·</span>
                            <span>{draft.aspectRatio}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-zinc-500 mt-1">
                            <Clock className="w-3 h-3" />
                            <span>{formatTimeAgo(draft.updatedAt)}</span>
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => onOpenDraft(draft)}
                        className="flex-1 h-8 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-white" />
                        <span>Edit / Export</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onShareVideo({
                            title: draft.title,
                            durationSec: totalDur,
                            downloadUrl: matchingExport?.downloadUrl,
                            thumbnailUrl: matchingExport?.thumbnailUrl || thumb,
                          })
                        }
                        className="h-8 px-3 rounded-lg bg-[#00E5B0]/15 hover:bg-[#00E5B0]/25 border border-[#00E5B0]/35 text-[#00E5B0] text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{t.projects.share}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDraft(draft.id)}
                        aria-label="Delete project"
                        className="w-8 h-8 rounded-lg hover:bg-red-500/15 text-zinc-400 hover:text-red-400 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
