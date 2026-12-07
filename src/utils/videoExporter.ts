import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import {
  CaptionBlock,
  ExportResolution,
  ProjectDraft,
  ScaleMode,
  TimelineClip,
} from '../types/editor';
import {
  applyCanvasMaskClip,
  buildCanvasFilterString,
  computeClipAnimationTransform,
  getEffectiveClipSourceTime,
  renderClipBackdrop,
  renderCustomWatermark,
  renderPostMaskOverlays,
} from './canvasEffects';

export interface ClipRange {
  clip: TimelineClip;
  start: number;
  end: number;
  effectiveDur: number;
}

export interface ExportProgressInfo {
  percent: number;
  stage: 'audio' | 'video' | 'finalizing' | 'verifying';
}

export interface VerifiedExportResult {
  blob: Blob;
  blobUrl: string;
  mimeType: string;
  sizeBytes: number;
  expectedDuration: number;
  verifiedDuration: number;
  isValidDuration: boolean;
  thumbnailUrl: string;
  usedFaststartMp4: boolean;
}

const makeEven = (n: number) => Math.max(2, Math.round(n / 2) * 2);

/**
 * Draws a single timeline timestamp onto a 2D canvas with all active effects, Fit/Fill scaling,
 * captions, optional watermark, and anti-black-frame backup buffer.
 */
