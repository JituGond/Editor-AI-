import { TimelineClip, TrimFilterPreset, VideoEffects } from '../types/editor';

function scaleFilterToken(token: string, scale01: number): string {
  const m = token.match(/^([a-z-]+)\((-?\d*\.?\d+)(deg|px|%)?\)$/i);
  if (!m) return token;
  const fn = m[1].toLowerCase();
  const val = parseFloat(m[2]);
  const unit = m[3] || '';
  if (!Number.isFinite(val)) return token;
  // Identity is 1 for brightness/contrast/saturate/opacity, 0 for sepia/grayscale/hue-rotate/blur/invert
  const identity =
    fn === 'brightness' || fn === 'contrast' || fn === 'saturate' || fn === 'opacity' ? 1 : 0;
  const scaled = identity + (val - identity) * scale01;
  return `${fn}(${scaled.toFixed(2)}${unit})`;
}

export function scaleCssFilterString(css: string, intensity0to100: number): string {
  if (!css || css === 'none') return '';
  const scale01 = Math.max(0, Math.min(1, intensity0to100 / 100));
  if (scale01 <= 0.01) return '';
  return css
    .trim()
    .split(/\s+/)
    .map((tok) => scaleFilterToken(tok, scale01))
    .join(' ');
}

export function buildCanvasFilterString(
  effects: VideoEffects,
  options?: { includeCustomEffect?: boolean; clip?: TimelineClip | null }
): string {
  const filters: string[] = [];
  const includeCustomEffect = options?.includeCustomEffect ?? true;
  const clip = options?.clip;

  if (effects.ultraHd4K) {
    const boost = 1 + (effects.ultraHdLevel / 100) * 0.22;
    filters.push(`contrast(${boost.toFixed(2)}) saturate(1.12)`);
  }

  if (effects.retouchEnabled) {
    const bright = 1 + (effects.retouchGlow / 100) * 0.14;
    filters.push(`brightness(${bright.toFixed(2)}) saturate(1.06)`);
  }

  if (effects.aiRetouchEnabled) {
    const strength = (effects.aiRetouchStrength ?? 55) / 100;
    const bright = 1 + strength * 0.12;
    const sat = 1 + strength * 0.08;
    filters.push(`brightness(${bright.toFixed(2)}) saturate(${sat.toFixed(2)})`);
  }

  // Dedicated Filters Page (Global if Apply To All is true, otherwise clip-level fallback)
  const applyAll = effects.proFilterApplyAll !== false;
  const activeProCss = applyAll
    ? effects.proFilterCss
    : clip?.clipFilterCss ?? effects.proFilterCss;
  const activeProIntensity = applyAll
    ? (effects.proFilterIntensity ?? 85)
    : (clip?.clipFilterIntensity ?? effects.proFilterIntensity ?? 85);

  if (activeProCss && activeProCss !== 'none') {
    const scaled = scaleCssFilterString(activeProCss, activeProIntensity);
    if (scaled) filters.push(scaled);
  }

  // Trim Preset Filters (Feature #17)
  const preset: TrimFilterPreset = effects.filterPreset || 'none';
  const fScale = Math.max(0, Math.min(1, (effects.filterIntensity ?? 85) / 100));
  if (preset !== 'none' && fScale > 0) {
    if (preset === 'cinematic') {
      filters.push(
        `contrast(${(1 + 0.22 * fScale).toFixed(2)}) saturate(${(1 - 0.12 * fScale).toFixed(2)}) brightness(${(1 - 0.04 * fScale).toFixed(2)}) sepia(${(0.14 * fScale).toFixed(2)})`
      );
    } else if (preset === 'vivid') {
      filters.push(
        `saturate(${(1 + 0.55 * fScale).toFixed(2)}) contrast(${(1 + 0.14 * fScale).toFixed(2)})`
      );
    } else if (preset === 'bw') {
      filters.push(`grayscale(${fScale.toFixed(2)}) contrast(${(1 + 0.18 * fScale).toFixed(2)})`);
    } else if (preset === 'vintage') {
      filters.push(
        `sepia(${(0.68 * fScale).toFixed(2)}) contrast(${(1 + 0.1 * fScale).toFixed(2)}) brightness(${(1 - 0.05 * fScale).toFixed(2)})`
      );
    } else if (preset === 'warm-gold') {
      filters.push(
        `sepia(${(0.32 * fScale).toFixed(2)}) saturate(${(1 + 0.25 * fScale).toFixed(2)}) brightness(${(1 + 0.06 * fScale).toFixed(2)})`
      );
    } else if (preset === 'cool-teal') {
      filters.push(
        `hue-rotate(${(-14 * fScale).toFixed(1)}deg) contrast(${(1 + 0.14 * fScale).toFixed(2)}) saturate(${(1 + 0.18 * fScale).toFixed(2)})`
      );
    } else if (preset === 'drama') {
      filters.push(
        `contrast(${(1 + 0.42 * fScale).toFixed(2)}) saturate(${(1 - 0.22 * fScale).toFixed(2)}) brightness(${(1 - 0.08 * fScale).toFixed(2)})`
      );
    }
  }

  // All 13 Adjust Controls (Exposure, Contrast, Brightness, Saturation, Sharpness, Highlight, Shadow, Temperature, Tone, Vignette, HSL, Color Palette, Color Correction)
  const cc = (effects.adjustColorCorrection ?? 0) / 100;
  const b =
    (effects.adjustBrightness ?? 0) +
    (effects.adjustExposure ?? 0) * 0.85 +
    (effects.adjustHighlight ?? 0) * 0.25 +
    (effects.adjustShadow ?? 0) * 0.2 +
    cc * 6;
  const c =
    (effects.adjustContrast ?? 0) +
    (effects.adjustSharpness ?? 0) * 0.22 +
    (effects.adjustHighlight ?? 0) * 0.15 -
    (effects.adjustShadow ?? 0) * 0.12 +
    cc * 14;
  const s = (effects.adjustSaturation ?? 0) + cc * 18;
  const temp = effects.adjustTemp ?? 0;
  const tone = effects.adjustTone ?? 0;
  const hslHue = effects.adjustHslHue ?? 0;

  if (Math.abs(b) > 0.5) {
    filters.push(`brightness(${Math.max(0.25, 1 + b / 100).toFixed(2)})`);
  }
  if (Math.abs(c) > 0.5) {
    filters.push(`contrast(${Math.max(0.25, 1 + c / 100).toFixed(2)})`);
  }
  if (Math.abs(s) > 0.5) {
    filters.push(`saturate(${Math.max(0, 1 + s / 100).toFixed(2)})`);
  }
  if (temp > 1) {
    filters.push(`sepia(${(temp / 135).toFixed(2)})`);
  } else if (temp < -1) {
    filters.push(`hue-rotate(${(temp * 0.45).toFixed(1)}deg)`);
  }
  if (Math.abs(tone) > 1) {
    filters.push(`hue-rotate(${(tone * 0.35).toFixed(1)}deg)`);
  }
  if (Math.abs(hslHue) > 0.5) {
    filters.push(`hue-rotate(${hslHue.toFixed(0)}deg)`);
  }

  if (
    includeCustomEffect &&
    effects.customEffectFilter &&
    effects.customEffectFilter !== 'none'
  ) {
    filters.push(effects.customEffectFilter);
  }

  return filters.length ? filters.join(' ') : 'none';
}

