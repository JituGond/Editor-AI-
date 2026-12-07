import React, { useEffect, useRef, useState } from 'react';
import {
  FileAudio,
  Film,
  Loader2,
  Mic,
  Music,
  Pause,
  Play,
  Plus,
  Search,
  Sparkles,
  Square,
  Volume2,
  Waves,
} from 'lucide-react';
import { AICaptainStyle, AudioClip, ProjectDraft } from '../types/editor';
import { SOUND_FX_40, TRENDING_SONGS_40 } from '../data/filtersAndTemplatesCatalog';
import {
  createLowVolumeBgmWavUrl,
  createSoundFxWavUrl,
  createTrendingSongWavUrl,
} from '../utils/bgmGenerator';
import { apiPostJson } from '../utils/apiClient';

type AudioTab = 'music' | 'sfx' | 'files' | 'extract' | 'record' | 'ai-audio';

interface AudioLibraryPanelProps {
  project: ProjectDraft;
  currentTime: number;
  totalDuration: number;
  onAddAudioClip: (clip: AudioClip) => void;
  onToast: (msg: string) => void;
}

export const AudioLibraryPanel: React.FC<AudioLibraryPanelProps> = ({
  project,
  currentTime,
  totalDuration,
  onAddAudioClip,
  onToast,
}) => {
  const [tab, setTab] = useState<AudioTab>('music');
  const [searchQuery, setSearchQuery] = useState('');
  const [playingPreviewId, setPlayingPreviewId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const extractVideoInputRef = useRef<HTMLInputElement | null>(null);

  // Record audio state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<BlobPart[]>([]);
  const recordTimerRef = useRef<number | null>(null);

  // AI Audio / Extract state
  const [extractBusy, setExtractBusy] = useState(false);
  const [aiStyle, setAiStyle] = useState<AICaptainStyle>('vlog');
  const [aiTtsPrompt, setAiTtsPrompt] = useState('Welcome to this video, watch till the end!');
  const [aiBusy, setAiBusy] = useState(false);

  const stopPreview = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setPlayingPreviewId(null);
  };

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) previewAudioRef.current.pause();
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
    };
  }, []);

  const togglePlayPreview = (id: string, url: string) => {
    if (playingPreviewId === id) {
      stopPreview();
      return;
    }
    stopPreview();
    const audio = new Audio(url);
    audio.volume = 0.8;
    audio.onended = () => setPlayingPreviewId(null);
    audio.play().catch(() => {});
    previewAudioRef.current = audio;
    setPlayingPreviewId(id);
  };

  const filteredSongs = TRENDING_SONGS_40.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) ||
      s.artist.toLowerCase().includes(q) ||
      s.genre.toLowerCase().includes(q)
    );
  });

  const filteredSfx = SOUND_FX_40.filter((fx) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return fx.title.toLowerCase().includes(q) || fx.category.toLowerCase().includes(q);
  });

  const handleImportAudioFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const title = file.name.replace(/\.[^.]+$/, '') || 'Imported Audio';
    onAddAudioClip({
      id: `aud_file_${Date.now()}`,
      title,
      kind: 'imported',
      audioUrl: url,
      startTime: 0,
      duration: Math.max(4, totalDuration),
      volume: 0.9,
    });
    onToast(`Added Audio File: ${title}`);
  };

  const extractAudioFromUrl = async (videoUrl: string, titleLabel: string) => {
    setExtractBusy(true);
    try {
      const resp = await fetch(videoUrl);
      const arr = await resp.arrayBuffer();
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(arr);
      await ctx.close().catch(() => {});

      const numChannels = Math.min(2, decoded.numberOfChannels);
      const length = decoded.length;
      const sr = decoded.sampleRate;
      const wavBuf = new ArrayBuffer(44 + length * numChannels * 2);
      const view = new DataView(wavBuf);
      const writeStr = (offset: number, s: string) => {
        for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
      };
      writeStr(0, 'RIFF');
      view.setUint32(4, 36 + length * numChannels * 2, true);
      writeStr(8, 'WAVE');
      writeStr(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, numChannels, true);
      view.setUint32(24, sr, true);
      view.setUint32(28, sr * numChannels * 2, true);
      view.setUint16(32, numChannels * 2, true);
      view.setUint16(34, 16, true);
      writeStr(36, 'data');
      view.setUint32(40, length * numChannels * 2, true);

      const channels = Array.from({ length: numChannels }, (_, ch) => decoded.getChannelData(ch));
      let offset = 44;
      for (let i = 0; i < length; i++) {
        for (let ch = 0; ch < numChannels; ch++) {
          const sample = Math.max(-1, Math.min(1, channels[ch][i]));
          view.setInt16(offset, Math.round(sample * 32767), true);
          offset += 2;
        }
      }

      const wavUrl = URL.createObjectURL(new Blob([wavBuf], { type: 'audio/wav' }));
      onAddAudioClip({
        id: `aud_ext_${Date.now()}`,
        title: `Extracted: ${titleLabel}`,
        kind: 'imported',
        audioUrl: wavUrl,
        startTime: 0,
        duration: decoded.duration,
        volume: 1,
      });
      onToast(`Audio Extracted: ${titleLabel}`);
    } catch {
      onToast('No audio stream found in selected video');
    } finally {
      setExtractBusy(false);
    }
  };

  const handleStartRecord = async () => {
    setRecordError(null);
    setRecordedUrl(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setRecordError('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      recordChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedUrl(url);
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecordSeconds(0);
      setIsRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setRecordError('Microphone permission denied or unavailable.');
    }
  };

  const handleStopRecord = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    setIsRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleGenerateAiBgm = () => {
    const url = createLowVolumeBgmWavUrl(Math.max(10, totalDuration), aiStyle);
    onAddAudioClip({
      id: `aud_aibgm_${Date.now()}`,
      title: `AI ${aiStyle.toUpperCase()} Beat`,
      kind: 'bgm',
      audioUrl: url,
      startTime: 0,
      duration: Math.max(8, totalDuration),
      volume: 0.45,
    });
    onToast(`Added AI ${aiStyle} soundtrack to timeline`);
  };

  const handleGenerateAiTts = async () => {
    if (!aiTtsPrompt.trim()) return;
    setAiBusy(true);
    try {
      const data = await apiPostJson<{ audioBase64: string; mimeType?: string }>('/api/ai/tts', {
        text: aiTtsPrompt,
        voiceName: 'Kore',
      });
      const bin = atob(data.audioBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
      const url = URL.createObjectURL(blob);
      onAddAudioClip({
        id: `aud_aivoice_${Date.now()}`,
        title: `AI Voice: ${aiTtsPrompt.slice(0, 18)}`,
        kind: 'tts',
        audioUrl: url,
        startTime: currentTime,
        duration: 5,
        volume: 1,
      });
      onToast('AI Voiceover Added to Timeline');
    } catch {
      onToast('AI Voice API unavailable — try Music or Record');
    } finally {
      setAiBusy(false);
    }
  };

  const activeVideoClip = project.clips.find((c) => c.kind === 'video' && c.src);

  return (
    <div className="space-y-3 text-xs text-white">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleImportAudioFile}
        className="sr-only"
      />
      <input
        ref={extractVideoInputRef}
        type="file"
        accept="video/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void extractAudioFromUrl(URL.createObjectURL(f), f.name.replace(/\.[^.]+$/, ''));
        }}
        className="sr-only"
      />

      {/* Audio Section Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 border-b border-white/10">
        {(
          [
            { id: 'music', label: 'Music (40)', icon: <Music className="w-3.5 h-3.5" /> },
            { id: 'sfx', label: 'Sound FX (40)', icon: <Waves className="w-3.5 h-3.5" /> },
            { id: 'files', label: 'Files', icon: <FileAudio className="w-3.5 h-3.5" /> },
            { id: 'extract', label: 'Extract Audio', icon: <Film className="w-3.5 h-3.5" /> },
            { id: 'record', label: 'Record', icon: <Mic className="w-3.5 h-3.5" /> },
            { id: 'ai-audio', label: 'AI Audio', icon: <Sparkles className="w-3.5 h-3.5" /> },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              tab === item.id
                ? 'bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black'
                : 'bg-[#181a20] text-zinc-300 border border-white/10 hover:text-white'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* SEARCH FOR MUSIC / SOUND FX */}
      {(tab === 'music' || tab === 'sfx') && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              tab === 'music'
                ? 'Search 40 trending songs (Lo-Fi, Trap, Bolly, Neon...)'
                : 'Search 40 Sound FX (Whoosh, Boom, Pop, Bell...)'
            }
            className="w-full h-9 pl-8 pr-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00E5B0]"
          />
        </div>
      )}

      {/* 40 TRENDING SONGS */}
      {tab === 'music' && (
        <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
          {filteredSongs.map((song) => {
            const wavUrl = createTrendingSongWavUrl(song.id, song.bpm, song.rootHz, song.mood);
            const isPlaying = playingPreviewId === song.id;
            return (
              <div
                key={song.id}
                className="flex items-center justify-between gap-2.5 bg-[#16181f] border border-white/10 rounded-xl px-2.5 py-2"
              >
                <button
                  type="button"
                  onClick={() => togglePlayPreview(song.id, wavUrl)}
                  aria-label={isPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer ${
                    isPlaying ? 'bg-[#00E5B0] text-black' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-white truncate">{song.title}</p>
                  <p className="text-[10px] text-zinc-400 truncate">
                    {song.artist} · {song.genre} · {song.bpm} BPM
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    stopPreview();
                    onAddAudioClip({
                      id: `aud_${song.id}_${Date.now()}`,
                      title: song.title,
                      kind: 'bgm',
                      audioUrl: wavUrl,
                      startTime: 0,
                      duration: Math.max(song.durationSec, totalDuration),
                      volume: 0.45,
                    });
                    onToast(`Music Added: ${song.title}`);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#00E5B0] text-black font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Plus className="w-3 h-3 stroke-[2.6]" />
                  <span>Use</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 40 SOUND FX */}
      {tab === 'sfx' && (
        <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
          {filteredSfx.map((fx) => {
            const wavUrl = createSoundFxWavUrl(fx.id, fx.kind, fx.pitchFactor);
            const isPlaying = playingPreviewId === fx.id;
            return (
              <div
                key={fx.id}
                className="flex items-center justify-between gap-2.5 bg-[#16181f] border border-white/10 rounded-xl px-2.5 py-2"
              >
                <button
                  type="button"
                  onClick={() => togglePlayPreview(fx.id, wavUrl)}
                  aria-label={isPlaying ? `Pause ${fx.title}` : `Play ${fx.title}`}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer ${
                    isPlaying ? 'bg-[#0099FF] text-white' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-white truncate">{fx.title}</p>
                  <p className="text-[10px] text-zinc-400">
                    {fx.category} · {fx.durationSec}s
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    stopPreview();
                    onAddAudioClip({
                      id: `aud_${fx.id}_${Date.now()}`,
                      title: fx.title,
                      kind: 'sfx',
                      audioUrl: wavUrl,
                      startTime: currentTime,
                      duration: fx.durationSec,
                      volume: 0.9,
                    });
                    onToast(`SFX Added: ${fx.title}`);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0099FF] text-white font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Plus className="w-3 h-3 stroke-[2.6]" />
                  <span>Add</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* FILES */}
      {tab === 'files' && (
        <div className="p-4 rounded-xl bg-black/50 border border-white/10 text-center space-y-2.5">
          <FileAudio className="w-7 h-7 text-[#00E5B0] mx-auto" />
          <p className="font-semibold text-zinc-200">Import MP3, WAV, M4A, or AAC from device</p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-xl bg-[#00E5B0] text-black font-bold text-xs cursor-pointer"
          >
            Choose Audio File
          </button>
        </div>
      )}

      {/* EXTRACT AUDIO */}
      {tab === 'extract' && (
        <div className="space-y-2.5 bg-black/50 border border-white/10 rounded-xl p-3">
          {activeVideoClip?.src && (
            <button
              type="button"
              disabled={extractBusy}
              onClick={() => extractAudioFromUrl(activeVideoClip.src!, activeVideoClip.title)}
              className="w-full py-2.5 px-3 rounded-xl bg-[#00E5B0] text-black font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {extractBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
              <span>Extract Audio From Current Video ({activeVideoClip.title})</span>
            </button>
          )}
          <button
            type="button"
            disabled={extractBusy}
            onClick={() => extractVideoInputRef.current?.click()}
            className="w-full py-2.5 px-3 rounded-xl bg-[#1a1d26] border border-white/15 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-4 h-4 text-[#0099FF]" />
            <span>Pick Any Video From Device To Extract Audio</span>
          </button>
        </div>
      )}

      {/* RECORD */}
      {tab === 'record' && (
        <div className="bg-black/50 border border-white/10 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-zinc-200">Voiceover Microphone Recorder</span>
            <span className="font-mono-tabular text-[#00E5B0] font-bold">
              {Math.floor(recordSeconds / 60)}:{String(recordSeconds % 60).padStart(2, '0')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!isRecording ? (
              <button
                type="button"
                onClick={handleStartRecord}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>Start Recording</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopRecord}
                className="flex-1 py-2.5 rounded-xl bg-white text-black font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-black" />
                <span>Stop Recording</span>
              </button>
            )}
            {recordedUrl && (
              <button
                type="button"
                onClick={() => {
                  onAddAudioClip({
                    id: `aud_rec_${Date.now()}`,
                    title: `Voice Recording (${recordSeconds}s)`,
                    kind: 'record',
                    audioUrl: recordedUrl,
                    startTime: currentTime,
                    duration: Math.max(1, recordSeconds),
                    volume: 1,
                  });
                  setRecordedUrl(null);
                  onToast('Voice Recording Added to Timeline');
                }}
                className="px-3.5 py-2.5 rounded-xl bg-[#00E5B0] text-black font-bold cursor-pointer"
              >
                + Add
              </button>
            )}
          </div>
          {recordError && <p className="text-red-400 text-[11px]">{recordError}</p>}
        </div>
      )}

      {/* AI AUDIO */}
      {tab === 'ai-audio' && (
        <div className="space-y-2.5 bg-black/50 border border-white/10 rounded-xl p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-zinc-300">AI BGM Style:</span>
            <div className="flex items-center gap-1">
              {(['vlog', 'podcast', 'talking-head', 'live'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setAiStyle(st)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase cursor-pointer ${
                    aiStyle === st ? 'bg-[#00E5B0] text-black' : 'bg-[#181a20] text-zinc-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleGenerateAiBgm}
              className="px-2.5 py-1 rounded-lg bg-white text-black font-bold text-[11px] cursor-pointer shrink-0"
            >
              + Add AI BGM
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={aiTtsPrompt}
              onChange={(e) => setAiTtsPrompt(e.target.value)}
              placeholder="Write voiceover line..."
              className="flex-1 h-9 px-3 rounded-xl bg-[#181a20] border border-white/15 text-xs text-white"
            />
            <button
              type="button"
              disabled={aiBusy}
              onClick={handleGenerateAiTts}
              className="px-3 h-9 rounded-xl bg-gradient-to-r from-[#00E5B0] to-[#0099FF] text-black font-bold text-xs flex items-center gap-1 cursor-pointer disabled:opacity-60"
            >
              {aiBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>AI Voice</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