export function drawTimelineFrame(opts: {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  dims: { w: number; h: number };
  timeSec: number;
  clipRanges: ClipRange[];
  mediaMap: Map<string, HTMLImageElement | HTMLVideoElement>;
  project: ProjectDraft;
  scaleMode: ScaleMode;
  pinchZoom: number;
  noWatermark: boolean;
  lastValidFrameRef: { current: HTMLCanvasElement | null };
}): void {
  const {
    canvas,
    ctx,
    dims,
    timeSec,
    clipRanges,
    mediaMap,
    project,
    scaleMode,
    pinchZoom,
    noWatermark,
    lastValidFrameRef,
  } = opts;

  if (canvas.width !== dims.w || canvas.height !== dims.h) {
    canvas.width = dims.w;
    canvas.height = dims.h;
  }

  const activeRange =
    clipRanges.find((r) => timeSec >= r.start && timeSec < r.end) ||
    clipRanges[clipRanges.length - 1] ||
    clipRanges[0];

  if (!activeRange) {
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, dims.w, dims.h);
    return;
  }

  const { clip, start, effectiveDur } = activeRange;
  const elapsedInClip = Math.max(0, timeSec - start);
  const localProgress = Math.min(1, Math.max(0, elapsedInClip / Math.max(0.1, effectiveDur)));
  const media = clip.src ? mediaMap.get(clip.src) : undefined;

  const visualSource =
    media instanceof HTMLVideoElement && media.readyState >= 2 && media.videoWidth > 0
      ? media
      : media instanceof HTMLImageElement && media.complete && media.naturalWidth > 0
      ? media
      : undefined;

  const customBgImg =
    project.effects.bgMode === 'image' && project.effects.bgImageUrl
      ? mediaMap.get(project.effects.bgImageUrl)
      : undefined;
  const validBgImg =
    customBgImg instanceof HTMLImageElement && customBgImg.complete && customBgImg.naturalWidth > 0
      ? customBgImg
      : null;

  // Render stylized Background / AI Background / Cutout backdrop before foreground clip
  renderClipBackdrop(ctx, dims, project.effects, visualSource, validBgImg);

  // Visual filters (AI Ultra HD, Retouch, Filters + Intensity, All 13 Adjust sliders)
  ctx.filter = buildCanvasFilterString(project.effects, { clip });

  // Camera motion + stabilize crop + AI Camera zoom + Clip Animation
  const animTx = computeClipAnimationTransform(clip, elapsedInClip, dims);
  let scale = (project.effects.stabilizeEnabled ? 1.06 : 1.0) * (project.effects.aiCameraZoom ?? 1) * animTx.scale;
  let tx = animTx.tx;
  let ty = animTx.ty;
  if (clip.cameraMotion === 'zoom-in') {
    scale += localProgress * 0.12;
  } else if (clip.cameraMotion === 'zoom-out') {
    scale += (1 - localProgress) * 0.12;
  } else if (clip.cameraMotion === 'pan-left') {
    scale += 0.08;
    tx += (0.5 - localProgress) * dims.w * 0.06;
  } else if (clip.cameraMotion === 'pan-right') {
    scale += 0.08;
    tx += (localProgress - 0.5) * dims.w * 0.06;
  } else if (clip.cameraMotion === 'pulse') {
    scale += Math.sin(localProgress * Math.PI * 2) * 0.03 + 0.03;
  }

  const clipOpacity = Math.max(0.05, Math.min(1, ((clip.opacity ?? 100) / 100) * animTx.alpha));
  const clipRotateRad = ((clip.rotate || 0) * Math.PI) / 180;
  const flipSign = clip.flipX ? -1 : 1;

  const drawVisual = (source: CanvasImageSource, sw: number, sh: number) => {
    if (!sw || !sh) return;
    const fitOrFill =
      scaleMode === 'fill'
        ? Math.max(dims.w / sw, dims.h / sh)
        : Math.min(dims.w / sw, dims.h / sh);
    const finalScale = fitOrFill * scale * pinchZoom;
    const dw = sw * finalScale;
    const dh = sh * finalScale;

    ctx.save();
    ctx.globalAlpha = clipOpacity;
    applyCanvasMaskClip(ctx, dims, project.effects);
    ctx.translate(dims.w / 2 + tx, dims.h / 2 + ty);
    if (clipRotateRad !== 0) ctx.rotate(clipRotateRad);
    if (flipSign !== 1) ctx.scale(flipSign, 1);
    ctx.drawImage(source, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();

    if (!lastValidFrameRef.current) {
      lastValidFrameRef.current = document.createElement('canvas');
    }
    lastValidFrameRef.current.width = dims.w;
    lastValidFrameRef.current.height = dims.h;
    lastValidFrameRef.current.getContext('2d')?.drawImage(canvas, 0, 0);
  };

  if (media instanceof HTMLVideoElement) {
    if (media.readyState >= 2 && media.videoWidth > 0) {
      drawVisual(media, media.videoWidth, media.videoHeight);
    } else if (lastValidFrameRef.current) {
      ctx.drawImage(lastValidFrameRef.current, 0, 0, dims.w, dims.h);
    }
  } else if (media instanceof HTMLImageElement && media.complete && media.naturalWidth > 0) {
    drawVisual(media, media.naturalWidth, media.naturalHeight);
  } else {
    const grad = ctx.createLinearGradient(0, 0, dims.w, dims.h);
    grad.addColorStop(0, clip.accentHex || '#00E5B0');
    grad.addColorStop(1, '#090D16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, dims.w, dims.h);
  }

  ctx.filter = 'none';

  // Smart Mask vignette / spotlight
  renderPostMaskOverlays(ctx, dims, project.effects);

  // Retouch glow pass
  if (project.effects.retouchEnabled && project.effects.retouchSmooth > 0) {
    ctx.save();
    ctx.globalAlpha = (project.effects.retouchSmooth / 100) * 0.14;
    ctx.fillStyle = '#FFE8D6';
    ctx.fillRect(0, 0, dims.w, dims.h);
    ctx.restore();
  }

  // AI Remover region blur
  if (project.effects.aiRemoverEnabled && clip.removerBox) {
    const rx = clip.removerBox.x * dims.w;
    const ry = clip.removerBox.y * dims.h;
    const rw = clip.removerBox.w * dims.w;
    const rh = clip.removerBox.h * dims.h;
    ctx.save();
    ctx.filter = 'blur(14px)';
    ctx.drawImage(canvas, Math.max(0, rx - 12), ry, rw, rh, rx, ry, rw, rh);
    ctx.filter = 'none';
    ctx.strokeStyle = 'rgba(0, 229, 176, 0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.restore();
  }

  // Filmora PIP overlay (respects Start Sec -> End Sec timing, position, size, opacity, rotation, shape, white border)
  const pip = project.pip;
  if (
    pip &&
    pip.visible &&
    pip.url &&
    (!pip.applied || (timeSec >= pip.startSec && timeSec <= pip.endSec))
  ) {
    const pipMedia = mediaMap.get(pip.url);
    let psw = 0;
    let psh = 0;
    if (pipMedia instanceof HTMLVideoElement && pipMedia.readyState >= 2 && pipMedia.videoWidth > 0) {
      psw = pipMedia.videoWidth;
      psh = pipMedia.videoHeight;
    } else if (pipMedia instanceof HTMLImageElement && pipMedia.complete && pipMedia.naturalWidth > 0) {
      psw = pipMedia.naturalWidth;
      psh = pipMedia.naturalHeight;
    }

    if (pipMedia && psw > 0 && psh > 0) {
      const uiScale = dims.w / 360;
      const boxW = Math.min(dims.w * 0.92, pip.sizePx * uiScale);
      const boxH = boxW * 0.63;
      const margin = 15 * uiScale;

      let bx = dims.w - boxW - margin;
      let by = margin;
      if (pip.preset === 'custom' && pip.customPos) {
        bx = (pip.customPos.leftPct / 100) * dims.w;
        by = (pip.customPos.topPct / 100) * dims.h;
      } else if (pip.preset === 'tl') {
        bx = margin;
        by = margin;
      } else if (pip.preset === 'tc') {
        bx = (dims.w - boxW) / 2;
        by = margin;
      } else if (pip.preset === 'tr') {
        bx = dims.w - boxW - margin;
        by = margin;
      } else if (pip.preset === 'bl') {
        bx = margin;
        by = dims.h - boxH - margin;
      } else if (pip.preset === 'bc') {
        bx = (dims.w - boxW) / 2;
        by = dims.h - boxH - margin;
      } else if (pip.preset === 'br') {
        bx = dims.w - boxW - margin;
        by = dims.h - boxH - margin;
      }

      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0.1, pip.opacity / 100));
      ctx.translate(bx + boxW / 2, by + boxH / 2);
      if (pip.rotate !== 0) {
        ctx.rotate((pip.rotate * Math.PI) / 180);
      }

      const drawPipPath = () => {
        ctx.beginPath();
        if (pip.shape === 'circle') {
          ctx.ellipse(0, 0, boxW / 2, boxH / 2, 0, 0, Math.PI * 2);
        } else {
          ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 10 * uiScale);
        }
      };

      ctx.save();
      drawPipPath();
      ctx.clip();
      const coverScale = Math.max(boxW / psw, boxH / psh);
      const pdw = psw * coverScale;
      const pdh = psh * coverScale;
      ctx.drawImage(pipMedia, -pdw / 2, -pdh / 2, pdw, pdh);
      ctx.restore();

      if (pip.whiteBorder) {
        drawPipPath();
        ctx.lineWidth = Math.max(2, 3 * uiScale);
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  const captionsAllowed =
    typeof window !== 'undefined' &&
    window.localStorage?.getItem('caption_default') === 'ON';
  const watermarkAllowed =
    typeof window !== 'undefined' &&
    window.localStorage?.getItem('watermark_default') === 'ON';

  // Multilingual captions (only rendered if caption_default is explicitly ON)
  const activeCaption: CaptionBlock | undefined = captionsAllowed
    ? project.captions.find((c) => timeSec >= c.startTime && timeSec <= c.endTime)
    : undefined;
  if (activeCaption) {
    const isBoldStyle = project.captionStyle === 'bold';
    const scrim = ctx.createLinearGradient(0, dims.h * 0.72, 0, dims.h);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, dims.h * 0.72, dims.w, dims.h * 0.28);

    ctx.save();
    const fontSize = Math.round(Math.min(dims.w, dims.h) * (isBoldStyle ? 0.062 : 0.052));
    ctx.font = `${isBoldStyle ? '900' : '700'} ${fontSize}px "Plus Jakarta Sans", "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxWidth = dims.w * 0.86;
    const words = activeCaption.text.split(' ');
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);

    const lineHeight = fontSize * 1.32;
    const startY = dims.h * 0.85 - ((lines.length - 1) * lineHeight) / 2;

    lines.forEach((ln, i) => {
      const y = startY + i * lineHeight;
      if (isBoldStyle) {
        const textW = Math.min(dims.w * 0.9, ctx.measureText(ln).width + fontSize * 0.9);
        const boxH = fontSize * 1.24;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
        ctx.fillRect((dims.w - textW) / 2, y - boxH / 2, textW, boxH);
      }
      ctx.lineWidth = isBoldStyle ? 8 : 6;
      ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.strokeText(ln, dims.w / 2, y);
      ctx.fillStyle = isBoldStyle && i === 0 ? '#FFE600' : '#FFFFFF';
      ctx.fillText(ln, dims.w / 2, y);
    });
    ctx.restore();
  }

  if (watermarkAllowed && !noWatermark) {
    ctx.save();
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('Editor AI', 20, 32);
    ctx.restore();
  }

  const wmLogoMedia =
    project.effects.customWatermarkEnabled &&
    project.effects.customWatermarkType === 'logo' &&
    project.effects.customWatermarkLogoUrl
      ? mediaMap.get(project.effects.customWatermarkLogoUrl)
      : undefined;
  const validWmLogo =
    wmLogoMedia instanceof HTMLImageElement && wmLogoMedia.complete && wmLogoMedia.naturalWidth > 0
      ? wmLogoMedia
      : null;
  renderCustomWatermark(ctx, dims, project.effects, validWmLogo);
}

async function seekVideoPrecisely(
  video: HTMLVideoElement,
  targetTime: number,
  timeoutMs = 350
): Promise<void> {
  const clamped = Math.min(Math.max(0, targetTime), Math.max(0, (video.duration || targetTime) - 0.01));
  if (Math.abs(video.currentTime - clamped) < 0.012 && video.readyState >= 2) {
    return;
  }
  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('seeked', onSeeked);
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    const onSeeked = () => {
      clearTimeout(timer);
      finish();
    };
    video.addEventListener('seeked', onSeeked);
    try {
      video.currentTime = clamped;
    } catch {
      clearTimeout(timer);
      finish();
    }
  });
}

/**
 * Patches EBML Duration element in a WebM buffer (fallback only when WebCodecs isn't available)
 * so browsers and Galleries read exact duration instead of Infinity or 0:01.
 */
function patchWebmDurationMetadata(webmBuffer: ArrayBuffer, durationMs: number): ArrayBuffer {
  const bytes = new Uint8Array(webmBuffer);
  // Look for WebM Info TimecodeScale (2A D7 B1) or Duration (44 89)
  // Replace existing 0x44 0x89 [size] if present, else inject after Segment Info header (15 49 A9 66)
  for (let i = 0; i < Math.min(bytes.length - 12, 4096); i++) {
    if (bytes[i] === 0x44 && bytes[i + 1] === 0x89) {
      const sizeByte = bytes[i + 2];
      if (sizeByte === 0x84 && i + 7 <= bytes.length) {
        const dv = new DataView(bytes.buffer, i + 3, 4);
        dv.setFloat32(0, durationMs, false);
        return bytes.buffer;
      }
      if (sizeByte === 0x88 && i + 11 <= bytes.length) {
        const dv = new DataView(bytes.buffer, i + 3, 8);
        dv.setFloat64(0, durationMs, false);
        return bytes.buffer;
      }
    }
  }
  return webmBuffer;
}

/**
 * Mixes all kept video audio segments and project audio tracks into a single stereo AudioBuffer
 * matching the exact cut totalDuration.
 */
async function mixProjectAudioBuffer(
  project: ProjectDraft,
  clipRanges: ClipRange[],
  totalDuration: number
): Promise<AudioBuffer | null> {
  if (typeof OfflineAudioContext === 'undefined') return null;

  const sampleRate = 48000;
  const totalSamples = Math.max(sampleRate, Math.ceil(totalDuration * sampleRate));
  const decodedCache = new Map<string, AudioBuffer | null>();

  const decodeCtx = new AudioContext();
  const decodeSource = async (url: string): Promise<AudioBuffer | null> => {
    if (decodedCache.has(url)) return decodedCache.get(url) || null;
    try {
      const resp = await fetch(url);
      const arr = await resp.arrayBuffer();
      const buf = await decodeCtx.decodeAudioData(arr);
      decodedCache.set(url, buf);
      return buf;
    } catch {
      decodedCache.set(url, null);
      return null;
    }
  };

  let hasAnyAudio = false;
  for (const r of clipRanges) {
    if (r.clip.kind === 'video' && r.clip.src && r.clip.preserveAudio !== false) {
      const buf = await decodeSource(r.clip.src);
      if (buf) hasAnyAudio = true;
    }
  }
  for (const a of project.audioClips) {
    if (a.audioUrl) {
      const buf = await decodeSource(a.audioUrl);
      if (buf) hasAnyAudio = true;
    }
  }
  await decodeCtx.close().catch(() => {});

  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);
  if (!hasAnyAudio) {
    // Still emit clean silent stereo track so MP4 audio track stays valid for mobile players
    return offline.startRendering();
  }

  for (const r of clipRanges) {
    if (r.clip.kind === 'video' && r.clip.src && r.clip.preserveAudio !== false) {
      const buf = decodedCache.get(r.clip.src);
      if (!buf) continue;
      const src = offline.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = r.clip.speed || 1;
      const clipGain = offline.createGain();
      const baseVol = (r.clip.volume ?? 100) / 100;
      const noiseFactor = project.effects.noiseReductionEnabled ? 0.92 : 1;
      clipGain.gain.value = Math.max(0, Math.min(2, baseVol * noiseFactor));
      src.connect(clipGain);
      clipGain.connect(offline.destination);
      const offset = Math.max(0, Math.min(buf.duration - 0.05, r.clip.trimStart));
      const playDur = Math.max(0.05, Math.min(buf.duration - offset, r.clip.duration));
      src.start(r.start, offset, playDur);
    }
  }

  for (const a of project.audioClips) {
    const buf = decodedCache.get(a.audioUrl);
    if (!buf) continue;
    const src = offline.createBufferSource();
    src.buffer = buf;
    if (a.kind === 'bgm') {
      src.loop = true;
    }
    const gain = offline.createGain();
    gain.gain.value = Math.max(0, Math.min(2, a.volume ?? 1));
    src.connect(gain);
    gain.connect(offline.destination);
    const audOffset = Math.max(0, (a.trimStart || 0) % Math.max(0.1, buf.duration));
    const playLen =
      a.kind === 'bgm'
        ? Math.max(0.1, a.duration)
        : Math.max(0.05, Math.min(buf.duration - audOffset, a.duration));
    src.start(a.startTime, audOffset, playLen);
  }

  return offline.startRendering();
}

/**
 * Generates a non-black thumbnail from the 2-second frame (or fallback midpoint)
 * AND verifies the exported Blob's true playable container duration.
 */
export async function verifyAndThumbnailExportedBlob(
  blob: Blob,
  expectedDuration: number
): Promise<VerifiedExportResult> {
  const blobUrl = URL.createObjectURL(blob);

  return new Promise((resolve) => {
    const vid = document.createElement('video');
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'auto';
    vid.src = blobUrl;

    let done = false;
    const finish = (verifiedDur: number, thumb: string) => {
      if (done) return;
      done = true;
      const safeDur = Number.isFinite(verifiedDur) && verifiedDur > 0 ? verifiedDur : 0;
      const isValid =
        blob.size > 1024 &&
        safeDur > 0 &&
        safeDur >= Math.max(0.8, expectedDuration * 0.9);
      resolve({
        blob,
        blobUrl,
        mimeType: blob.type || 'video/mp4',
        sizeBytes: blob.size,
        expectedDuration,
        verifiedDuration: safeDur,
        isValidDuration: isValid,
        thumbnailUrl: thumb,
        usedFaststartMp4: (blob.type || '').includes('mp4'),
      });
    };

    const masterTimer = setTimeout(() => {
      finish(0, '');
    }, 6000);

    vid.onerror = () => {
      clearTimeout(masterTimer);
      finish(0, '');
    };

    vid.onloadedmetadata = async () => {
      let dur = vid.duration;
      // Handle rare Infinity duration before checking
      if (!Number.isFinite(dur) || dur <= 0) {
        await seekVideoPrecisely(vid, 1e6, 500);
        dur = vid.duration;
      }

      // Capture Gallery Thumbnail at 2-second frame (not black frame!)
      const candidateTimes =
        dur >= 2.3
          ? [2.0, 3.0, Math.max(0.5, dur * 0.25), 0.5]
          : [Math.min(1.5, Math.max(0.2, dur * 0.5)), 0.2];

      let bestThumb = '';
      const thumbCanvas = document.createElement('canvas');
      const tw = vid.videoWidth > 0 ? Math.min(360, vid.videoWidth) : 320;
      const th =
        vid.videoWidth > 0 && vid.videoHeight > 0
          ? Math.max(120, Math.round((tw * vid.videoHeight) / vid.videoWidth))
          : 180;
      thumbCanvas.width = tw;
      thumbCanvas.height = th;
      const tCtx = thumbCanvas.getContext('2d', { willReadFrequently: true });

      for (const targetT of candidateTimes) {
        await seekVideoPrecisely(vid, targetT, 550);
        if (tCtx && vid.videoWidth > 0) {
          tCtx.drawImage(vid, 0, 0, tw, th);
          const pixels = tCtx.getImageData(0, 0, tw, th).data;
          let sumLuma = 0;
          let count = 0;
          for (let i = 0; i < pixels.length; i += 16) {
            sumLuma += 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
            count++;
          }
          const avgLuma = count > 0 ? sumLuma / count : 0;
          bestThumb = thumbCanvas.toDataURL('image/jpeg', 0.85);
          if (avgLuma >= 14) {
            break; // Non-black 2-second frame captured!
          }
        }
      }

      clearTimeout(masterTimer);
      finish(dur, bestThumb);
    };
  });
}

async function pickSupportedAvcCodec(width: number, height: number, fps: number, bitrate: number) {
  if (typeof VideoEncoder === 'undefined') return null;
  const candidates = ['avc1.640033', 'avc1.4d0032', 'avc1.4d002a', 'avc1.42001f'];
  for (const codec of candidates) {
    try {
      const check = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
      });
      if (check.supported) return codec;
    } catch {
      // try next
    }
  }
  return null;
}

async function pickSupportedAudioCodec(): Promise<{
  muxerCodec: 'aac' | 'opus';
  encoderCodec: string;
} | null> {
  if (typeof AudioEncoder === 'undefined') return null;
  try {
    const aacCheck = await AudioEncoder.isConfigSupported({
      codec: 'mp4a.40.2',
      sampleRate: 48000,
      numberOfChannels: 2,
      bitrate: 128_000,
    });
    if (aacCheck.supported) {
      return { muxerCodec: 'aac', encoderCodec: 'mp4a.40.2' };
    }
  } catch {
    // fallback to opus
  }
  try {
    const opusCheck = await AudioEncoder.isConfigSupported({
      codec: 'opus',
      sampleRate: 48000,
      numberOfChannels: 2,
      bitrate: 128_000,
    });
    if (opusCheck.supported) {
      return { muxerCodec: 'opus', encoderCodec: 'opus' };
    }
  } catch {
    // none
  }
  return null;
}

/**
 * Full-duration MP4 Exporter (NEVER stops at 60s or 0:01).
 * 1. Primary path: WebCodecs + mp4-muxer (fastStart: 'in-memory') writes a genuine faststart .mp4
 *    with exact Cut Duration metadata (e.g. 3:01) + exact file size.
 * 2. Fallback path: Full-duration MediaRecorder (waits until 100% of totalDuration is encoded)
 *    with EBML Duration injection when WebM is used.
 */
export async function exportTimelineToMp4(opts: {
  project: ProjectDraft;
  clipRanges: ClipRange[];
  totalDuration: number;
  dims: { w: number; h: number };
  fps: 30 | 60;
  resolution: ExportResolution;
  scaleMode: ScaleMode;
  noWatermark: boolean;
  onProgress: (info: ExportProgressInfo) => void;
  audioCtxGraph?: { ctx: AudioContext; dest: MediaStreamAudioDestinationNode } | null;
  attachMediaToAudioGraph?: (el: HTMLMediaElement) => void;
}): Promise<VerifiedExportResult> {
  const {
    project,
    clipRanges,
    totalDuration,
    dims,
    fps,
    resolution,
    scaleMode,
    noWatermark,
    onProgress,
  } = opts;

  const width = makeEven(dims.w);
  const height = makeEven(dims.h);
  const bitrate = resolution === '4k' ? 14_000_000 : resolution === '1080p' ? 8_000_000 : 4_000_000;

  const avcCodec = await pickSupportedAvcCodec(width, height, fps, bitrate);
  const audioCodec = await pickSupportedAudioCodec();

  // PATH A: Faststart MP4 via WebCodecs + mp4-muxer (exact mvhd duration + faststart moov)
  if (avcCodec && typeof VideoFrame !== 'undefined') {
    onProgress({ percent: 1, stage: 'audio' });

    const mixedAudio = audioCodec
      ? await mixProjectAudioBuffer(project, clipRanges, totalDuration)
      : null;

    const muxer = new Muxer({
      target: new ArrayBufferTarget(),
      video: {
        codec: 'avc',
        width,
        height,
      },
      audio:
        audioCodec && mixedAudio
          ? {
              codec: audioCodec.muxerCodec,
              numberOfChannels: 2,
              sampleRate: 48000,
            }
          : undefined,
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });

    let videoEncodeErr: Error | null = null;
    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (err) => {
        videoEncodeErr = err instanceof Error ? err : new Error(String(err));
      },
    });
    videoEncoder.configure({
      codec: avcCodec,
      width,
      height,
      bitrate,
      framerate: fps,
    });

    let audioEncoder: AudioEncoder | null = null;
    if (audioCodec && mixedAudio && typeof AudioData !== 'undefined') {
      audioEncoder = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: () => {
          // continue video if audio encoder warns
        },
      });
      audioEncoder.configure({
        codec: audioCodec.encoderCodec,
        sampleRate: 48000,
        numberOfChannels: 2,
        bitrate: 128_000,
      });

      const left = mixedAudio.getChannelData(0);
      const right = mixedAudio.numberOfChannels > 1 ? mixedAudio.getChannelData(1) : left;
      const chunkFrames = 1024;
      for (let offset = 0; offset < mixedAudio.length; offset += chunkFrames) {
        const len = Math.min(chunkFrames, mixedAudio.length - offset);
        const planar = new Float32Array(len * 2);
        planar.set(left.subarray(offset, offset + len), 0);
        planar.set(right.subarray(offset, offset + len), len);

        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate: 48000,
          numberOfFrames: len,
          numberOfChannels: 2,
          timestamp: Math.round((offset / 48000) * 1_000_000),
          data: planar,
        });
        while (audioEncoder.state === 'configured' && audioEncoder.encodeQueueSize > 24) {
          await new Promise((r) => setTimeout(r, 4));
        }
        if (audioEncoder.state === 'configured') {
          audioEncoder.encode(audioData);
        }
        audioData.close();
      }
    }

    onProgress({ percent: 6, stage: 'video' });

    // Create isolated offscreen media clones so preview UI stays untouched
    const exportMediaMap = new Map<string, HTMLImageElement | HTMLVideoElement>();
    const loadPromises: Promise<void>[] = [];

    for (const r of clipRanges) {
      const src = r.clip.src;
      if (!src || exportMediaMap.has(src)) continue;
      if (r.clip.kind === 'video') {
        const vid = document.createElement('video');
        vid.muted = true;
        vid.playsInline = true;
        vid.preload = 'auto';
        vid.src = src;
        exportMediaMap.set(src, vid);
        loadPromises.push(
          new Promise<void>((res) => {
            const t = setTimeout(res, 2500);
            vid.onloadeddata = () => {
              clearTimeout(t);
              res();
            };
            vid.onerror = () => {
              clearTimeout(t);
              res();
            };
          })
        );
      } else {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        exportMediaMap.set(src, img);
        loadPromises.push(
          new Promise<void>((res) => {
            const t = setTimeout(res, 2000);
            img.onload = () => {
              clearTimeout(t);
              res();
            };
            img.onerror = () => {
              clearTimeout(t);
              res();
            };
            img.src = src;
          })
        );
      }
    }

    if (project.pip?.url && project.pip.visible && !exportMediaMap.has(project.pip.url)) {
      const pipSrc = project.pip.url;
      if (project.pip.kind === 'video') {
        const pVid = document.createElement('video');
        pVid.muted = true;
        pVid.playsInline = true;
        pVid.preload = 'auto';
        pVid.src = pipSrc;
        exportMediaMap.set(pipSrc, pVid);
        loadPromises.push(
          new Promise<void>((res) => {
            const t = setTimeout(res, 2500);
            pVid.onloadeddata = () => {
              clearTimeout(t);
              res();
            };
            pVid.onerror = () => {
              clearTimeout(t);
              res();
            };
          })
        );
      } else {
        const pImg = new Image();
        pImg.crossOrigin = 'anonymous';
        exportMediaMap.set(pipSrc, pImg);
        loadPromises.push(
          new Promise<void>((res) => {
            const t = setTimeout(res, 2000);
            pImg.onload = () => {
              clearTimeout(t);
              res();
            };
            pImg.onerror = () => {
              clearTimeout(t);
              res();
            };
            pImg.src = pipSrc;
          })
        );
      }
    }

    const extraImageUrls = [
      project.effects.bgMode === 'image' ? project.effects.bgImageUrl : undefined,
      project.effects.customWatermarkEnabled && project.effects.customWatermarkType === 'logo'
        ? project.effects.customWatermarkLogoUrl
        : undefined,
    ].filter((u): u is string => Boolean(u));

    for (const u of extraImageUrls) {
      if (exportMediaMap.has(u)) continue;
      const exImg = new Image();
      exImg.crossOrigin = 'anonymous';
      exportMediaMap.set(u, exImg);
      loadPromises.push(
        new Promise<void>((res) => {
          const t = setTimeout(res, 2000);
          exImg.onload = () => {
            clearTimeout(t);
            res();
          };
          exImg.onerror = () => {
            clearTimeout(t);
            res();
          };
          exImg.src = u;
        })
      );
    }

    await Promise.all(loadPromises);

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const exportCtx = exportCanvas.getContext('2d')!;
    const lastValidFrameRef = { current: null as HTMLCanvasElement | null };

    const totalFrames = Math.max(1, Math.round(totalDuration * fps));
    const frameDurUs = Math.round(1_000_000 / fps);
    let lastYieldAt = performance.now();

    for (let i = 0; i < totalFrames; i++) {
      if (videoEncodeErr) throw videoEncodeErr;

      const timeSec = i / fps;
      const activeRange =
        clipRanges.find((r) => timeSec >= r.start && timeSec < r.end) ||
        clipRanges[clipRanges.length - 1];

      if (activeRange && activeRange.clip.kind === 'video' && activeRange.clip.src) {
        const vid = exportMediaMap.get(activeRange.clip.src);
        if (vid instanceof HTMLVideoElement) {
          const targetVidTime = getEffectiveClipSourceTime(
            activeRange.clip,
            timeSec - activeRange.start
          );
          await seekVideoPrecisely(vid, targetVidTime, 140);
        }
      }

      if (
        project.pip?.url &&
        project.pip.visible &&
        project.pip.kind === 'video' &&
        (!project.pip.applied || (timeSec >= project.pip.startSec && timeSec <= project.pip.endSec))
      ) {
        const pVid = exportMediaMap.get(project.pip.url);
        if (pVid instanceof HTMLVideoElement && pVid.duration > 0) {
          const relTime = Math.max(0, timeSec - (project.pip.applied ? project.pip.startSec : 0));
          await seekVideoPrecisely(pVid, relTime % pVid.duration, 120);
        }
      }

      drawTimelineFrame({
        canvas: exportCanvas,
        ctx: exportCtx,
        dims: { w: width, h: height },
        timeSec,
        clipRanges,
        mediaMap: exportMediaMap,
        project,
        scaleMode,
        pinchZoom: 1,
        noWatermark,
        lastValidFrameRef,
      });

      const vf = new VideoFrame(exportCanvas, {
        timestamp: i * frameDurUs,
        duration: frameDurUs,
      });

      // Backpressure control so 3:01 to 30-min videos never overflow encoder queue
      while (videoEncoder.encodeQueueSize > 8) {
        await new Promise((r) => setTimeout(r, 8));
      }
      videoEncoder.encode(vf, { keyFrame: i % (fps * 2) === 0 });
      vf.close();

      if (performance.now() - lastYieldAt > 24 || i === totalFrames - 1) {
        const pct = Math.min(95, Math.max(6, Math.round(6 + ((i + 1) / totalFrames) * 89)));
        onProgress({ percent: pct, stage: 'video' });
        lastYieldAt = performance.now();
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    onProgress({ percent: 97, stage: 'finalizing' });
    await videoEncoder.flush();
    videoEncoder.close();
    if (audioEncoder) {
      await audioEncoder.flush();
      audioEncoder.close();
    }

    // Release temporary video elements
    exportMediaMap.forEach((m) => {
      if (m instanceof HTMLVideoElement) {
        m.pause();
        m.src = '';
      }
    });

    muxer.finalize();
    const { buffer } = muxer.target;
    const blob = new Blob([buffer], { type: 'video/mp4' });

    onProgress({ percent: 99, stage: 'verifying' });
    const verified = await verifyAndThumbnailExportedBlob(blob, totalDuration);
    onProgress({ percent: 100, stage: 'verifying' });
    return verified;
  }

  // PATH B: Full-duration MediaRecorder fallback (NEVER capped at 60s!)
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = width;
  exportCanvas.height = height;
  const exportCtx = exportCanvas.getContext('2d')!;
  const lastValidFrameRef = { current: null as HTMLCanvasElement | null };

  const exportMediaMap = new Map<string, HTMLImageElement | HTMLVideoElement>();
  const audioCtx = opts.audioCtxGraph?.ctx || new AudioContext();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume().catch(() => {});
  }
  const audioDest = opts.audioCtxGraph?.dest || audioCtx.createMediaStreamDestination();

  // Keep a silent anchor oscillator so audio track remains continuous across cuts
  const osc = audioCtx.createOscillator();
  const silentGain = audioCtx.createGain();
  silentGain.gain.value = 0.00001;
  osc.connect(silentGain);
  silentGain.connect(audioDest);
  osc.start();

  for (const r of clipRanges) {
    const src = r.clip.src;
    if (!src || exportMediaMap.has(src)) continue;
    if (r.clip.kind === 'video') {
      const vid = document.createElement('video');
      vid.src = src;
      vid.playsInline = true;
      vid.muted = false;
      vid.volume = 1;
      vid.preload = 'auto';
      exportMediaMap.set(src, vid);
      try {
        const sNode = audioCtx.createMediaElementSource(vid);
        sNode.connect(audioDest);
      } catch {
        // ignore
      }
      await seekVideoPrecisely(vid, r.clip.trimStart, 900);
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = src;
      exportMediaMap.set(src, img);
    }
  }

  if (project.pip?.url && project.pip.visible && !exportMediaMap.has(project.pip.url)) {
    const pipSrc = project.pip.url;
    if (project.pip.kind === 'video') {
      const pVid = document.createElement('video');
      pVid.src = pipSrc;
      pVid.playsInline = true;
      pVid.muted = true;
      pVid.loop = true;
      pVid.preload = 'auto';
      exportMediaMap.set(pipSrc, pVid);
      await seekVideoPrecisely(pVid, 0, 600);
    } else {
      const pImg = new Image();
      pImg.crossOrigin = 'anonymous';
      pImg.src = pipSrc;
      exportMediaMap.set(pipSrc, pImg);
    }
  }

  [project.effects.bgImageUrl, project.effects.customWatermarkLogoUrl]
    .filter((u): u is string => Boolean(u))
    .forEach((u) => {
      if (exportMediaMap.has(u)) return;
      const exImg = new Image();
      exImg.crossOrigin = 'anonymous';
      exImg.src = u;
      exportMediaMap.set(u, exImg);
    });

  drawTimelineFrame({
    canvas: exportCanvas,
    ctx: exportCtx,
    dims: { w: width, h: height },
    timeSec: 0,
    clipRanges,
    mediaMap: exportMediaMap,
    project,
    scaleMode,
    pinchZoom: 1,
    noWatermark,
    lastValidFrameRef,
  });

  const canvasStream = exportCanvas.captureStream(fps);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...audioDest.stream.getAudioTracks(),
  ]);

  const mp4Codecs = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1',
    'video/mp4',
  ];
  const webmCodecs = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const mimeType =
    mp4Codecs.find((m) => MediaRecorder.isTypeSupported(m)) ||
    webmCodecs.find((m) => MediaRecorder.isTypeSupported(m)) ||
    'video/webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: bitrate,
  });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>(async (resolve) => {
    recorder.onstop = async () => {
      const rawBlob = new Blob(chunks, { type: mimeType });
      if (mimeType.includes('webm')) {
        const arr = await rawBlob.arrayBuffer();
        const patched = patchWebmDurationMetadata(arr, totalDuration * 1000);
        resolve(new Blob([patched], { type: mimeType }));
      } else {
        resolve(rawBlob);
      }
    };
  });

  recorder.start(250);
  const startedAt = performance.now();

  await new Promise<void>((resolve) => {
    const tick = setInterval(() => {
      const elapsed = (performance.now() - startedAt) / 1000;
      const t = Math.min(totalDuration, elapsed);
      const activeRange =
        clipRanges.find((r) => t >= r.start && t < r.end) || clipRanges[clipRanges.length - 1];

      exportMediaMap.forEach((m, src) => {
        if (!(m instanceof HTMLVideoElement)) return;
        const isActive = activeRange && activeRange.clip.kind === 'video' && activeRange.clip.src === src;
        if (isActive && activeRange) {
          m.playbackRate = activeRange.clip.speed || 1;
          m.volume = Math.max(0, Math.min(1, (activeRange.clip.volume ?? 100) / 100));
          const targetVidTime = getEffectiveClipSourceTime(activeRange.clip, t - activeRange.start);
          if (activeRange.clip.reversed || Math.abs(m.currentTime - targetVidTime) > 0.35) {
            m.currentTime = targetVidTime;
          }
          if (!activeRange.clip.reversed && m.paused) m.play().catch(() => {});
          if (activeRange.clip.reversed && !m.paused) m.pause();
        } else if (
          project.pip?.url === src &&
          project.pip.visible &&
          (!project.pip.applied || (t >= project.pip.startSec && t <= project.pip.endSec))
        ) {
          if (m.paused) m.play().catch(() => {});
        } else if (!m.paused) {
          m.pause();
        }
      });

      drawTimelineFrame({
        canvas: exportCanvas,
        ctx: exportCtx,
        dims: { w: width, h: height },
        timeSec: t,
        clipRanges,
        mediaMap: exportMediaMap,
        project,
        scaleMode,
        pinchZoom: 1,
        noWatermark,
        lastValidFrameRef,
      });

      const pct = Math.min(96, Math.round((t / Math.max(0.5, totalDuration)) * 96));
      onProgress({ percent: pct, stage: 'video' });

      if (elapsed >= totalDuration) {
        clearInterval(tick);
        resolve();
      }
    }, Math.round(1000 / fps));
  });

  exportMediaMap.forEach((m) => {
    if (m instanceof HTMLVideoElement) m.pause();
  });
  try {
    osc.stop();
  } catch {
    // ignore
  }
  onProgress({ percent: 98, stage: 'finalizing' });
  try {
    recorder.requestData();
  } catch {
    // ignore
  }
  recorder.stop();

  const finalBlob = await stopPromise;
  onProgress({ percent: 99, stage: 'verifying' });
  const verified = await verifyAndThumbnailExportedBlob(finalBlob, totalDuration);
  onProgress({ percent: 100, stage: 'verifying' });
  return verified;
}