export function computeClipAnimationTransform(
  clip: TimelineClip,
  localTime: number,
  dims: { w: number; h: number }
): { scale: number; tx: number; ty: number; alpha: number } {
  const anim = clip.animation || 'none';
  const animDur = Math.max(0.2, clip.animationDuration ?? 1.0);
  const p = Math.min(1, Math.max(0, localTime / animDur));
  // Smooth ease-out cubic
  const ease = 1 - Math.pow(1 - p, 3);

  let scale = 1;
  let tx = 0;
  let ty = 0;
  let alpha = 1;

  if (anim === 'fade-in') {
    alpha = ease;
  } else if (anim === 'zoom-in') {
    scale = 0.86 + 0.14 * ease;
    alpha = Math.min(1, 0.25 + 0.75 * ease);
  } else if (anim === 'zoom-out') {
    scale = 1.18 - 0.18 * ease;
    alpha = Math.min(1, 0.25 + 0.75 * ease);
  } else if (anim === 'slide-left') {
    tx = (1 - ease) * dims.w * 0.22;
    alpha = Math.min(1, 0.3 + 0.7 * ease);
  } else if (anim === 'slide-right') {
    tx = -(1 - ease) * dims.w * 0.22;
    alpha = Math.min(1, 0.3 + 0.7 * ease);
  } else if (anim === 'bounce') {
    const bounceOffset = Math.abs(Math.sin(p * Math.PI * 2.5)) * (1 - p) * dims.h * 0.08;
    ty = -bounceOffset;
  } else if (anim === 'pulse') {
    scale = 1 + Math.sin(localTime * Math.PI * 2) * 0.04;
  }

  return { scale, tx, ty, alpha };
}

