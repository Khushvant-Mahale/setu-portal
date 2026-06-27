'use client';

import { ChangeEvent, useEffect, useMemo, useState } from 'react';

type CompressionResult = {
  mode: 'target';
  targetKb?: number;
  actualBytes: number;
  targetMet?: boolean;
  warning?: string;
  info?: string;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

async function renderBlob(
  image: HTMLImageElement,
  requestedWidth: number,
  requestedHeight: number,
  mimeType: 'image/jpeg' | 'image/png',
  qualityValue: number,
) {
  const canvas = document.createElement('canvas');
  canvas.width = requestedWidth;
  canvas.height = requestedHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }

  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, mimeType, qualityValue);
  });
}

export function ImageCompressTool() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [compressedUrl, setCompressedUrl] = useState<string | null>(null);
  const [compressedSize, setCompressedSize] = useState<number | null>(null);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png'>('image/jpeg');
  const [targetKb, setTargetKb] = useState('');
  const [compressionResult, setCompressionResult] = useState<CompressionResult | null>(null);
  const [isTargetCompressing, setIsTargetCompressing] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      if (compressedUrl && compressedUrl !== previewUrl) {
        URL.revokeObjectURL(compressedUrl);
      }
    };
  }, [compressedUrl, previewUrl]);

  const isPdf = file?.type === 'application/pdf' || file?.name.toLowerCase().endsWith('.pdf');

  const originalSize = useMemo(() => (file ? formatBytes(file.size) : 'Not selected'), [file]);
  const compressedSizeLabel = useMemo(() => (compressedSize ? formatBytes(compressedSize) : 'Not generated'), [compressedSize]);
  const targetSizeLabel = useMemo(() => {
    const parsed = Number(targetKb);
    return parsed > 0 ? `${parsed} KB` : 'Not set';
  }, [targetKb]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0] ?? null;
    if (!nextFile) {
      setFile(null);
      return;
    }

    setFile(nextFile);
    setCompressedSize(null);
    setCompressionResult(null);
    setCompressedUrl((previous) => {
      if (previous && previous !== previewUrl) {
        URL.revokeObjectURL(previous);
      }
      return null;
    });

    if (nextFile.type.startsWith('image/')) {
      const objectUrl = URL.createObjectURL(nextFile);
      setPreviewUrl((previous) => {
        if (previous) {
          URL.revokeObjectURL(previous);
        }
        return objectUrl;
      });

      const image = new Image();
      image.onload = () => {
        setWidth(String(image.naturalWidth));
        setHeight(String(image.naturalHeight));
      };
      image.src = objectUrl;
      setFormat(nextFile.type === 'image/png' ? 'image/png' : 'image/jpeg');
    } else {
      setPreviewUrl((previous) => {
        if (previous) {
          URL.revokeObjectURL(previous);
        }
        return null;
      });
    }
  };

  const handleCompressToTarget = async () => {
    if (!file || !previewUrl || isPdf) {
      return;
    }

    const parsedTargetKb = Number(targetKb);
    if (!Number.isFinite(parsedTargetKb) || parsedTargetKb <= 0) {
      setCompressionResult({
        mode: 'target',
        targetKb: undefined,
        actualBytes: compressedSize ?? 0,
        targetMet: false,
        warning: 'Enter a valid target size in KB before using target compression.',
      });
      return;
    }

    setIsTargetCompressing(true);
    try {
      const targetBytes = parsedTargetKb * 1024;
      const image = await loadImage(previewUrl);
      const baseWidth = Number(width) || image.naturalWidth;
      const baseHeight = Number(height) || image.naturalHeight;

      const effectiveFormat = 'image/jpeg' as const;
      const formatWarning =
        format === 'image/png'
          ? 'PNG export was switched to JPEG for target-size compression.'
          : undefined;

      if (file.size <= targetBytes) {
        setCompressedSize(file.size);
        setCompressionResult({
          mode: 'target',
          targetKb: parsedTargetKb,
          actualBytes: file.size,
          targetMet: true,
          warning: 'The original file is already smaller than the requested target size.',
          info: formatWarning,
        });
        setCompressedUrl((previous) => {
          if (previous && previous !== previewUrl) {
            URL.revokeObjectURL(previous);
          }
          return previewUrl;
        });
        if (format === 'image/png') {
          setFormat('image/jpeg');
        }
        return;
      }

      const scaleSteps = [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52, 0.45];
      let bestBlob: Blob | null = null;
      let bestDelta = Number.POSITIVE_INFINITY;
      let reachedTarget = false;
      let usedScaling = false;

      for (const scale of scaleSteps) {
        const requestedWidth = Math.max(1, Math.round(baseWidth * scale));
        const requestedHeight = Math.max(1, Math.round(baseHeight * scale));

        let low = 0.1;
        let high = 1.0;
        let bestBlobForScale: Blob | null = null;
        let bestDeltaForScale = Number.POSITIVE_INFINITY;

        for (let iteration = 0; iteration < 10; iteration += 1) {
          const currentQuality = (low + high) / 2;
          const blob = await renderBlob(image, requestedWidth, requestedHeight, effectiveFormat, currentQuality);
          if (!blob) {
            continue;
          }

          const delta = Math.abs(blob.size - targetBytes);
          if (delta < bestDeltaForScale) {
            bestDeltaForScale = delta;
            bestBlobForScale = blob;
          }

          if (blob.size > targetBytes) {
            high = currentQuality;
          } else {
            low = currentQuality;
          }

          if (blob.size >= targetBytes * 0.9 && blob.size <= targetBytes * 1.1) {
            bestBlobForScale = blob;
            reachedTarget = true;
            usedScaling = scale < 1;
            break;
          }
        }

        if (bestBlobForScale && bestDeltaForScale < bestDelta) {
          bestBlob = bestBlobForScale;
          bestDelta = bestDeltaForScale;
          usedScaling = scale < 1;
        }

        if (reachedTarget) {
          break;
        }
      }

      if (!bestBlob) {
        return;
      }

      if (format === 'image/png') {
        setFormat('image/jpeg');
      }

      const warning =
        reachedTarget
          ? undefined
          : bestBlob.size < targetBytes * 0.9
            ? 'Requested target was too low to match closely. The closest smaller result is shown.'
            : 'Could not reach the requested target with quality alone, so dimension scaling was used for the closest result.';

      const infoParts = [
        formatWarning,
        usedScaling ? 'Dimension scaling was applied to get closer to the requested size.' : 'Quality search was enough for this result.',
      ].filter(Boolean);

      setCompressedSize(bestBlob.size);
      setCompressionResult({
        mode: 'target',
        targetKb: parsedTargetKb,
        actualBytes: bestBlob.size,
        targetMet: reachedTarget,
        warning,
        info: infoParts.join(' '),
      });
      setCompressedUrl((previous) => {
        if (previous && previous !== previewUrl) {
          URL.revokeObjectURL(previous);
        }
        return URL.createObjectURL(bestBlob);
      });
    } finally {
      setIsTargetCompressing(false);
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h4 className="text-lg font-semibold text-slate-900">Compression Controls</h4>
        <p className="mt-2 text-sm text-slate-600">Resize and compress images entirely inside the browser. No file is uploaded to the server.</p>

        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Upload Image or PDF</span>
            <input type="file" accept="image/*,.pdf" onChange={handleFileChange} className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-600 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white" />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
              <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Original Size</p>
              <p className="mt-1 text-base font-semibold text-slate-900">{originalSize}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
              <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Compressed Size</p>
              <p className="mt-1 text-base font-semibold text-slate-900">{compressedSizeLabel}</p>
            </div>
          </div>

          {isPdf ? (
            <div className="rounded-xl border border-sky-300 bg-sky-50 px-4 py-3.5 text-sm text-sky-900 flex items-center justify-between gap-3">
              <span>📄 Dedicated PDF stream compression is now live!</span>
              <a href="/dashboard/agent/tools/pdf-compress" className="rounded-lg bg-[#0b3b82] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0d4a9b]">
                Open PDF Compressor
              </a>
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Width (px)</span>
                  <input value={width} onChange={(event) => setWidth(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700" />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Height (px)</span>
                  <input value={height} onChange={(event) => setHeight(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700" />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Export Format</span>
                <select value={format} onChange={(event) => setFormat(event.target.value as 'image/jpeg' | 'image/png')} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/png">PNG</option>
                </select>
              </label>

              <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Target Size (KB)</span>
                  <input
                    type="number"
                    min="1"
                    value={targetKb}
                    onChange={(event) => setTargetKb(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleCompressToTarget}
                  disabled={!file || isPdf || isTargetCompressing}
                  className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isTargetCompressing ? 'Compressing...' : 'Compress to Target'}
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h4 className="text-lg font-semibold text-slate-900">Preview</h4>
        {compressionResult ? (
          <div className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Compression Mode</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">Target Size</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Target Size</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{targetSizeLabel}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Actual Output</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{formatBytes(compressionResult.actualBytes)}</p>
              </div>
            </div>

            <div
              className={`rounded-xl border px-3 py-3 text-sm ${
                compressionResult.targetMet
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-300 bg-amber-50 text-amber-800'
              }`}
            >
              {compressionResult.targetMet ? 'Target size was met within the allowed range.' : 'Target size was not matched closely enough.'}
            </div>

            {compressionResult.info ? (
              <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-3 text-sm text-sky-800">{compressionResult.info}</div>
            ) : null}

            {compressionResult.warning ? (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-3 text-sm text-amber-800">{compressionResult.warning}</div>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Original</p>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              {previewUrl && !isPdf ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="Original preview" className="h-full w-full object-contain" />
              ) : (
                <div className="flex min-h-[18rem] items-center justify-center px-4 text-center text-sm text-slate-500">
                  Upload an image to preview the source file.
                </div>
              )}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Compressed</p>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              {compressedUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={compressedUrl} alt="Compressed preview" className="h-full w-full object-contain" />
              ) : (
                <div className="flex min-h-[18rem] items-center justify-center px-4 text-center text-sm text-slate-500">
                  Generate a compressed version to preview the resized output.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <a
            href={compressedUrl ?? undefined}
            download={format === 'image/png' ? 'compressed-image.png' : 'compressed-image.jpg'}
            className={`inline-flex rounded-xl border px-4 py-2 text-sm font-semibold transition ${
              compressedUrl
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
                : 'pointer-events-none border-slate-200 bg-white text-slate-400'
            }`}
          >
            Download Compressed Image
          </a>
        </div>
      </section>
    </div>
  );
}
