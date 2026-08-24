'use client';

import React from 'react';
import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';

type PresetKey = 'passport_35x45' | 'two_by_two' | 'custom';
type TabKey = 'crop' | 'filters' | 'text';
type PreviewTabKey = 'editor' | 'sheet';

const PRESETS: Record<PresetKey, { label: string; widthMm: number; heightMm: number }> = {
  passport_35x45: { label: 'Passport 35x45 mm', widthMm: 35, heightMm: 45 },
  two_by_two: { label: '2x2 inch (50.8x50.8 mm)', widthMm: 50.8, heightMm: 50.8 },
  custom: { label: 'Custom size', widthMm: 35, heightMm: 45 },
};

const PAGE_SIZES = {
  A4: {
    label: 'A4 Sheet (210 x 297 mm)',
    width: 2480,
    height: 3508,
    marginX: 80,
    marginY: 96,
    gap: 48,
  },
  '10x15cm': {
    label: '10x15 cm (4x6 in) Photo Paper',
    width: 1200,
    height: 1800,
    marginX: 40,
    marginY: 48,
    gap: 24,
  },
};

const DPI = 300;

function mmToPixels(mm: number) {
  return Math.max(1, Math.round((mm / 25.4) * DPI));
}

export function PassportPhotoMaker() {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cropCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const singleCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [rawImage, setRawImage] = useState<HTMLImageElement | null>(null);
  
  // Setup settings
  const [preset, setPreset] = useState<PresetKey>('passport_35x45');
  const [customWidth, setCustomWidth] = useState('35');
  const [customHeight, setCustomHeight] = useState('45');
  const [pageSize, setPageSize] = useState<'A4' | '10x15cm'>('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  
  // Tab states
  const [activeTab, setActiveTab] = useState<TabKey>('crop');
  const [activePreviewTab, setActivePreviewTab] = useState<PreviewTabKey>('editor');

  // Cropping states
  const [zoom, setZoom] = useState(1.2);
  const [rotation, setRotation] = useState(0);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Adjustment states
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [saturation, setSaturation] = useState(0);

  // Border & Text Overlays
  const [hasBorder, setHasBorder] = useState(true);
  const [borderColor, setBorderColor] = useState('#000000');
  const [borderWidth, setBorderWidth] = useState(1); // mm

  const [hasText, setHasText] = useState(false);
  const [customText, setCustomText] = useState('');
  const [dobText, setDobText] = useState('');
  const [textPosition, setTextPosition] = useState<'overlay' | 'border-bottom'>('border-bottom');
  const [textColor, setTextColor] = useState('#ffffff');

  // Outputs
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

  // Load raw image element
  useEffect(() => {
    if (!sourceUrl) {
      setRawImage(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setRawImage(img);
      // Reset cropping adjustments on new image upload
      setZoom(1.2);
      setRotation(0);
      setOffsetX(0);
      setOffsetY(0);
      setBrightness(0);
      setContrast(0);
      setSaturation(0);
    };
    img.src = sourceUrl;
  }, [sourceUrl]);

  // Unified Draw loop
  useEffect(() => {
    if (!rawImage) {
      setSheetUrl(null);
      setCopyCount(0);
      return;
    }

    const previewCanvas = cropCanvasRef.current;
    const singleCanvas = singleCanvasRef.current;
    const printCanvas = previewCanvasRef.current;
    
    if (!previewCanvas || !singleCanvas || !printCanvas) {
      return;
    }

    // 1. Draw screen crop alignment preview
    const previewWidth = 300;
    const previewHeight = 300 * (dimensions.heightMm / dimensions.widthMm);
    previewCanvas.width = previewWidth;
    previewCanvas.height = previewHeight;

    const pCtx = previewCanvas.getContext('2d');
    if (!pCtx) return;

    pCtx.clearRect(0, 0, previewWidth, previewHeight);
    
    // Draw the image rotated and scaled
    pCtx.save();
    const centerX = previewWidth / 2;
    const centerY = previewHeight / 2;
    pCtx.translate(centerX + offsetX, centerY + offsetY);
    pCtx.rotate((rotation * Math.PI) / 180);
    pCtx.scale(zoom, zoom);

    const imgWidth = rawImage.naturalWidth;
    const imgHeight = rawImage.naturalHeight;
    const scale = Math.max(previewWidth / imgWidth, previewHeight / imgHeight);
    const drawWidth = imgWidth * scale;
    const drawHeight = imgHeight * scale;

    // Apply adjustments on screen preview
    pCtx.filter = `brightness(${100 + brightness}%) contrast(${100 + contrast}%) saturate(${100 + saturation}%)`;
    pCtx.drawImage(rawImage, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
    pCtx.restore();

    // Draw border overlay on screen preview
    if (hasBorder) {
      const borderPx = (borderWidth * previewWidth) / dimensions.widthMm;
      pCtx.lineWidth = borderPx;
      pCtx.strokeStyle = borderColor;
      pCtx.strokeRect(borderPx / 2, borderPx / 2, previewWidth - borderPx, previewHeight - borderPx);
    }

    // Draw text overlay on screen preview
    if (hasText && (customText || dobText)) {
      const barHeight = previewHeight * 0.16;
      if (textPosition === 'border-bottom') {
        pCtx.fillStyle = '#ffffff';
        pCtx.fillRect(0, previewHeight - barHeight, previewWidth, barHeight);
        
        pCtx.strokeStyle = '#e2e8f0';
        pCtx.lineWidth = 1;
        pCtx.beginPath();
        pCtx.moveTo(0, previewHeight - barHeight);
        pCtx.lineTo(previewWidth, previewHeight - barHeight);
        pCtx.stroke();

        pCtx.fillStyle = '#000000';
        pCtx.font = `bold ${Math.max(10, Math.round(barHeight * 0.35))}px sans-serif`;
      } else {
        pCtx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        pCtx.fillRect(0, previewHeight - barHeight, previewWidth, barHeight);
        
        pCtx.fillStyle = textColor;
        pCtx.font = `bold ${Math.max(10, Math.round(barHeight * 0.35))}px sans-serif`;
      }

      pCtx.textAlign = 'center';
      pCtx.textBaseline = 'middle';
      if (customText && dobText) {
        pCtx.fillText(customText.toUpperCase(), previewWidth / 2, previewHeight - barHeight * 0.68);
        pCtx.fillText(dobText.toUpperCase(), previewWidth / 2, previewHeight - barHeight * 0.32);
      } else {
        pCtx.fillText((customText || dobText).toUpperCase(), previewWidth / 2, previewHeight - barHeight * 0.5);
      }
    }

    // Draw face alignment guide oval
    if (activePreviewTab === 'editor') {
      pCtx.strokeStyle = 'rgba(59, 130, 246, 0.45)';
      pCtx.lineWidth = 2.5;
      pCtx.setLineDash([6, 6]);
      pCtx.beginPath();
      pCtx.ellipse(previewWidth / 2, previewHeight * 0.45, previewWidth * 0.28, previewHeight * 0.32, 0, 0, 2 * Math.PI);
      pCtx.stroke();
      pCtx.setLineDash([]);
      
      // Horizontal and vertical center dashed lines
      pCtx.strokeStyle = 'rgba(59, 130, 246, 0.2)';
      pCtx.lineWidth = 1;
      pCtx.setLineDash([4, 4]);
      pCtx.beginPath();
      pCtx.moveTo(previewWidth / 2, 0);
      pCtx.lineTo(previewWidth / 2, previewHeight);
      pCtx.moveTo(0, previewHeight * 0.45);
      pCtx.lineTo(previewWidth, previewHeight * 0.45);
      pCtx.stroke();
      pCtx.setLineDash([]);
    }

    // 2. Draw high-res single photo canvas for grid rendering
    const photoWidth = mmToPixels(dimensions.widthMm);
    const photoHeight = mmToPixels(dimensions.heightMm);
    singleCanvas.width = photoWidth;
    singleCanvas.height = photoHeight;

    const sCtx = singleCanvas.getContext('2d');
    if (!sCtx) return;

    sCtx.clearRect(0, 0, photoWidth, photoHeight);

    sCtx.save();
    const ratio = photoWidth / previewWidth;
    const highResOffsetX = offsetX * ratio;
    const highResOffsetY = offsetY * ratio;

    sCtx.translate(photoWidth / 2 + highResOffsetX, photoHeight / 2 + highResOffsetY);
    sCtx.rotate((rotation * Math.PI) / 180);
    sCtx.scale(zoom, zoom);

    const hrScale = Math.max(photoWidth / imgWidth, photoHeight / imgHeight);
    const hrDrawWidth = imgWidth * hrScale;
    const hrDrawHeight = imgHeight * hrScale;

    // Apply filters
    sCtx.filter = `brightness(${100 + brightness}%) contrast(${100 + contrast}%) saturate(${100 + saturation}%)`;
    sCtx.drawImage(rawImage, -hrDrawWidth / 2, -hrDrawHeight / 2, hrDrawWidth, hrDrawHeight);
    sCtx.restore();

    // Draw border
    if (hasBorder) {
      const borderPx = mmToPixels(borderWidth);
      sCtx.lineWidth = borderPx;
      sCtx.strokeStyle = borderColor;
      sCtx.strokeRect(borderPx / 2, borderPx / 2, photoWidth - borderPx, photoHeight - borderPx);
    }

    // Draw text overlays
    if (hasText && (customText || dobText)) {
      const barHeight = photoHeight * 0.16;
      if (textPosition === 'border-bottom') {
        sCtx.fillStyle = '#ffffff';
        sCtx.fillRect(0, photoHeight - barHeight, photoWidth, barHeight);
        
        sCtx.strokeStyle = '#e2e8f0';
        sCtx.lineWidth = Math.max(1, Math.round(barHeight * 0.05));
        sCtx.beginPath();
        sCtx.moveTo(0, photoHeight - barHeight);
        sCtx.lineTo(photoWidth, photoHeight - barHeight);
        sCtx.stroke();

        sCtx.fillStyle = '#000000';
        sCtx.font = `bold ${Math.round(barHeight * 0.35)}px sans-serif`;
      } else {
        sCtx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        sCtx.fillRect(0, photoHeight - barHeight, photoWidth, barHeight);
        
        sCtx.fillStyle = textColor;
        sCtx.font = `bold ${Math.round(barHeight * 0.35)}px sans-serif`;
      }

      sCtx.textAlign = 'center';
      sCtx.textBaseline = 'middle';
      if (customText && dobText) {
        sCtx.fillText(customText.toUpperCase(), photoWidth / 2, photoHeight - barHeight * 0.68);
        sCtx.fillText(dobText.toUpperCase(), photoWidth / 2, photoHeight - barHeight * 0.32);
      } else {
        sCtx.fillText((customText || dobText).toUpperCase(), photoWidth / 2, photoHeight - barHeight * 0.5);
      }
    }

    // 3. Draw final print grid page
    const pageBase = PAGE_SIZES[pageSize];
    const page = orientation === 'landscape'
      ? { ...pageBase, width: pageBase.height, height: pageBase.width }
      : pageBase;
    printCanvas.width = page.width;
    printCanvas.height = page.height;

    const prCtx = printCanvas.getContext('2d');
    if (!prCtx) return;

    // Background white
    prCtx.fillStyle = '#ffffff';
    prCtx.fillRect(0, 0, printCanvas.width, printCanvas.height);

    // Calculate grid arrangement (no header offset)
    const cols = Math.max(1, Math.floor((printCanvas.width - page.marginX * 2 + page.gap) / (photoWidth + page.gap)));
    const rows = Math.max(1, Math.floor((printCanvas.height - page.marginY * 2 + page.gap) / (photoHeight + page.gap)));
    const total = cols * rows;

    // Draw sheet cutting boundary grid lines (edge-to-edge, no header text)
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = page.marginX + c * (photoWidth + page.gap);
        const y = page.marginY + r * (photoHeight + page.gap);
        
        prCtx.drawImage(singleCanvas, x, y, photoWidth, photoHeight);
        
        // Draw cutting lines
        prCtx.strokeStyle = '#cbd5e1';
        prCtx.lineWidth = 2;
        prCtx.strokeRect(x, y, photoWidth, photoHeight);
      }
    }

    setCopyCount(total);
    setSheetUrl(printCanvas.toDataURL('image/png'));

  }, [
    rawImage,
    dimensions,
    zoom,
    rotation,
    offsetX,
    offsetY,
    brightness,
    contrast,
    saturation,
    hasBorder,
    borderColor,
    borderWidth,
    hasText,
    customText,
    dobText,
    textPosition,
    textColor,
    pageSize,
    orientation,
    activePreviewTab
  ]);

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!rawImage || activePreviewTab !== 'editor') return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || !rawImage || activePreviewTab !== 'editor') return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    setOffsetX((prev) => prev + dx);
    setOffsetY((prev) => prev + dy);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!rawImage || activePreviewTab !== 'editor') return;
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDragging || !rawImage || e.touches.length !== 1 || activePreviewTab !== 'editor') return;
    const dx = e.touches[0].clientX - dragStart.x;
    const dy = e.touches[0].clientY - dragStart.y;
    setOffsetX((prev) => prev + dx);
    setOffsetY((prev) => prev + dy);
    setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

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

  const resetAlignment = () => {
    setZoom(1.2);
    setRotation(0);
    setOffsetX(0);
    setOffsetY(0);
  };

  const resetFilters = () => {
    setBrightness(0);
    setContrast(0);
    setSaturation(0);
  };


  const handlePrint = () => {
    if (!sheetUrl) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`<!DOCTYPE html>
<html>
<head><title>Passport Photos</title><style>body{margin:0;padding:0;background:#fff;}img{display:block;max-width:100%;}</style></head>
<body><img src="${sheetUrl}" /></body>
</html>`);
    printWindow.document.close();
    printWindow.onload = () => { printWindow.print(); };
  };

  return (
    <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr] xl:items-start select-none">
      
      {/* LEFT COLUMN: Controls panel */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div>
          <h4 className="text-lg font-semibold text-slate-900">Photo Studio Setup</h4>
          <p className="mt-1 text-xs text-slate-600">
            Upload portrait. Crop/rotate, adjust colors, toggle border/DOB text, and select sheet layout.
          </p>
        </div>

        {/* Upload box */}
        <div className="rounded-2xl border border-dashed border-sky-300 bg-sky-50/50 p-4">
          <label className="block cursor-pointer">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-sky-700">1. Upload portrait</span>
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleFileChange} 
              className="mt-2.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-sky-700 transition" 
            />
          </label>
        </div>

        {/* Size Presets & Target Paper sizes */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">2. Photo Preset</span>
            <select 
              value={preset} 
              onChange={(event) => setPreset(event.target.value as PresetKey)} 
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none"
            >
              {Object.entries(PRESETS).map(([key, value]) => (
                <option key={key} value={key}>
                  {value.label}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">3. Print Sheet Layout</span>
            <select 
              value={pageSize} 
              onChange={(event) => setPageSize(event.target.value as 'A4' | '10x15cm')} 
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none"
            >
              {Object.entries(PAGE_SIZES).map(([key, value]) => (
                <option key={key} value={key}>
                  {value.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Orientation Toggle */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 block mb-2">4. Page Orientation</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOrientation('portrait')}
              className={`flex-1 flex flex-col items-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition ${
                orientation === 'portrait'
                  ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-4" fill="none" viewBox="0 0 16 22" stroke="currentColor" strokeWidth={1.8}>
                <rect x="1" y="1" width="14" height="20" rx="2" />
              </svg>
              Portrait
            </button>
            <button
              type="button"
              onClick={() => setOrientation('landscape')}
              className={`flex-1 flex flex-col items-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition ${
                orientation === 'landscape'
                  ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-5" fill="none" viewBox="0 0 22 16" stroke="currentColor" strokeWidth={1.8}>
                <rect x="1" y="1" width="20" height="14" rx="2" />
              </svg>
              Landscape
            </button>
          </div>
        </div>

        {preset === 'custom' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Width (mm)</span>
              <input 
                value={customWidth} 
                onChange={(event) => setCustomWidth(event.target.value)} 
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none" 
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Height (mm)</span>
              <input 
                value={customHeight} 
                onChange={(event) => setCustomHeight(event.target.value)} 
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none" 
              />
            </label>
          </div>
        )}

        {/* Tab Controls */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-inner overflow-hidden">
          <div className="flex border-b border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => setActiveTab('crop')}
              className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'crop' ? 'bg-white border-b-2 border-blue-600 text-blue-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Crop & Align
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('filters')}
              className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'filters' ? 'bg-white border-b-2 border-blue-600 text-blue-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Filters
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('text')}
              className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'text' ? 'bg-white border-b-2 border-blue-600 text-blue-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Border & Text
            </button>
          </div>

          <div className="p-4 bg-white min-h-[14rem]">
            {/* TAB 1: CROP & POSITION */}
            {activeTab === 'crop' && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>Zoom Scale</span>
                    <span className="font-bold text-blue-600">{zoom.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="3.0"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    disabled={!rawImage}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 disabled:opacity-50"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>Rotate Image</span>
                    <span className="font-bold text-blue-600">{rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    step="1"
                    value={rotation}
                    onChange={(e) => setRotation(parseInt(e.target.value))}
                    disabled={!rawImage}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 disabled:opacity-50"
                  />
                </div>

                <div className="pt-2 flex justify-between gap-3">
                  <button
                    type="button"
                    onClick={resetAlignment}
                    disabled={!rawImage}
                    className="flex-1 rounded-xl border border-slate-200 hover:bg-slate-50 py-2 text-xs font-bold text-slate-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Reset Layout
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 leading-relaxed text-center italic">
                  💡 Tip: You can drag your mouse/finger on the alignment editor preview canvas to pan the photo!
                </p>
              </div>
            )}

            {/* TAB 2: FILTERS */}
            {activeTab === 'filters' && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>Brightness</span>
                    <span className={`font-bold ${brightness > 0 ? 'text-emerald-600' : brightness < 0 ? 'text-rose-600' : 'text-slate-600'}`}>
                      {brightness > 0 ? `+${brightness}` : brightness}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-80"
                    max="80"
                    step="1"
                    value={brightness}
                    onChange={(e) => setBrightness(parseInt(e.target.value))}
                    disabled={!rawImage}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 disabled:opacity-50"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>Contrast</span>
                    <span className={`font-bold ${contrast > 0 ? 'text-emerald-600' : contrast < 0 ? 'text-rose-600' : 'text-slate-600'}`}>
                      {contrast > 0 ? `+${contrast}` : contrast}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-80"
                    max="80"
                    step="1"
                    value={contrast}
                    onChange={(e) => setContrast(parseInt(e.target.value))}
                    disabled={!rawImage}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 disabled:opacity-50"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>Saturation</span>
                    <span className={`font-bold ${saturation > 0 ? 'text-emerald-600' : saturation < 0 ? 'text-rose-600' : 'text-slate-600'}`}>
                      {saturation > 0 ? `+${saturation}` : saturation}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    step="1"
                    value={saturation}
                    onChange={(e) => setSaturation(parseInt(e.target.value))}
                    disabled={!rawImage}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 disabled:opacity-50"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={resetFilters}
                    disabled={!rawImage}
                    className="w-full rounded-xl border border-slate-200 hover:bg-slate-50 py-2 text-xs font-bold text-slate-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Reset Adjustments
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: BORDERS & TEXT OVERLAYS */}
            {activeTab === 'text' && (
              <div className="space-y-4">
                
                {/* Border setup */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-2.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={hasBorder} 
                      onChange={(e) => setHasBorder(e.target.checked)} 
                      disabled={!rawImage}
                      className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
                    />
                    <span className="text-xs font-bold text-slate-800">Add Border Outline</span>
                  </label>

                  {hasBorder && (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <span className="text-[10px] font-bold text-slate-500">Border Color</span>
                        <div className="flex gap-1.5 mt-1.5">
                          {['#000000', '#ffffff', '#4b5563', '#1e3a8a'].map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setBorderColor(c)}
                              className={`h-5 w-5 rounded-full border shadow-sm transition ${
                                borderColor === c ? 'ring-2 ring-blue-500 scale-110' : 'hover:scale-105'
                              }`}
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-500">Width: {borderWidth} mm</span>
                        <input
                          type="range"
                          min="1"
                          max="3"
                          step="0.5"
                          value={borderWidth}
                          onChange={(e) => setBorderWidth(parseFloat(e.target.value))}
                          className="w-full h-1 mt-2.5"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Text overlays setup */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-2.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={hasText} 
                      onChange={(e) => setHasText(e.target.checked)} 
                      disabled={!rawImage}
                      className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
                    />
                    <span className="text-xs font-bold text-slate-800">Add Text / DOB Strip</span>
                  </label>

                  {hasText && (
                    <div className="space-y-2 pt-1">
                      <div className="grid gap-2">
                        <input
                          type="text"
                          placeholder="Full Name (e.g. SUNIL CHETRI)"
                          value={customText}
                          onChange={(e) => setCustomText(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none"
                        />
                        <input
                          type="text"
                          placeholder="DOB (e.g. DOB: 15/08/1996)"
                          value={dobText}
                          onChange={(e) => setDobText(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div>
                          <span className="text-[10px] font-bold text-slate-500">Position</span>
                          <select
                            value={textPosition}
                            onChange={(e) => setTextPosition(e.target.value as 'overlay' | 'border-bottom')}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700"
                          >
                            <option value="border-bottom">White Strip</option>
                            <option value="overlay">Overlay Strip</option>
                          </select>
                        </div>

                        {textPosition === 'overlay' && (
                          <div>
                            <span className="text-[10px] font-bold text-slate-500">Text Color</span>
                            <div className="flex gap-1.5 mt-1.5">
                              {['#ffffff', '#ffff00', '#000000', '#3b82f6'].map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() => setTextColor(c)}
                                  className={`h-5 w-5 rounded-full border shadow-sm transition ${
                                    textColor === c ? 'ring-2 ring-blue-500 scale-110' : 'hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: c }}
                                />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>
        </div>

        {/* Current output information pill */}
        <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-700">Selected Layout Specs</p>
          <div className="mt-2.5 grid gap-3 grid-cols-3 text-center">
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500 font-semibold">Photo size</p>
              <p className="mt-0.5 text-xs font-extrabold text-slate-800">
                {dimensions.widthMm}x{dimensions.heightMm} mm
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500 font-semibold">Grid copies</p>
              <p className="mt-0.5 text-xs font-extrabold text-slate-800">{copyCount || '-'}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500 font-semibold">Paper format</p>
              <p className="mt-0.5 text-xs font-extrabold text-slate-800">{pageSize}</p>
            </div>
          </div>
        </div>

      </section>

      {/* RIGHT COLUMN: Previews and action buttons */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        
        {/* Preview Tabs and Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
          
          {/* Previews Selection */}
          <div className="flex bg-slate-100 p-0.5 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setActivePreviewTab('editor')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                activePreviewTab === 'editor' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Alignment Editor
            </button>
            <button
              type="button"
              onClick={() => setActivePreviewTab('sheet')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                activePreviewTab === 'sheet' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              Printable Sheet
            </button>
          </div>

          {/* Action buttons (only active if sheetUrl exists) */}
          <div className="flex items-center gap-2">
            <button 
              type="button" 
              onClick={handlePrint} 
              disabled={!sheetUrl} 
              className="rounded-xl bg-sky-600 px-4.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-40 flex items-center gap-1.5"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Print Sheet
            </button>
            <a
              href={sheetUrl ?? undefined}
              download={`passport-photos-${pageSize}.png`}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold shadow-sm transition flex items-center gap-1.5 ${
                sheetUrl 
                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50' 
                  : 'pointer-events-none border-slate-100 bg-slate-50 text-slate-400'
              }`}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Save PNG
            </a>
          </div>
        </div>

        {/* WORKSPACE PREVIEW BOX */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col items-center justify-center p-6 min-h-[30rem]">
          
          {rawImage ? (
            <div className="flex flex-col items-center gap-4 text-center w-full">
              {/* VIEW 1: Alignment editor with guide */}
              <div className={`relative border-4 border-white shadow-2xl rounded-2xl bg-white overflow-hidden ${activePreviewTab === 'editor' ? 'block' : 'hidden'}`}>
                <canvas
                  ref={cropCanvasRef}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  className="cursor-move block bg-white"
                  title="Drag to position photo"
                />
              </div>
              
              {activePreviewTab === 'editor' && (
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-700">Real-time Positioning Guide</p>
                  <p className="text-[11px] text-slate-500 max-w-sm">
                    Align the face outline inside the dashed oval. Use the crop sliders on the left to zoom or rotate.
                  </p>
                </div>
              )}

              {/* VIEW 2: Printable arranged sheet preview */}
              {activePreviewTab === 'sheet' && (
                <div className="flex flex-col items-center gap-3 w-full">
                  {sheetUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={sheetUrl} 
                      alt="Grid Printable preview" 
                      className="max-h-[36rem] w-auto max-w-full rounded-lg border border-slate-700/30 bg-white shadow-2xl transition" 
                    />
                  ) : (
                    <div className="h-96 flex items-center justify-center text-slate-400">Generating print sheet...</div>
                  )}
                  <p className="text-[11px] text-slate-500 font-medium">
                    Pre-arranged print template sheet. Resolution: 300 DPI.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center text-center p-6 max-w-sm space-y-3">
              <div className="h-12 w-12 rounded-full bg-sky-100 flex items-center justify-center text-sky-600">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-800">No portrait photo uploaded</p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Upload a portrait image to start. Your photo will remain local and secure inside this browser tab.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Hidden canvases for high-res operations */}
        <canvas ref={singleCanvasRef} className="hidden" />
        <canvas ref={previewCanvasRef} className="hidden" />
      </section>

    </section>
  );
}
