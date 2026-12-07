import React, { useState } from 'react';
import { Download, Film, Play, Plus, Rocket, Share2, Trash2, X } from 'lucide-react';
import { ProjectDraft, SavedExport } from '../types/editor';
import { TranslationBundle } from '../i18n/translations';
import { GENERATED_IMAGES } from '../data/filmoraCatalog';
import { formatMinutesSeconds } from '../utils/autoCutAnalyzer';
import { SharePayload } from './ShareModal';

interface MyProjectsViewProps {
  t: TranslationBundle;
  drafts: ProjectDraft[];
  exportsHistory: SavedExport[];
  onOpenProject: (draft: ProjectDraft) => void;
  onDeleteProject: (id: string) => void;
  onNewProject: () => void;
  onShareVideo: (payload: SharePayload) => void;
}

export const MyProjectsView: React.FC<MyProjectsViewProps> = ({
  t,
  drafts,
  exportsHistory,
  onOpenProject,
  onDeleteProject,
  onNewProject,
  onShareVideo,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>('');

  return (
    <div className="min-h-screen bg-black text-white pb-24">
      <div className="max-w-5xl mx-auto px-4 pt-4 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-display font-bold">{t.projects.myProjects}</h1>
            <p className="text-xs text-zinc-400 mt-0.5">{t.projects.allEditedVideos}</p>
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

        {/* Inline Video Preview Modal for Exported MP4s */}
        {previewUrl && (
          <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-2xl bg-[#121418] border border-white/15 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-display font-bold truncate">{previewTitle}</p>
                <button
                  type="button"
                  onClick={() => setPreviewUrl(null)}
                  className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <video
                src={previewUrl}
                controls
                autoPlay
                playsInline
                className="w-full max-h-[60vh] rounded-xl bg-black"
              />
            </div>
          </div>
        )}

        {/* Exported Videos */}
        {exportsHistory.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-display font-bold text-[#00E5B0] flex items-center gap-2">
              <Film className="w-4 h-4" />
              <span>Exported Videos ({exportsHistory.length})</span>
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
                    <button
                      type="button"
                      onClick={() => {
                        if (exp.downloadUrl) {
                          setPreviewTitle(exp.title);
                          setPreviewUrl(exp.downloadUrl);
                        }
                      }}
                      className="w-20 h-14 rounded-xl overflow-hidden bg-zinc-900 border border-white/15 shrink-0 relative cursor-pointer"
                    >
                      {exp.thumbnailUrl ? (
                        <img
                          src={exp.thumbnailUrl}
                          alt={exp.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Film className="w-5 h-5 text-[#00E5B0]" />
                        </div>
                      )}
                      {exp.downloadUrl && (
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <Play className="w-4 h-4 text-white fill-white" />
                        </div>
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-display font-bold text-white truncate">
                        {exp.title}
                      </p>
                      <p className="text-xs text-zinc-400 font-mono-tabular mt-0.5">
                        {durLabel} · {exp.resolution.toUpperCase()} {exp.fps}FPS
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {exp.downloadUrl && (
                        <a
                          href={exp.downloadUrl}
                          download={`${safeTitle}_${exp.resolution}.${ext}`}
                          aria-label={t.autoCut.saveToGallery}
                          className="w-9 h-9 rounded-xl bg-white text-black hover:bg-[#00E5B0] flex items-center justify-center"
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

        {/* All Edited Video Projects */}
        <section className="space-y-3">
          <h2 className="text-sm font-display font-bold text-zinc-200">
            Edited Videos ({drafts.length})
          </h2>

          {drafts.length === 0 && exportsHistory.length === 0 ? (
            <div className="rounded-2xl bg-[#14161A] border border-white/10 p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto">
                <Film className="w-6 h-6 text-zinc-400" />
              </div>
              <p className="text-sm font-medium text-zinc-300">No edited videos yet</p>
              <p className="text-xs text-zinc-500">
                Start editing or export a video — all your edited videos appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {drafts.map((proj) => {
                const totalDur = proj.clips.reduce((acc, c) => acc + c.duration, 0);
                const thumb =
                  proj.clips.find((c) => c.kind === 'image' && c.src)?.src ||
                  GENERATED_IMAGES.viralSales;
                const videoClip = proj.clips.find((c) => c.kind === 'video' && c.src);
                const matchingExport = exportsHistory.find((e) => e.title === proj.title);

                return (
                  <div
                    key={proj.id}
                    className="rounded-2xl bg-[#14161A] border border-white/10 p-3 flex flex-col gap-2.5 hover:border-[#00E5B0]/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj)}
                        className="w-24 h-16 rounded-xl overflow-hidden bg-zinc-900 shrink-0 cursor-pointer relative"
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
                          <img src={thumb} alt={proj.title} className="w-full h-full object-cover" />
                        )}
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <Play className="w-4 h-4 text-white fill-white" />
                        </div>
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          {proj.captainStyle && (
                            <Rocket className="w-3.5 h-3.5 text-[#00E5B0] shrink-0" />
                          )}
                          <p className="text-sm font-display font-semibold text-white truncate">
                            {proj.title}
                          </p>
                        </div>
                        <p className="text-xs text-zinc-400 font-mono-tabular mt-1">
                          {formatMinutesSeconds(totalDur)} · {proj.aspectRatio}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj)}
                        className="flex-1 h-8 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-white" />
                        <span>Open & Export</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onShareVideo({
                            title: proj.title,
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
                        onClick={() => onDeleteProject(proj.id)}
                        aria-label="Delete project"
                        className="w-8 h-8 rounded-lg hover:bg-red-500/15 text-zinc-400 hover:text-red-400 flex items-center justify-center shrink-0 cursor-pointer"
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