export function renderClipBackdrop(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  effects: VideoEffects,
  source?: CanvasImageSource,
  bgImage?: HTMLImageElement | null
): void {
  // Explicit Canvas Background (Color / Blur / Image) takes priority
  if (effects.bgMode && effects.bgMode !== 'none') {
    if (effects.bgMode === 'color') {
      ctx.fillStyle = effects.bgColor || '#111827';
      ctx.fillRect(0, 0, dims.w, dims.h);
      return;
    }
    if (effects.bgMode === 'blur' && source) {
      ctx.save();
      const blurPx = Math.max(4, effects.bgBlur ?? 18);
      ctx.filter = `blur(${blurPx}px) brightness(0.75)`;
      ctx.drawImage(source, -24, -24, dims.w + 48, dims.h + 48);
      ctx.filter = 'none';
      ctx.restore();
      return;
    }
    if (effects.bgMode === 'image' && bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
      const iw = bgImage.naturalWidth;
      const ih = bgImage.naturalHeight;
      const sc = Math.max(dims.w / iw, dims.h / ih);
      const dw = iw * sc;
      const dh = ih * sc;
      ctx.save();
      ctx.drawImage(bgImage, (dims.w - dw) / 2, (dims.h - dh) / 2, dw, dh);
      ctx.restore();
      return;
    }
  }

  const bg = effects.aiBackgroundMode || 'original';
  if (bg === 'original' && (!effects.cutoutMode || effects.cutoutMode === 'none')) {
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, dims.w, dims.h);
    return;
  }

  if (bg === 'blur' && source) {
    ctx.save();
    const blurPx = Math.max(6, effects.aiBackgroundBlur ?? 18);
    ctx.filter = `blur(${blurPx}px) brightness(0.72)`;
    ctx.drawImage(source, -20, -20, dims.w + 40, dims.h + 40);
    ctx.filter = 'none';
    ctx.restore();
    return;
  }

  if (bg === 'neon-gradient') {
    const g = ctx.createLinearGradient(0, 0, dims.w, dims.h);
    g.addColorStop(0, '#003344');
    g.addColorStop(0.5, '#190a36');
    g.addColorStop(1, '#004433');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, dims.w, dims.h);
    return;
  }

  if (bg === 'sunset') {
    const g = ctx.createLinearGradient(0, 0, 0, dims.h);
    g.addColorStop(0, '#4a122e');
    g.addColorStop(0.55, '#7c2d12');
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, dims.w, dims.h);
    return;
  }

  if (bg === 'studio-dark') {
    const g = ctx.createRadialGradient(
      dims.w * 0.5,
      dims.h * 0.42,
      dims.w * 0.08,
      dims.w * 0.5,
      dims.h * 0.5,
      dims.w * 0.72
    );
    g.addColorStop(0, '#272c38');
    g.addColorStop(1, '#060709');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, dims.w, dims.h);
    return;
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, dims.w, dims.h);
}

export function applyCanvasMaskClip(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  effects: VideoEffects
): boolean {
  const shape = effects.maskShape || 'none';
  const cutout = effects.cutoutMode || 'none';
  const smart = effects.smartMaskTarget || 'none';

  // Priority: Explicit Mask -> Cutout Oval -> Smart Mask Spotlight
  if (shape !== 'none') {
    const pct = Math.max(0.2, Math.min(1, (effects.maskSize ?? 85) / 100));
    const cx = dims.w / 2;
    const cy = dims.h / 2;
    ctx.beginPath();
    if (shape === 'circle') {
      const r = (Math.min(dims.w, dims.h) / 2) * pct;
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    } else if (shape === 'rectangle') {
      const rw = dims.w * pct;
      const rh = dims.h * pct;
      ctx.roundRect(cx - rw / 2, cy - rh / 2, rw, rh, 18);
    } else if (shape === 'split') {
      ctx.rect(0, 0, dims.w * pct, dims.h);
    } else if (shape === 'vignette') {
      ctx.ellipse(cx, cy, (dims.w / 2) * pct, (dims.h / 2) * pct, 0, 0, Math.PI * 2);
    }
    ctx.clip();
    return true;
  }

  if (cutout !== 'none') {
    const cx = dims.w / 2;
    const cy = dims.h * 0.52;
    ctx.beginPath();
    ctx.ellipse(cx, cy, dims.w * 0.34, dims.h * 0.44, 0, 0, Math.PI * 2);
    ctx.clip();
    return true;
  }

  if (smart === 'subject' || smart === 'center-object') {
    const pct = 0.65 + (1 - (effects.smartMaskStrength ?? 75) / 100) * 0.3;
    ctx.beginPath();
    ctx.ellipse(dims.w / 2, dims.h * 0.5, (dims.w * pct) / 2, (dims.h * pct) / 2, 0, 0, Math.PI * 2);
    ctx.clip();
    return true;
  }

  return false;
}

