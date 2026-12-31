import React, { useEffect, useRef, useState } from 'react';

interface PhotoSettings {
  customDataUrl: string | null;
  originalDataUrl: string | null;
  bgRemoved: boolean;
  tolerance: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
  styleMode: 'cutout' | 'framed';
}

const STORAGE_KEY = 'ahad_hero_photo_v1';

const DEFAULT_SETTINGS: PhotoSettings = {
  customDataUrl: null,
  originalDataUrl: null,
  bgRemoved: false,
  tolerance: 38,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  styleMode: 'cutout',
};

function loadSavedSettings(): PhotoSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PhotoSettings>;
    return {
      customDataUrl: typeof parsed.customDataUrl === 'string' ? parsed.customDataUrl : null,
      originalDataUrl: typeof parsed.originalDataUrl === 'string' ? parsed.originalDataUrl : null,
      bgRemoved: Boolean(parsed.bgRemoved),
      tolerance: typeof parsed.tolerance === 'number' ? parsed.tolerance : 38,
      zoom: typeof parsed.zoom === 'number' ? parsed.zoom : 1,
      offsetX: typeof parsed.offsetX === 'number' ? parsed.offsetX : 0,
      offsetY: typeof parsed.offsetY === 'number' ? parsed.offsetY : 0,
      styleMode: parsed.styleMode === 'framed' ? 'framed' : 'cutout',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function readAndResizeImage(file: File, maxDim = 900): Promise<{ dataUrl: string; hasAlpha: boolean }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas is unavailable in this browser.'));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Check if image already has transparent pixels (e.g. pre-removed PNG)
        const pixels = ctx.getImageData(0, 0, width, height).data;
        let transparentCount = 0;
        const sampleStep = Math.max(4, Math.floor(pixels.length / (4 * 2000)) * 4);
        for (let i = 3; i < pixels.length; i += sampleStep) {
          if (pixels[i] < 200) transparentCount++;
        }
        const hasAlpha = transparentCount > 15;

        const dataUrl = hasAlpha
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/webp', 0.92);
        resolve({ dataUrl, hasAlpha });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function colorDistanceSq(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return dr * dr + dg * dg + db * db;
}

/**
 * Edge-connected flood-fill background removal tailored for passport photos
 * with uniform white, light gray, or blue studio backgrounds.
 * Preserves interior highlights (like white shirts/eyes) that are enclosed by the portrait.
 */
function removeSolidBackground(sourceDataUrl: string, tolerance: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Could not process image.'));
    img.onload = () => {
      const width = img.width;
      const height = img.height;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas is unavailable.'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;

      // Sample background palette along top edge, upper-left, and upper-right edges
      const samplePoints: Array<[number, number]> = [];
      const steps = 12;
      for (let i = 0; i <= steps; i++) {
        samplePoints.push([Math.min(width - 1, Math.round((i / steps) * (width - 1))), 1]);
      }
      for (let i = 0; i <= 6; i++) {
        const y = Math.min(height - 1, Math.round((i / 10) * (height - 1)));
        samplePoints.push([1, y]);
        samplePoints.push([Math.max(0, width - 2), y]);
      }

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;
      for (const [sx, sy] of samplePoints) {
        const idx = (sy * width + sx) * 4;
        if (data[idx + 3] > 200) {
          rSum += data[idx];
          gSum += data[idx + 1];
          bSum += data[idx + 2];
          count++;
        }
      }

      if (count === 0) {
        resolve(sourceDataUrl);
        return;
      }

      const bgR = rSum / count;
      const bgG = gSum / count;
      const bgB = bSum / count;

      const maxDist = (tolerance / 100) * 210;
      const hardDistSq = maxDist * maxDist;
      const softDistSq = (maxDist * 1.38) * (maxDist * 1.38);

      const visited = new Uint8Array(width * height);
      const removed = new Uint8Array(width * height);
      const queue = new Int32Array(width * height);
      let head = 0;
      let tail = 0;

      const enqueue = (x: number, y: number) => {
        if (x < 0 || x >= width || y < 0 || y >= height) return;
        const pos = y * width + x;
        if (visited[pos]) return;
        visited[pos] = 1;
        const idx = pos * 4;
        const a = data[idx + 3];
        if (a < 20) {
          removed[pos] = 1;
          queue[tail++] = pos;
          return;
        }
        const dSq = colorDistanceSq(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB);
        if (dSq <= hardDistSq) {
          removed[pos] = 1;
          queue[tail++] = pos;
        }
      };

      // Seed flood fill from top, left, and right borders
      for (let x = 0; x < width; x++) {
        enqueue(x, 0);
      }
      for (let y = 0; y < height; y++) {
        enqueue(0, y);
        enqueue(width - 1, y);
      }

      while (head < tail) {
        const pos = queue[head++];
        const x = pos % width;
        const y = (pos - x) / width;

        // Neighbor check with slightly tighter step color similarity prevents leaking into skin/clothes
        const baseIdx = pos * 4;
        const pR = data[baseIdx];
        const pG = data[baseIdx + 1];
        const pB = data[baseIdx + 2];

        const neighbors: Array<[number, number]> = [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ];
        for (const [nx, ny] of neighbors) {
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const nPos = ny * width + nx;
          if (visited[nPos]) continue;
          const nIdx = nPos * 4;
          const dBg = colorDistanceSq(data[nIdx], data[nIdx + 1], data[nIdx + 2], bgR, bgG, bgB);
          const dStep = colorDistanceSq(data[nIdx], data[nIdx + 1], data[nIdx + 2], pR, pG, pB);
          if (data[nIdx + 3] < 20 || dBg <= hardDistSq || (dBg <= softDistSq && dStep <= 600)) {
            visited[nPos] = 1;
            removed[nPos] = 1;
            queue[tail++] = nPos;
          }
        }
      }

      // Apply alpha removal + gentle 1px edge feathering to remove harsh halo
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const pos = y * width + x;
          const idx = pos * 4;
          if (removed[pos]) {
            data[idx + 3] = 0;
          } else {
            // Check if adjacent to removed background
            let adjRemoved = 0;
            if (x > 0 && removed[pos - 1]) adjRemoved++;
            if (x < width - 1 && removed[pos + 1]) adjRemoved++;
            if (y > 0 && removed[pos - width]) adjRemoved++;
            if (y < height - 1 && removed[pos + width]) adjRemoved++;

            if (adjRemoved > 0) {
              const dBg = Math.sqrt(
                colorDistanceSq(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB)
              );
              const featherFactor = Math.max(0.18, Math.min(1, dBg / Math.max(1, maxDist * 1.35)));
              data[idx + 3] = Math.round(data[idx + 3] * featherFactor);
              // Subtle color decontamination on fringe pixels to eliminate white/blue outline
              if (dBg < maxDist * 1.25) {
                data[idx] = Math.round(data[idx] * 0.92);
                data[idx + 1] = Math.round(data[idx + 1] * 0.92);
                data[idx + 2] = Math.round(data[idx + 2] * 0.92);
              }
            }
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.src = sourceDataUrl;
  });
}

interface HeroPhotoCardProps {
  onNotify: (message: string, isError?: boolean) => void;
}

export default function HeroPhotoCard({ onNotify }: HeroPhotoCardProps) {
  const [settings, setSettings] = useState<PhotoSettings>(() => loadSavedSettings());
  const [defaultPhotoFailed, setDefaultPhotoFailed] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<PhotoSettings>(settings);
  const [processing, setProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const tiltRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeSrc = settings.customDataUrl || (!defaultPhotoFailed ? 'profile.png' : null);
  const draftSrc = draft.customDataUrl || (!defaultPhotoFailed ? 'profile.png' : null);

  // Persist settings cleanly to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      onNotify('Image is too large for browser storage. Try a smaller photo.', true);
    }
  }, [settings, onNotify]);

  // Close modal on Escape
  useEffect(() => {
    if (!editorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditorOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorOpen]);

  const handleTiltMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.innerWidth < 1024 || !tiltRef.current) return;
    const r = tiltRef.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    tiltRef.current.style.transform = `perspective(1000px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`;
  };

  const handleTiltLeave = () => {
    if (!tiltRef.current) return;
    tiltRef.current.style.transform = 'perspective(1000px) rotateY(0deg) rotateX(0deg)';
  };

  const openEditor = () => {
    setDraft(settings);
    setEditorOpen(true);
  };

  const handleFileSelect = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select a PNG, JPG, or WebP image file.', true);
      return;
    }
    setProcessing(true);
    try {
      const { dataUrl, hasAlpha } = await readAndResizeImage(file, 900);
      setDefaultPhotoFailed(false);
      setDraft({
        ...DEFAULT_SETTINGS,
        customDataUrl: dataUrl,
        originalDataUrl: dataUrl,
        bgRemoved: hasAlpha,
        tolerance: 38,
        zoom: 1.0,
        offsetX: 0,
        offsetY: hasAlpha ? 2 : 0,
        styleMode: hasAlpha ? 'cutout' : 'framed',
      });
      if (!editorOpen) setEditorOpen(true);
      onNotify(
        hasAlpha
          ? 'Transparent cutout photo loaded!'
          : 'Passport photo loaded! Try Auto Remove BG if needed.'
      );
    } catch {
      onNotify('Failed to load image. Please try another file.', true);
    } finally {
      setProcessing(false);
    }
  };

  const handleAutoRemoveBg = async (targetTolerance = draft.tolerance) => {
    const source = draft.originalDataUrl || draft.customDataUrl;
    if (!source) {
      onNotify('Please upload a passport photo first.', true);
      return;
    }
    setProcessing(true);
    try {
      const resultUrl = await removeSolidBackground(source, targetTolerance);
      setDraft((prev) => ({
        ...prev,
        customDataUrl: resultUrl,
        bgRemoved: true,
        tolerance: targetTolerance,
        styleMode: 'cutout',
      }));
    } catch {
      onNotify('Could not remove background automatically.', true);
    } finally {
      setProcessing(false);
    }
  };

  const handleRestoreOriginal = () => {
    if (!draft.originalDataUrl) return;
    setDraft((prev) => ({
      ...prev,
      customDataUrl: prev.originalDataUrl,
      bgRemoved: false,
      styleMode: 'framed',
    }));
  };

  const handleSave = () => {
    setSettings(draft);
    setEditorOpen(false);
    onNotify('Profile photo updated!');
  };

  const handleDownloadPng = () => {
    const src = draft.customDataUrl;
    if (!src) return;
    const link = document.createElement('a');
    link.href = src;
    link.download = 'profile.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('Saved as profile.png! Place it in public/ for permanent hosting.');
  };

  const handleResetAll = () => {
    setDraft(DEFAULT_SETTINGS);
    setSettings(DEFAULT_SETTINGS);
    setDefaultPhotoFailed(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
    setEditorOpen(false);
    onNotify('Reset to default profile.png slot.');
  };

  const renderPortraitImage = (src: string, cfg: PhotoSettings, isPreview = false) => {
    const isCutout = cfg.styleMode === 'cutout';
    const imgStyle: React.CSSProperties = {
      transform: `translate(${cfg.offsetX}%, ${cfg.offsetY}%) scale(${cfg.zoom})`,
      transformOrigin: '50% 85%',
      ...(isCutout
        ? {
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 82%, rgba(0,0,0,0.45) 95%, rgba(0,0,0,0) 100%)',
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 82%, rgba(0,0,0,0.45) 95%, rgba(0,0,0,0) 100%)',
          }
        : {}),
    };

    return (
      <img
        src={src}
        alt="Md. Ahad Hossen"
        draggable={false}
        style={imgStyle}
        onError={() => {
          if (!cfg.customDataUrl && !isPreview) {
            setDefaultPhotoFailed(true);
          }
        }}
        className={`relative z-10 select-none transition-transform duration-150 ${
          isCutout
            ? 'w-[96%] h-[92%] object-contain object-bottom mb-4 drop-shadow-[0_14px_26px_rgba(14,165,233,0.38)] dark:drop-shadow-[0_18px_32px_rgba(56,189,248,0.32)]'
            : 'w-full h-full object-cover object-[50%_18%]'
        }`}
      />
    );
  };

  return (
    <>
      <div className="w-full lg:w-[44%] flex justify-center hero-anim-photo">
        <div
          id="hero-tilt"
          ref={tiltRef}
          onMouseMove={handleTiltMove}
          onMouseLeave={handleTiltLeave}
          className="tilt-card group relative w-72 h-[22.5rem] sm:w-84 sm:h-[26rem] lg:w-[23rem] lg:h-[28.5rem] flex items-end justify-center"
        >
          {/* Ambient studio glow behind the arch */}
          <div className="absolute top-6 w-64 h-64 sm:w-72 sm:h-72 rounded-full bg-gradient-to-tr from-skybrand-500/35 via-skybrand-300/20 to-navy-700/30 blur-2xl animate-pulse-ring pointer-events-none" />
          <div className="absolute top-4 w-64 h-64 sm:w-76 sm:h-76 rounded-full border border-dashed border-skybrand-400/35 animate-spin-slow pointer-events-none" />

          {/* Studio Arch Pedestal Card — balanced 4:5 passport portrait ratio */}
          <div className="relative w-full h-[94%] rounded-t-[11.5rem] rounded-b-[2.2rem] bg-gradient-to-b from-sky-100 via-sky-200/70 to-navy-900/90 dark:from-skybrand-400/18 dark:via-navy-800/75 dark:to-navy-950 border-2 border-white/80 dark:border-skybrand-400/40 shadow-2xl overflow-hidden flex items-end justify-center">
            {/* Soft inner studio spotlight behind head & shoulders (makes cutouts pop) */}
            <div
              className="absolute inset-0 pointer-events-none z-0"
              style={{
                background:
                  'radial-gradient(ellipse 72% 58% at 50% 42%, rgba(56, 189, 248, 0.30) 0%, rgba(14, 165, 233, 0.10) 45%, transparent 72%)',
              }}
            />

            {/* Subtle studio arch rim border */}
            <div className="absolute inset-2.5 rounded-t-[11rem] rounded-b-[1.8rem] border border-white/40 dark:border-skybrand-300/20 pointer-events-none z-10" />

            {/* Subtle edit button (discreet for visitors, effortless for owner) */}
            <button
              type="button"
              onClick={openEditor}
              title="Upload or adjust portrait photo"
              aria-label="Upload or adjust portrait photo"
              className="absolute top-4 right-4 z-30 w-9 h-9 rounded-full bg-navy-950/65 hover:bg-skybrand-500 text-white border border-white/25 backdrop-blur-md flex items-center justify-center shadow-lg transition-all opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
            >
              <i className="fa-solid fa-camera text-xs" />
            </button>

            {activeSrc ? (
              renderPortraitImage(activeSrc, settings)
            ) : (
              <button
                type="button"
                id="photo-fallback"
                onClick={openEditor}
                className="flex flex-col items-center justify-center w-full h-full text-center px-7 pb-20 pt-10 text-navy-900 dark:text-skybrand-300 relative z-10 cursor-pointer hover:scale-[1.02] transition-transform"
              >
                <div className="w-24 h-24 rounded-full bg-white/60 dark:bg-skybrand-500/15 border-2 border-dashed border-skybrand-500/50 flex items-center justify-center mb-4 shadow-inner">
                  <i className="fa-solid fa-user-tie text-5xl text-skybrand-600 dark:text-skybrand-300 opacity-85" />
                </div>
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-skybrand-500 hover:bg-skybrand-600 text-white text-xs font-bold shadow-lg shadow-skybrand-500/25 mb-2.5 transition-colors">
                  <i className="fa-solid fa-cloud-arrow-up" /> Upload Passport Photo
                </span>
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-snug max-w-[14rem]">
                  Supports transparent PNG cutouts or passport photos (auto BG removal included).
                </span>
              </button>
            )}

            {/* Smooth bottom studio fade seamlessly grounding the portrait behind the nameplate */}
            <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-navy-950/90 via-navy-950/45 to-transparent pointer-events-none z-10" />

            {/* Bottom Glass Nameplate */}
            <div className="absolute bottom-3 left-3 right-3 z-20 rounded-2xl backdrop-blur-md bg-navy-950/80 border border-skybrand-400/30 px-4 py-2.5 flex items-center justify-between text-white shadow-lg">
              <div>
                <p className="text-xs font-extrabold tracking-wide">Md. Ahad Hossen</p>
                <p className="text-[10px] text-skybrand-300 font-semibold">
                  Finance &amp; Banking • BRUR
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Available
              </span>
            </div>
          </div>

          {/* Floating Skill Badges Around Photo */}
          <div className="hidden sm:flex items-center gap-2 absolute top-14 -left-5 z-20 bg-white/95 dark:bg-navy-800/95 backdrop-blur-md border border-slate-200 dark:border-skybrand-400/30 px-3 py-2 rounded-2xl shadow-xl animate-float-badge pointer-events-none">
            <span className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center text-sm">
              <i className="fa-solid fa-file-excel" />
            </span>
            <span className="text-xs font-bold">Excel &amp; Data</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 absolute top-28 -right-5 z-20 bg-white/95 dark:bg-navy-800/95 backdrop-blur-md border border-slate-200 dark:border-skybrand-400/30 px-3 py-2 rounded-2xl shadow-xl animate-float pointer-events-none">
            <span className="w-7 h-7 rounded-lg bg-skybrand-500/15 text-skybrand-500 flex items-center justify-center text-sm">
              <i className="fa-solid fa-pen-nib" />
            </span>
            <span className="text-xs font-bold">Graphics &amp; AI</span>
          </div>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          void handleFileSelect(f);
        }}
      />

      {/* Portrait Studio Setup Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-navy-950/75 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditorOpen(false);
          }}
        >
          <div className="w-full max-w-3xl rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-skybrand-400/30 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-navy-700 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-navy-900 dark:text-white">
                  Portrait Photo Studio
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Upload a passport-size photo or transparent PNG cutout and adjust its fit.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close photo editor"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Live Arch Preview */}
              <div className="md:col-span-5 flex flex-col items-center">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    const f = e.dataTransfer.files?.[0];
                    void handleFileSelect(f);
                  }}
                  className={`relative w-56 h-[17.5rem] rounded-t-[8rem] rounded-b-[1.8rem] bg-gradient-to-b from-sky-100 via-sky-200/70 to-navy-900/90 dark:from-skybrand-400/18 dark:via-navy-800/75 dark:to-navy-950 border-2 ${
                    dragActive
                      ? 'border-skybrand-400 scale-[1.02]'
                      : 'border-white/80 dark:border-skybrand-400/40'
                  } shadow-xl overflow-hidden flex items-end justify-center transition-all`}
                >
                  <div
                    className="absolute inset-0 pointer-events-none z-0"
                    style={{
                      background:
                        'radial-gradient(ellipse 72% 58% at 50% 42%, rgba(56, 189, 248, 0.32) 0%, rgba(14, 165, 233, 0.10) 45%, transparent 72%)',
                    }}
                  />
                  {draftSrc ? (
                    renderPortraitImage(draftSrc, draft, true)
                  ) : (
                    <div className="text-center px-4 pb-16 text-navy-900 dark:text-skybrand-300 relative z-10">
                      <i className="fa-solid fa-image text-5xl mb-2 opacity-60" />
                      <p className="text-xs font-semibold">Drop photo here</p>
                    </div>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-navy-950/90 via-navy-950/45 to-transparent pointer-events-none z-10" />
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 rounded-xl backdrop-blur-md bg-navy-950/80 border border-skybrand-400/30 px-3 py-1.5 flex items-center justify-between text-white">
                    <div>
                      <p className="text-[10px] font-extrabold leading-tight">Md. Ahad Hossen</p>
                      <p className="text-[8px] text-skybrand-300 font-semibold">
                        Finance &amp; Banking
                      </p>
                    </div>
                    <span className="text-[8px] font-bold text-emerald-300">● Live</span>
                  </div>
                  {processing && (
                    <div className="absolute inset-0 z-30 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center text-white text-xs font-bold gap-2">
                      <i className="fa-solid fa-spinner fa-spin text-skybrand-400" /> Processing...
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 text-center">
                  Preview updates live in both dark &amp; light studio framing.
                </p>
              </div>

              {/* Controls */}
              <div className="md:col-span-7 space-y-5">
                {/* Upload button */}
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={processing}
                    className="btn-shine flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-skybrand-500 hover:bg-skybrand-600 text-white text-xs font-bold shadow-lg shadow-skybrand-500/25 transition-all cursor-pointer disabled:opacity-60"
                  >
                    <i className="fa-solid fa-upload" />
                    {draft.customDataUrl ? 'Change Photo' : 'Upload Passport Photo'}
                  </button>
                  {draft.customDataUrl && (
                    <button
                      type="button"
                      onClick={handleDownloadPng}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-navy-900 dark:text-white border border-slate-200 dark:border-navy-700 text-xs font-bold transition-all cursor-pointer"
                    >
                      <i className="fa-solid fa-download text-skybrand-500" /> Save profile.png
                    </button>
                  )}
                </div>

                {/* Display Mode */}
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Framing Style
                  </span>
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-navy-700">
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, styleMode: 'cutout' }))}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        draft.styleMode === 'cutout'
                          ? 'bg-skybrand-500 text-white shadow'
                          : 'text-slate-600 dark:text-slate-300 hover:text-skybrand-500'
                      }`}
                    >
                      <i className="fa-solid fa-wand-magic-sparkles mr-1.5" /> Studio Cutout
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, styleMode: 'framed' }))}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        draft.styleMode === 'framed'
                          ? 'bg-skybrand-500 text-white shadow'
                          : 'text-slate-600 dark:text-slate-300 hover:text-skybrand-500'
                      }`}
                    >
                      <i className="fa-solid fa-crop-simple mr-1.5" /> Passport Fill
                    </button>
                  </div>
                </div>

                {/* Background removal tool for solid passport photo backgrounds */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200 dark:border-navy-700 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-navy-900 dark:text-white">
                      Background Removal (Solid Passport BG)
                    </span>
                    <div className="flex items-center gap-2">
                      {draft.originalDataUrl && draft.bgRemoved && (
                        <button
                          type="button"
                          onClick={handleRestoreOriginal}
                          className="text-[11px] font-bold text-slate-500 hover:text-skybrand-500 transition-colors cursor-pointer"
                        >
                          Restore
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!draft.originalDataUrl || processing}
                        onClick={() => void handleAutoRemoveBg(draft.tolerance)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-45"
                      >
                        Auto Remove BG
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Edge Tolerance</span>
                      <span className="font-bold text-skybrand-500">{draft.tolerance}%</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={70}
                      value={draft.tolerance}
                      disabled={!draft.originalDataUrl || processing}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setDraft((prev) => ({ ...prev, tolerance: val }));
                      }}
                      className="w-full accent-skybrand-500 cursor-pointer disabled:opacity-40"
                    />
                  </div>
                </div>

                {/* Zoom & Position Sliders */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1 text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">Zoom</span>
                      <span className="font-bold text-skybrand-500">
                        {Math.round(draft.zoom * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={1.75}
                      step={0.02}
                      value={draft.zoom}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, zoom: Number(e.target.value) }))
                      }
                      className="w-full accent-skybrand-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1 text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">Left / Right</span>
                      <span className="font-bold text-skybrand-500">{draft.offsetX}%</span>
                    </div>
                    <input
                      type="range"
                      min={-25}
                      max={25}
                      step={1}
                      value={draft.offsetX}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, offsetX: Number(e.target.value) }))
                      }
                      className="w-full accent-skybrand-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1 text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">Up / Down</span>
                      <span className="font-bold text-skybrand-500">{draft.offsetY}%</span>
                    </div>
                    <input
                      type="range"
                      min={-20}
                      max={25}
                      step={1}
                      value={draft.offsetY}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, offsetY: Number(e.target.value) }))
                      }
                      className="w-full accent-skybrand-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-200 dark:border-navy-700 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-navy-950/50">
              <button
                type="button"
                onClick={handleResetAll}
                className="text-xs font-bold text-slate-500 hover:text-rose-500 transition-colors cursor-pointer"
              >
                Reset to Default
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-200/80 dark:bg-navy-800 text-navy-900 dark:text-slate-200 text-xs font-bold hover:bg-slate-300/70 dark:hover:bg-navy-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="btn-shine px-5 py-2.5 rounded-xl bg-gradient-to-r from-skybrand-500 to-skybrand-600 text-white text-xs font-bold shadow-lg shadow-skybrand-500/25 hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Apply Photo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
