'use client';

import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';

type PresetKey = 'passport_35x45' | 'two_by_two' | 'custom';

const PRESETS: Record<PresetKey, { label: string; widthMm: number; heightMm: number }> = {
  passport_35x45: { label: 'Passport 35x45 mm', widthMm: 35, heightMm: 45 },
  two_by_two: { label: '2x2 inch', widthMm: 50.8, heightMm: 50.8 },
  custom: { label: 'Custom size', widthMm: 35, heightMm: 45 },
};

const A4_WIDTH = 2480;
const A4_HEIGHT = 3508;
const DPI = 300;

function mmToPixels(mm: number) {
  return Math.max(1, Math.round((mm / 25.4) * DPI));
}

function drawCoverImage(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  const offsetX = x + (width - drawWidth) / 2;
  const offsetY = y + (height - drawHeight) / 2;
  ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
}

export function PassportPhotoMaker() {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [preset, setPreset] = useState<PresetKey>('passport_35x45');
  const [customWidth, setCustomWidth] = useState('35');
  const [customHeight, setCustomHeight] = useState('45');
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);
  const [copyCount, setCopyCount] = useState(0);

  const dimensions = useMemo(() => {
    if (preset !== 'custom') {
      return PRESETS[preset];
    }

    return {
      label: 'Custom size',
      widthMm: Number(customWidth) || 35,
      heightMm: Number(customHeight) || 45,
    };
  }, [customHeight, customWidth, preset]);

  useEffect(() => {
    if (!sourceUrl || !previewCanvasRef.current) {
      setSheetUrl(null);
      setCopyCount(0);
      return;
    }

    const image = new Image();
    image.onload = () => {
      const canvas = previewCanvasRef.current;
      if (!canvas) {
        return;
      }

      canvas.width = A4_WIDTH;
      canvas.height = A4_HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const photoWidth = mmToPixels(dimensions.widthMm);
      const photoHeight = mmToPixels(dimensions.heightMm);
      const gap = 48;
      const marginX = 80;
      const marginY = 96;
      const cols = Math.max(1, Math.floor((canvas.width - marginX * 2 + gap) / (photoWidth + gap)));
      const rows = Math.max(1, Math.floor((canvas.height - marginY * 2 + gap) / (photoHeight + gap)));
      const total = cols * rows;

      ctx.fillStyle = '#1e3a8a';
      ctx.font = 'bold 54px Segoe UI';
      ctx.fillText(dimensions.label, marginX, 64);
      ctx.font = '28px Segoe UI';
      ctx.fillStyle = '#475569';
      ctx.fillText('A4 printable passport photo sheet', marginX, 108);

      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const x = marginX + col * (photoWidth + gap);
          const y = marginY + row * (photoHeight + gap);
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, photoWidth, photoHeight);
          ctx.clip();
          drawCoverImage(ctx, image, x, y, photoWidth, photoHeight);
          ctx.restore();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, photoWidth, photoHeight);
        }
      }

      setCopyCount(total);
      setSheetUrl(canvas.toDataURL('image/png'));
    };
    image.src = sourceUrl;
  }, [dimensions, sourceUrl]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setSourceUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setSourceUrl((previous) => {
      if (previous) {
        URL.revokeObjectURL(previous);
      }
      return objectUrl;
    });
  };

  const handlePrint = () => {
    if (!sheetUrl) {
      return;
    }

    const printWindow = window.open('', '_blank', 'width=1100,height=850');
    if (!printWindow) {
      return;
    }

    printWindow.document.write(`
      <html>
        <head><title>Passport Photo Sheet</title></head>
        <body style="margin:0;display:flex;justify-content:center;background:#e2e8f0;">
          <img src="${sheetUrl}" style="max-width:100%;height:auto;" onload="window.print();window.close();" />
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[0.86fr_1.14fr] xl:items-start">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h4 className="text-lg font-semibold text-slate-900">Photo Setup</h4>
        <p className="mt-2 text-sm text-slate-600">Upload a portrait photo, choose the print format, and generate a ready-to-print A4 sheet.</p>

        <div className="mt-4 space-y-4">
          <div className="rounded-2xl border border-dashed border-sky-300 bg-sky-50 p-4">
            <label className="block cursor-pointer">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-700">Upload Photo</span>
              <p className="mt-2 text-sm text-slate-600">Choose one portrait image from your device. JPG and PNG work best.</p>
              <input type="file" accept="image/*" onChange={handleFileChange} className="mt-3 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-600 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white" />
            </label>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Preset</span>
              <select value={preset} onChange={(event) => setPreset(event.target.value as PresetKey)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                {Object.entries(PRESETS).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value.label}
                  </option>
                ))}
              </select>
            </label>

            {preset === 'custom' ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Width (mm)</span>
                  <input value={customWidth} onChange={(event) => setCustomWidth(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700" />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Height (mm)</span>
                  <input value={customHeight} onChange={(event) => setCustomHeight(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700" />
                </label>
              </div>
            ) : null}
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-3 text-xs text-amber-800">
            Background removal and face alignment helpers are coming soon.
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-700">Current Output</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Selected Size</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {dimensions.widthMm} x {dimensions.heightMm} mm
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Copies Count</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{copyCount || '-'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Sheet Type</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">A4</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h4 className="text-lg font-semibold text-slate-900">Printable Preview</h4>
            <p className="mt-1 text-sm text-slate-600">{copyCount > 0 ? `${copyCount} copies arranged on A4 sheet.` : 'Upload a photo to generate the sheet.'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handlePrint} disabled={!sheetUrl} className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50">
              Print
            </button>
            <a
              href={sheetUrl ?? undefined}
              download="passport-photo-sheet.png"
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${sheetUrl ? 'border-slate-200 text-slate-700 hover:bg-slate-50' : 'pointer-events-none border-slate-200 text-slate-400'}`}
            >
              Download PNG
            </a>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          {sheetUrl ? (
            <div className="flex justify-center p-4 sm:p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sheetUrl} alt="Passport photo sheet preview" className="max-h-[52rem] w-auto max-w-full rounded-xl border border-slate-700/60 bg-white shadow-2xl" />
            </div>
          ) : (
            <div className="flex min-h-[24rem] items-center justify-center px-6 text-center text-sm text-slate-500">
              A4 preview will appear here after you upload a photo and choose a size preset.
            </div>
          )}
        </div>
        <canvas ref={previewCanvasRef} className="hidden" />
      </section>
    </div>
  );
}