export function renderPostMaskOverlays(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  effects: VideoEffects
): void {
  // Adjust Color Palette tint wash
  const palette = effects.adjustPaletteTint;
  if (palette && palette !== 'none') {
    const paletteMap: Record<string, string> = {
      warm: 'rgba(255, 168, 76, 0.11)',
      cool: 'rgba(56, 189, 248, 0.11)',
      rose: 'rgba(244, 114, 182, 0.12)',
      emerald: 'rgba(16, 185, 129, 0.11)',
      amber: 'rgba(245, 158, 11, 0.13)',
      violet: 'rgba(139, 92, 246, 0.13)',
    };
    if (paletteMap[palette]) {
      ctx.save();
      ctx.fillStyle = paletteMap[palette];
      ctx.fillRect(0, 0, dims.w, dims.h);
      ctx.restore();
    }
  }

  // Adjust Highlight / Shadow / Tone micro-overlays
  if (effects.adjustShadow && effects.adjustShadow < -2) {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.32, Math.abs(effects.adjustShadow) / 160).toFixed(2)})`;
    ctx.fillRect(0, 0, dims.w, dims.h);
    ctx.restore();
  } else if (effects.adjustShadow && effects.adjustShadow > 2) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.16, effects.adjustShadow / 260).toFixed(2)})`;
    ctx.fillRect(0, 0, dims.w, dims.h);
    ctx.restore();
  }

  // Dedicated Adjust Vignette (0-100)
  const adjustVig = effects.adjustVignette ?? 0;
  if (adjustVig > 1) {
    const strength = Math.max(0.05, Math.min(0.88, (adjustVig / 100) * 0.85));
    const g = ctx.createRadialGradient(
      dims.w / 2,
      dims.h / 2,
      Math.min(dims.w, dims.h) * 0.28,
      dims.w / 2,
      dims.h / 2,
      Math.max(dims.w, dims.h) * 0.74
    );
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${strength.toFixed(2)})`);
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, dims.w, dims.h);
    ctx.restore();
  }

  // Vignette / Smart Mask edge darkening
  if (effects.smartMaskTarget && effects.smartMaskTarget !== 'none') {
    const strength = Math.max(0.15, Math.min(0.85, (effects.smartMaskStrength ?? 70) / 100));
    const g = ctx.createRadialGradient(
      dims.w / 2,
      dims.h / 2,
      Math.min(dims.w, dims.h) * 0.25,
      dims.w / 2,
      dims.h / 2,
      Math.max(dims.w, dims.h) * 0.72
    );
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${strength.toFixed(2)})`);
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, dims.w, dims.h);
    ctx.restore();
  }

  const fxOverlay = effects.customEffectOverlay;
  if (fxOverlay && fxOverlay !== 'none') {
    const hex = effects.customEffectAccent || '#ffffff';
    const cleanHex = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#ffffff';
    const toRgba = (alpha: number) => {
      const r = parseInt(cleanHex.slice(1, 3), 16);
      const g = parseInt(cleanHex.slice(3, 5), 16);
      const b = parseInt(cleanHex.slice(5, 7), 16);
      return `rgba(${r},${g},${b},${alpha})`;
    };

    ctx.save();
    if (fxOverlay === 'vignette') {
      const vg = ctx.createRadialGradient(
        dims.w / 2,
        dims.h / 2,
        Math.min(dims.w, dims.h) * 0.34,
        dims.w / 2,
        dims.h / 2,
        Math.max(dims.w, dims.h) * 0.74
      );
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, dims.w, dims.h);
    } else if (fxOverlay === 'letterbox') {
      const barH = Math.round(dims.h * 0.085);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, dims.w, barH);
      ctx.fillRect(0, dims.h - barH, dims.w, barH);
    } else if (fxOverlay === 'scanlines') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      const step = Math.max(3, Math.round(dims.h / 100));
      for (let y = 0; y < dims.h; y += step * 2) {
        ctx.fillRect(0, y, dims.w, step);
      }
    } else if (fxOverlay === 'glow') {
      const gg = ctx.createRadialGradient(
        dims.w * 0.5,
        dims.h * 0.45,
        0,
        dims.w * 0.5,
        dims.h * 0.45,
        Math.max(dims.w, dims.h) * 0.65
      );
      gg.addColorStop(0, toRgba(0.18));
      gg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gg;
      ctx.fillRect(0, 0, dims.w, dims.h);
    } else if (fxOverlay === 'leak') {
      const lg = ctx.createLinearGradient(0, 0, dims.w * 0.65, dims.h * 0.65);
      lg.addColorStop(0, toRgba(0.24));
      lg.addColorStop(0.45, 'rgba(255,140,60,0.1)');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, dims.w, dims.h);
    } else if (fxOverlay === 'neon') {
      ctx.strokeStyle = toRgba(0.75);
      ctx.lineWidth = Math.max(4, Math.round(dims.w * 0.01));
      ctx.strokeRect(
        ctx.lineWidth,
        ctx.lineWidth,
        dims.w - ctx.lineWidth * 2,
        dims.h - ctx.lineWidth * 2
      );
    } else if (fxOverlay === 'prism') {
      const pg = ctx.createLinearGradient(0, 0, dims.w, dims.h);
      pg.addColorStop(0, 'rgba(255,0,128,0.14)');
      pg.addColorStop(0.5, 'rgba(0,229,255,0.10)');
      pg.addColorStop(1, toRgba(0.16));
      ctx.fillStyle = pg;
      ctx.fillRect(0, 0, dims.w, dims.h);
    } else if (fxOverlay === 'grain') {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      const step = Math.max(6, Math.round(dims.w / 70));
      for (let x = 0; x < dims.w; x += step * 2) {
        for (let y = (x % 4) * 2; y < dims.h; y += step * 2) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    ctx.restore();
  }
}

