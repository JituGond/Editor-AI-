import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileText,
  Gamepad2,
  Loader2,
  Scissors,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { ProjectDraft, TimelineClip } from '../types/editor';
import { formatMinutesSeconds } from '../utils/autoCutAnalyzer';
import { stitchWavChunksToSingleWavUrl } from '../utils/bgmGenerator';
import { exportTimelineToMp4 } from '../utils/videoExporter';
import { parseJsonResponseSafely, resolveApiUrl } from '../utils/apiClient';

interface VideoToScriptModalProps {
  onClose: () => void;
  initialFile?: File | null;
  initialVideoUrl?: string;
  initialVideoName?: string;
  initialVideoDurationSec?: number;
  onApplyToEditor?: (audioUrl: string, title: string, durationSec: number) => void;
}

type ScriptStyle = 'funny_odia' | 'odia' | 'hindi' | 'english' | 'funny';

interface VtsFrameSample {
  time: number;
  brightness: number;
}

const MAX_SIZE_BYTES = 600 * 1024 * 1024; // 600 MB max
const MAX_DURATION_SEC = 10 * 60; // 10 Minutes max
const CHUNK_LEN_SEC = 60; // 1 Minute chunks
const AI_COPY_TARGET_MB = 80; // 600MB -> 80MB 720p 2Mbps AI copy
const AUTO_COMPRESS_BYTES = 50 * 1024 * 1024;

interface Reusable720pSampler {
  captureAt: (targetTimeSec: number) => Promise<{ dataUrl: string; brightness: number }>;
  dispose: () => void;
}

async function createCompressed720pSampler(videoUrl: string): Promise<Reusable720pSampler> {
  const vid = document.createElement('video');
  vid.muted = true;
  vid.playsInline = true;
  vid.preload = 'auto';
  vid.src = videoUrl;

  const canvas = document.createElement('canvas');

  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = window.setTimeout(done, 4500);
    vid.onloadeddata = () => {
      window.clearTimeout(timer);
      done();
    };
    vid.onerror = () => {
      window.clearTimeout(timer);
      done();
    };
  });

  const captureAt = (targetTimeSec: number) =>
    new Promise<{ dataUrl: string; brightness: number }>((resolve) => {
      let done = false;
      const finish = (dataUrl: string, brightness: number) => {
        if (done) return;
        done = true;
        vid.onseeked = null;
        resolve({ dataUrl, brightness });
      };

      const timer = window.setTimeout(() => finish('', 128), 5000);

      const drawFrame = () => {
        try {
          const vw = vid.videoWidth || 1280;
          const vh = vid.videoHeight || 720;
          // 720p compressed AI copy (keeps original video untouched)
          const scale = Math.min(1, 1280 / vw, 720 / vh);
          const w = Math.max(160, Math.round(vw * scale));
          const h = Math.max(90, Math.round(vh * scale));
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(vid, 0, 0, w, h);
            const sample = ctx.getImageData(0, 0, Math.min(32, w), Math.min(32, h)).data;
            const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
            window.clearTimeout(timer);
            finish(dataUrl, sample[0] ?? 128);
            return;
          }
        } catch {
          // ignore draw error
        }
        window.clearTimeout(timer);
        finish('', 128);
      };

      const clamped = Math.max(
        0.05,
        Math.min(targetTimeSec, Math.max(0.1, (vid.duration || 600) - 0.1))
      );
      if (Math.abs((vid.currentTime || 0) - clamped) < 0.08 && vid.readyState >= 2) {
        drawFrame();
        return;
      }
      vid.onseeked = drawFrame;
      try {
        vid.currentTime = clamped;
      } catch {
        drawFrame();
      }
    });

  const dispose = () => {
    try {
      vid.pause();
      vid.onseeked = null;
      vid.onloadeddata = null;
      vid.onerror = null;
      vid.removeAttribute('src');
      vid.load();
    } catch {
      // ignore cleanup error
    }
  };

  return { captureAt, dispose };
}