export function renderCustomWatermark(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  effects: VideoEffects,
  logoImg?: HTMLImageElement | null
): void {
  if (!effects.customWatermarkEnabled) return;
  const pos = effects.customWatermarkPosition || 'br';
  const alpha = Math.max(0.1, Math.min(1, (effects.customWatermarkOpacity ?? 80) / 100));
  const scaleUnit = Math.max(12, dims.w / 360);
  const pad = Math.round(14 * scaleUnit);

  ctx.save();
  ctx.globalAlpha = alpha;

  if (
    effects.customWatermarkType === 'logo' &&
    logoImg &&
    logoImg.complete &&
    logoImg.naturalWidth > 0
  ) {
    const targetW = Math.round((effects.customWatermarkSize ?? 28) * 2.2 * scaleUnit);
    const ratio = logoImg.naturalHeight / logoImg.naturalWidth;
    const targetH = Math.round(targetW * ratio);
    let x = dims.w - targetW - pad;
    let y = dims.h - targetH - pad;
    if (pos === 'tl') {
      x = pad;
      y = pad;
    } else if (pos === 'tr') {
      x = dims.w - targetW - pad;
      y = pad;
    } else if (pos === 'bl') {
      x = pad;
      y = dims.h - targetH - pad;
    } else if (pos === 'center') {
      x = (dims.w - targetW) / 2;
      y = (dims.h - targetH) / 2;
    }
    ctx.drawImage(logoImg, x, y, targetW, targetH);
    ctx.restore();
    return;
  }

  const label = (effects.customWatermarkText || '').trim();
  if (!label) {
    ctx.restore();
    return;
  }

  const fontSize = Math.round((effects.customWatermarkSize ?? 20) * scaleUnit);
  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.textBaseline = 'middle';

  let tx = dims.w - pad;
  let ty = dims.h - pad - fontSize * 0.5;
  if (pos === 'tl') {
    ctx.textAlign = 'left';
    tx = pad;
    ty = pad + fontSize * 0.5;
  } else if (pos === 'tr') {
    ctx.textAlign = 'right';
    tx = dims.w - pad;
    ty = pad + fontSize * 0.5;
  } else if (pos === 'bl') {
    ctx.textAlign = 'left';
    tx = pad;
    ty = dims.h - pad - fontSize * 0.5;
  } else if (pos === 'br') {
    ctx.textAlign = 'right';
    tx = dims.w - pad;
    ty = dims.h - pad - fontSize * 0.5;
  } else {
    ctx.textAlign = 'center';
    tx = dims.w / 2;
    ty = dims.h / 2;
  }

  ctx.lineWidth = Math.max(2, fontSize * 0.14);
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(label, tx, ty);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, tx, ty);
  ctx.restore();
}

export function getEffectiveClipSourceTime(
  clip: TimelineClip,
  elapsedInClip: number
): number {
  const speed = clip.speed || 1;
  if (clip.reversed) {
    const raw = clip.trimEnd - elapsedInClip * speed;
    return Math.max(clip.trimStart, Math.min(clip.trimEnd, raw));
  }
  const raw = clip.trimStart + elapsedInClip * speed;
  return Math.max(clip.trimStart, Math.min(clip.trimEnd, raw));
}