async function runChunkWith503Retry<T>(
  fn: () => Promise<Response>,
  onBusyRetry: (attempt: number) => void,
  maxRetries = 4
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      const resp = await fn();
      const parsed = await parseJsonResponseSafely<T & { error?: string }>(resp);
      if (resp.status === 503 || resp.status === 429 || resp.status === 502 || resp.status === 504) {
        if (attempt < maxRetries) {
          attempt += 1;
          onBusyRetry(attempt);
          await new Promise((r) => setTimeout(r, 1200 * attempt));
          continue;
        }
        throw new Error(parsed.errorText || 'Server busy (503) after retries.');
      }
      if (!parsed.ok || !parsed.data) {
        throw new Error(parsed.errorText || `Request failed (${resp.status})`);
      }
      return parsed.data as T;
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isTransient = /503|502|504|429|fetch|network|timeout|busy|overload|HTML instead of JSON/i.test(msg);
      if (isTransient && attempt < maxRetries) {
        attempt += 1;
        onBusyRetry(attempt);
        await new Promise((r) => setTimeout(r, 1200 * attempt));
        continue;
      }
      throw err;
    }
  }
}

export const VideoToScriptModal: React.FC<VideoToScriptModalProps> = ({
  onClose,
  initialFile = null,
  initialVideoUrl = '',
  initialVideoName = '',
  initialVideoDurationSec = 0,
  onApplyToEditor,
}) => {
  const [videoUrl, setVideoUrl] = useState<string>(initialVideoUrl);
  const [videoName, setVideoName] = useState<string>(initialVideoName);
  const [videoSizeBytes, setVideoSizeBytes] = useState<number>(0);
  const [videoDurationSec, setVideoDurationSec] = useState<number>(initialVideoDurationSec);
  const [videoDims, setVideoDims] = useState<{ w: number; h: number }>({ w: 1280, h: 720 });

  // 10-Min Trim State (never reject > 10 min video)
  const [needsTrimTo10Min, setNeedsTrimTo10Min] = useState<boolean>(false);
  const [trimStartSec, setTrimStartSec] = useState<number>(0);
  const [trimEndSec, setTrimEndSec] = useState<number>(initialVideoDurationSec);
  const [showTrimPanel, setShowTrimPanel] = useState<boolean>(false);

  const [style, setStyle] = useState<ScriptStyle>('funny_odia');
  const [statusText, setStatusText] = useState<string>(
    initialVideoUrl ? 'Ready — Start Commentary!' : 'Video Upload Karo'
  );
  const [errorText, setErrorText] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [frames, setFrames] = useState<VtsFrameSample[]>([]);
  const [scriptText, setScriptText] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Joined Continuous AI Voice + Export State
  const [joinedVoiceUrl, setJoinedVoiceUrl] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportPct, setExportPct] = useState<number>(0);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (videoUrl && videoUrl.startsWith('blob:') && videoUrl !== initialVideoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
      if (joinedVoiceUrl && joinedVoiceUrl.startsWith('blob:')) {
        URL.revokeObjectURL(joinedVoiceUrl);
      }
      if (exportedVideoUrl && exportedVideoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(exportedVideoUrl);
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [videoUrl, initialVideoUrl, joinedVoiceUrl, exportedVideoUrl]);

  const processSelectedFile = (file: File) => {
    setErrorText('');
    setStatusText('');
    setCopied(false);
    setProgressPct(0);
    setJoinedVoiceUrl('');
    setExportedVideoUrl('');

    // Rule 1: 600 MB limit check
    if (file.size > MAX_SIZE_BYTES) {
      const sizeMb = Math.round(file.size / (1024 * 1024));
      setErrorText(`Video 600 MB ru besi achi! (${sizeMb} MB)`);
      setStatusText('Video 600 MB ru besi achi!');
      return;
    }

    if (videoUrl && videoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(videoUrl);
    }

    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setVideoName(file.name);
    setVideoSizeBytes(file.size);
    setFrames([]);
    setScriptText('');
    setNeedsTrimTo10Min(false);
    setShowTrimPanel(false);
    setTrimStartSec(0);
    setTrimEndSec(0);

    // Probe real duration & dimensions
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.playsInline = true;
    probe.muted = true;
    probe.src = url;
    let settled = false;
    const finishProbe = (dur: number, vw: number, vh: number) => {
      if (settled) return;
      settled = true;
      const safeDur = Number.isFinite(dur) && dur > 0 ? dur : 20;
      setVideoDurationSec(safeDur);
      setVideoDims({ w: vw > 0 ? vw : 1280, h: vh > 0 ? vh : 720 });
      if (safeDur > MAX_DURATION_SEC) {
        // Rule 1: Do NOT reject directly! Show "Video 10 Min ru besi achi! Trim karo" + in-app Trim option
        setNeedsTrimTo10Min(true);
        setShowTrimPanel(true);
        setTrimStartSec(0);
        setTrimEndSec(MAX_DURATION_SEC);
        setStatusText('Video 10 Min ru besi achi! Trim karo (Please Trim To 10 Min)');
      } else {
        setNeedsTrimTo10Min(false);
        setShowTrimPanel(false);
        setTrimStartSec(0);
        setTrimEndSec(safeDur);
        setStatusText('Ready — Start Commentary!');
      }
    };
    probe.onloadedmetadata = () => finishProbe(probe.duration, probe.videoWidth, probe.videoHeight);
    probe.onerror = () => finishProbe(20, 1280, 720);
    window.setTimeout(() => finishProbe(probe.duration || 20, probe.videoWidth || 1280, probe.videoHeight || 720), 2200);
  };

  const handleUploadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      setErrorText('Video Upload Karo');
      return;
    }
    processSelectedFile(file);
  };

  useEffect(() => {
    if (initialFile) {
      processSelectedFile(initialFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  const handleApplyTrimTo10Min = () => {
    const safeStart = Math.max(0, Math.min(trimStartSec, Math.max(0, videoDurationSec - 5)));
    const safeEnd = Math.min(videoDurationSec, Math.min(trimEndSec, safeStart + MAX_DURATION_SEC));
    setTrimStartSec(safeStart);
    setTrimEndSec(safeEnd);
    setNeedsTrimTo10Min(false);
    setShowTrimPanel(false);
    setStatusText(
      `Trimmed To ${formatMinutesSeconds(safeEnd - safeStart)} (${formatMinutesSeconds(safeStart)} - ${formatMinutesSeconds(safeEnd)})`
    );
    if (videoRef.current) {
      videoRef.current.currentTime = safeStart;
    }
  };

  const handleAnalyzeAndWriteScript = async () => {
    const vid = videoRef.current;
    if (!videoUrl || !vid) {
      setErrorText('Video Upload Karo');
      return;
    }

    if (videoSizeBytes > MAX_SIZE_BYTES) {
      setErrorText('Video 600 MB ru besi achi!');
      return;
    }

    const activeDur = Math.max(
      1,
      (trimEndSec > trimStartSec ? trimEndSec : videoDurationSec || vid.duration || 20) -
        trimStartSec
    );
    if (activeDur > MAX_DURATION_SEC + 0.5 || needsTrimTo10Min) {
      setNeedsTrimTo10Min(true);
      setShowTrimPanel(true);
      setErrorText('Video 10 Min ru besi achi! Trim karo');
      return;
    }

    setErrorText('');
    setCopied(false);
    setIsAnalyzing(true);
    setJoinedVoiceUrl('');
    setExportedVideoUrl('');
    setScriptText('');
    setProgressPct(2);

    let sampler: Reusable720pSampler | null = null;
    try {
      const sizeMb = Math.max(1, Math.round(videoSizeBytes / (1024 * 1024)));
      // Keep original video untouched, build 720p AI copy (600MB -> 80MB target)
      if (videoSizeBytes > AUTO_COMPRESS_BYTES) {
        setStatusText(`Compress karuchi... ${sizeMb}MB -> ${AI_COPY_TARGET_MB}MB (720p · 2Mbps)`);
        setProgressPct(5);
      } else {
        setStatusText('Preparing 720p AI copy...');
        setProgressPct(4);
      }

      sampler = await createCompressed720pSampler(videoUrl);

      // Split into 1-min + 1-min chunks (max 10 chunks), NEVER send full 600MB video at once
      const totalChunks = Math.max(1, Math.min(10, Math.ceil(activeDur / CHUNK_LEN_SEC)));
      const collectedSamples: VtsFrameSample[] = [];
      const commentaryChunks: string[] = [];
      const ttsWavChunks: { offsetSec: number; audioBase64: string }[] = [];

      let previousLastLine = '';
      let rollingSummary = '';
      const voiceActor =
        style === 'funny_odia' || style === 'odia'
          ? 'Puck'
          : style === 'hindi'
          ? 'Kore'
          : style === 'funny'
          ? 'Puck'
          : 'Fenrir';

      for (let idx = 0; idx < totalChunks; idx++) {
        const chunkNumber = idx + 1;
        const chunkOffsetSec = idx * CHUNK_LEN_SEC;
        const chunkDuration = Math.min(CHUNK_LEN_SEC, activeDur - chunkOffsetSec);
        const chunkAbsStart = trimStartSec + chunkOffsetSec;

        setStatusText(`Processing ${chunkNumber}/${totalChunks} Min...`);
        setProgressPct(Math.round(8 + (idx / totalChunks) * 84));

        // Extract 3 compressed 720p JPEG keyframes for this 1-minute chunk via single reusable decoder
        const sampleFractions = [0.18, 0.5, 0.84];
        const frameDataUrls: string[] = [];
        for (const frac of sampleFractions) {
          const tSec = Number((chunkAbsStart + chunkDuration * frac).toFixed(2));
          const shot = await sampler.captureAt(tSec);
          collectedSamples.push({ time: tSec, brightness: shot.brightness });
          if (shot.dataUrl) frameDataUrls.push(shot.dataUrl);
        }

        // Continuous commentary connected to previous chunk + 503 auto-retry for THIS chunk only
        const chunkResult = await runChunkWith503Retry<{
          commentaryText: string;
          lastLine: string;
          shortSummary: string;
        }>(
          () =>
            fetch(resolveApiUrl('/api/ai/live-commentary-chunk'), {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify({
                frames: frameDataUrls,
                chunkIndex: chunkNumber,
                totalChunks,
                chunkDurationSec: chunkDuration,
                style,
                previousLastLine,
                rollingSummary,
              }),
            }),
          (attempt) => {
            setStatusText(
              `Server Busy (503) — Retrying ${chunkNumber}/${totalChunks} Min Only (Attempt ${attempt})...`
            );
          }
        );

        const chunkText = (chunkResult.commentaryText || '').trim();
        if (chunkText) {
          commentaryChunks.push(chunkText);
          setScriptText(commentaryChunks.join('\n\n'));
        }
        previousLastLine =
          chunkResult.lastLine ||
          chunkText.split(/[.!?।\n]+/).filter(Boolean).pop() ||
          previousLastLine;
        rollingSummary = chunkResult.shortSummary || rollingSummary;

        // Synthesize continuous spoken voiceover for THIS 1-min chunk (with 503 auto-retry per chunk)
        if (chunkText) {
          const ttsRes = await runChunkWith503Retry<{ audioBase64: string }>(
            () =>
              fetch(resolveApiUrl('/api/ai/tts'), {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Accept: 'application/json',
                },
                body: JSON.stringify({
                  text: chunkText,
                  voiceName: voiceActor,
                  style:
                    style === 'funny_odia'
                      ? 'Energetic hilarious Funny Odia live video commentator speaking natural Odia'
                      : style === 'odia'
                      ? 'Natural energetic Odia live video commentator speaking clear Odia'
                      : style === 'hindi'
                      ? 'Energetic continuous Hindi/Hinglish live gameplay commentator'
                      : style === 'funny'
                      ? 'Witty energetic funny live video commentator'
                      : 'Exciting crisp English live video commentator',
                }),
              }),
            (attempt) => {
              setStatusText(
                `Voice 503 Busy — Retrying Audio ${chunkNumber}/${totalChunks} Min (Attempt ${attempt})...`
              );
            }
          );
          if (ttsRes.audioBase64) {
            ttsWavChunks.push({
              offsetSec: chunkOffsetSec,
              audioBase64: ttsRes.audioBase64,
            });
          }
        }

        setFrames([...collectedSamples]);
      }

      // Join all commentary voice chunks into ONE continuous WAV track aligned with ORIGINAL video
      setStatusText('Joining All Commentary Voice & Original Video...');
      setProgressPct(96);
      if (ttsWavChunks.length > 0) {
        const joinedUrl = stitchWavChunksToSingleWavUrl(ttsWavChunks, activeDur);
        setJoinedVoiceUrl(joinedUrl);
      }

      setProgressPct(100);
      setStatusText(
        `Done (${totalChunks}/${totalChunks} Min) — Continuous Commentary & Voice Joined!`
      );
    } catch (err: unknown) {
      setErrorText(err instanceof Error ? err.message : 'Commentary generation failed.');
      setStatusText('');
    } finally {
      sampler?.dispose();
      setIsAnalyzing(false);
    }
  };

  const handleStyleChange = (nextStyle: ScriptStyle) => {
    setStyle(nextStyle);
  };

  const handleCopyScript = async () => {
    if (!scriptText) return;
    try {
      await navigator.clipboard.writeText(scriptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setErrorText('Could not copy script automatically.');
    }
  };

  const handleSpeakScript = () => {
    // Prefer joined AI commentary voice track if available!
    if (joinedVoiceUrl) {
      const audioEl = voiceAudioRef.current;
      if (audioEl) {
        if (isSpeaking) {
          audioEl.pause();
          videoRef.current?.pause();
          setIsSpeaking(false);
        } else {
          audioEl.src = joinedVoiceUrl;
          audioEl.currentTime = 0;
          audioEl.play().catch(() => {});
          if (videoRef.current) {
            videoRef.current.currentTime = trimStartSec;
            videoRef.current.volume = 0.2;
            videoRef.current.play().catch(() => {});
          }
          setIsSpeaking(true);
        }
        return;
      }
    }

    if (!scriptText || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(scriptText);
    u.lang =
      style === 'funny_odia' || style === 'odia'
        ? 'or-IN'
        : style === 'hindi'
        ? 'hi-IN'
        : 'en-US';
    u.onend = () => setIsSpeaking(false);
    u.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const handleExportJoinedVideo = async () => {
    if (!videoUrl || isExporting) return;
    const activeDur = Math.max(
      1,
      (trimEndSec > trimStartSec ? trimEndSec : videoDurationSec || 20) - trimStartSec
    );
    setIsExporting(true);
    setExportPct(1);
    setErrorText('');

    try {
      const now = Date.now();
      const mainClip: TimelineClip = {
        id: `clip_${now}`,
        title: videoName || 'Gameplay Video',
        kind: 'video',
        src: videoUrl,
        duration: activeDur,
        sourceDuration: videoDurationSec || activeDur,
        trimStart: trimStartSec,
        trimEnd: trimStartSec + activeDur,
        speed: 1,
        cameraMotion: 'static',
        accentHex: '#00ff88',
        preserveAudio: true,
        volume: 25,
        naturalWidth: videoDims.w,
        naturalHeight: videoDims.h,
      };
      const draft: ProjectDraft = {
        id: `vts_exp_${now}`,
        title: `Live_Commentary_${videoName.replace(/\.[^/.]+$/, '') || 'Video'}`,
        updatedAt: now,
        aspectRatio: 'original',
        scaleMode: 'fit',
        clips: [mainClip],
        audioClips: joinedVoiceUrl
          ? [
              {
                id: `voice_${now}`,
                title: 'AI Continuous Live Commentary',
                kind: 'tts',
                audioUrl: joinedVoiceUrl,
                startTime: 0,
                duration: activeDur,
                volume: 1,
              },
            ]
          : [],
        captions: [],
        effects: {
          ultraHd4K: false,
          ultraHdLevel: 50,
          retouchEnabled: false,
          retouchSmooth: 0,
          retouchGlow: 0,
          stabilizeEnabled: false,
          stabilizeStrength: 0,
          opticalFlowEnabled: false,
          aiRemoverEnabled: false,
        },
      };

      const isPortrait = videoDims.h > videoDims.w;
      const exportDims = isPortrait ? { w: 720, h: 1280 } : { w: 1280, h: 720 };

      const exported = await exportTimelineToMp4({
        project: draft,
        clipRanges: [{ clip: mainClip, start: 0, end: activeDur, effectiveDur: activeDur }],
        totalDuration: activeDur,
        dims: exportDims,
        resolution: '720p',
        fps: 30,
        scaleMode: 'fit',
        noWatermark: true,
        onProgress: ({ percent }) => setExportPct(percent),
      });

      const outUrl = URL.createObjectURL(exported.blob);
      setExportedVideoUrl(outUrl);
      const a = document.createElement('a');
      a.href = outUrl;
      a.download = `AI_Live_Commentary_${Math.round(activeDur)}s.${exported.mimeType.includes('mp4') ? 'mp4' : 'webm'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setStatusText('Final Video With Joined Commentary Exported!');
    } catch (err: unknown) {
      setErrorText(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const activeClipDuration = Math.max(
    0,
    (trimEndSec > trimStartSec ? trimEndSec : videoDurationSec) - trimStartSec
  );

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-y-auto">
      <audio
        ref={voiceAudioRef}
        onEnded={() => {
          setIsSpeaking(false);
          videoRef.current?.pause();
        }}
        className="hidden"
      />

      {/* Header */}
      <header className="sticky top-0 z-20 bg-black/95 backdrop-blur-md border-b border-white/10 px-4 h-14 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-10 h-10 rounded-xl bg-[#14161A] border border-white/10 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-display font-bold text-[#00ff88] truncate">
              AI Live Commentary
            </h1>
            <p className="text-[11px] text-zinc-400 truncate">
              Max 600 MB / 10 Min · 80MB 720p AI Copy · 1-Min Chunks
            </p>
          </div>
        </div>
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#00ff88] to-[#00bfff] text-black flex items-center justify-center shrink-0">
          <Gamepad2 className="w-5 h-5" />
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-5 pb-12">
        <div
          id="videoToScriptPage"
          className="bg-black p-4 rounded-[20px] border border-[#333333] space-y-3.5"
        >
          <p className="text-[#00ff88] font-display font-bold text-base flex items-center gap-2">
            <FileText className="w-4 h-4 shrink-0" />
            <span>AI Live Commentary (600 MB / 10 Min)</span>
          </p>

          <input
            ref={fileInputRef}
            id="vtsUpload"
            type="file"
            accept="video/*"
            onChange={handleUploadChange}
            className="sr-only"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#00ff88] to-[#00bfff] text-black font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] transition-transform"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Gameplay Video</span>
          </button>

          {videoUrl && (
            <div className="space-y-1.5">
              <video
                ref={videoRef}
                id="vtsPreview"
                src={videoUrl}
                controls
                playsInline
                className="w-full rounded-xl bg-zinc-950 max-h-72 object-contain"
              />
              <div className="flex items-center justify-between gap-2">
                <p id="vtsInfo" className="text-[#aaaaaa] text-xs font-mono-tabular truncate">
                  Video: {videoName} ({Math.max(1, Math.round(videoSizeBytes / (1024 * 1024)))}MB ·{' '}
                  {formatMinutesSeconds(activeClipDuration || videoDurationSec)})
                </p>
                {videoDurationSec > MAX_DURATION_SEC && (
                  <button
                    type="button"
                    onClick={() => setShowTrimPanel((s) => !s)}
                    className="px-2.5 py-1 rounded-lg bg-[#1c2026] border border-[#00ff88]/50 text-[#00ff88] text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Scissors className="w-3 h-3" />
                    <span>Trim 10m</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* In-App Trim To 10 Min Panel (Shown when video > 10 Min) */}
          {showTrimPanel && videoDurationSec > MAX_DURATION_SEC && (
            <div className="bg-[#111418] border border-amber-400/50 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-amber-300 text-xs font-bold flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Please Trim To 10 Min (Max 10:00)</span>
                </p>
                <span className="text-[11px] font-mono-tabular text-[#00ff88]">
                  {formatMinutesSeconds(trimStartSec)} → {formatMinutesSeconds(trimEndSec)}
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 flex justify-between">
                  <span>Start Time</span>
                  <span className="font-mono-tabular text-white">
                    {formatMinutesSeconds(trimStartSec)}
                  </span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, Math.floor(videoDurationSec - 10))}
                  value={trimStartSec}
                  onChange={(e) => {
                    const nextStart = Number(e.target.value);
                    setTrimStartSec(nextStart);
                    setTrimEndSec(Math.min(videoDurationSec, nextStart + MAX_DURATION_SEC));
                    if (videoRef.current) videoRef.current.currentTime = nextStart;
                  }}
                  className="w-full accent-[#00ff88]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 flex justify-between">
                  <span>End Time (Max 10 Min Span)</span>
                  <span className="font-mono-tabular text-white">
                    {formatMinutesSeconds(trimEndSec)}
                  </span>
                </label>
                <input
                  type="range"
                  min={Math.min(videoDurationSec, trimStartSec + 5)}
                  max={Math.min(videoDurationSec, trimStartSec + MAX_DURATION_SEC)}
                  value={trimEndSec}
                  onChange={(e) => setTrimEndSec(Number(e.target.value))}
                  className="w-full accent-[#00bfff]"
                />
              </div>

              <button
                type="button"
                onClick={handleApplyTrimTo10Min}
                className="w-full py-2.5 px-3 rounded-lg bg-[#00ff88] text-black font-display font-bold text-xs cursor-pointer"
              >
                Trim To {formatMinutesSeconds(Math.min(MAX_DURATION_SEC, trimEndSec - trimStartSec))}
              </button>
            </div>
          )}

          <select
            id="vtsStyle"
            value={style}
            onChange={(e) => handleStyleChange(e.target.value as ScriptStyle)}
            className="w-full p-3 rounded-xl bg-[#222222] text-white text-sm border border-[#444444] focus:outline-none focus:border-[#00ff88]"
          >
            <option value="funny_odia">Funny Odia (Odia)</option>
            <option value="odia">Odia Commentary (Odia)</option>
            <option value="hindi">Hindi Style Script</option>
            <option value="english">English Style Script</option>
            <option value="funny">Funny Style Script</option>
          </select>

          <button
            type="button"
            onClick={handleAnalyzeAndWriteScript}
            disabled={isAnalyzing}
            className="w-full py-3.5 px-4 rounded-xl bg-[#00ff88] text-black font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.99] transition-transform"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{statusText || 'Processing...'}</span>
              </>
            ) : (
              <span>Analyze Video And Write Script</span>
            )}
          </button>

          {isAnalyzing && (
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-gradient-to-r from-[#00ff88] to-[#00bfff] transition-all duration-200"
              />
            </div>
          )}

          {errorText && (
            <p className="text-red-400 text-xs font-semibold">{errorText}</p>
          )}

          {statusText && (
            <p id="vtsStatus" className="text-[#ffaa00] text-[13px] font-medium">
              {statusText}
              {frames.length > 0 ? ` (${frames.length} frames checked)` : ''}
            </p>
          )}

          {scriptText && (
            <div
              id="vtsResult"
              className="bg-[#111111] border border-[#333333] rounded-xl p-3.5 space-y-2.5"
            >
              <p
                id="vtsScriptText"
                className="text-white text-sm whitespace-pre-line leading-relaxed max-h-60 overflow-y-auto"
              >
                {scriptText}
              </p>

              <button
                type="button"
                onClick={handleCopyScript}
                className="w-full py-2.5 px-3 rounded-[10px] bg-[#222222] hover:bg-[#2a2a2a] text-white text-sm font-semibold border border-[#444444] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#00ff88]" />
                    <span className="text-[#00ff88]">Script Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Script</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSpeakScript}
                className="w-full py-2.5 px-3 rounded-[10px] bg-gradient-to-r from-[#00ff88] to-[#00bfff] text-black font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] transition-transform"
              >
                {isSpeaking ? (
                  <>
                    <Square className="w-4 h-4 fill-black" />
                    <span>Stop Listening</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" />
                    <span>{joinedVoiceUrl ? 'Play Video With Commentary' : 'Listen To Script'}</span>
                  </>
                )}
              </button>

              {joinedVoiceUrl && !isAnalyzing && (
                <div className="space-y-2">
                  {onApplyToEditor && (
                    <button
                      type="button"
                      onClick={() =>
                        onApplyToEditor(
                          joinedVoiceUrl,
                          `AI Commentary · ${style}`,
                          Math.max(3, videoDurationSec || 10)
                        )
                      }
                      className="w-full py-2.5 px-3 rounded-[10px] bg-[#00ff88] hover:bg-emerald-300 text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>Add Commentary To Timeline</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={handleExportJoinedVideo}
                    className="w-full py-2.5 px-3 rounded-[10px] bg-white hover:bg-zinc-200 text-black font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isExporting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Exporting Final Video {exportPct}%...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        <span>Export Final Video</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {exportedVideoUrl && (
                <a
                  href={exportedVideoUrl}
                  download={`AI_Live_Commentary_${videoName || 'video'}.mp4`}
                  className="w-full py-2 px-3 rounded-[10px] bg-[#00ff88]/15 border border-[#00ff88] text-[#00ff88] text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Final Exported Video</span>
                </a>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
