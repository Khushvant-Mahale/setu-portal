'use client';

import { ChangeEvent, PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

type CardType = 'aadhaar' | 'pan' | 'eshram' | 'voter' | 'ayushman' | 'custom';
type PrintLayout = 'photo-4x6' | 'a4' | 'pvc';
type CropSide = 'front' | 'back';
type HandleName = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

type SourceItem = {
  id: string;
  label: string;
  url: string;
  origin: 'pdf' | 'image';
};

type CropRectState = {
  sourceId: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

type AssignedCrop = {
  sourceId: string;
  label: string;
  url: string;
};

type EditorSize = {
  width: number;
  height: number;
};

type PixelRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type DragState =
  | { mode: 'move'; startRect: PixelRect; startX: number; startY: number }
  | { mode: 'resize'; handle: HandleName; startRect: PixelRect; startX: number; startY: number };

type ToolTab = 'upload' | 'crop' | 'preview';

type PdfJsLib = {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (source: { data: Uint8Array; password?: string }) => {
    promise: Promise<{
      numPages: number;
      getPage: (pageNumber: number) => Promise<{
        getViewport: (options: { scale: number }) => { width: number; height: number };
        render: (options: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }) => {
          promise: Promise<void>;
        };
      }>;
    }>;
  };
};

declare global {
  interface Window {
    pdfjsLib?: PdfJsLib;
  }
}

const PDF_JS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs';
const PDF_JS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';
const CARD_RATIO = 85.6 / 54;
const HANDLE_SIZE = 14;
const MIN_CROP_WIDTH = 90;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function revokeIfBlob(url: string | null) {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

async function renderPdfPageToDataUrl(pdf: Awaited<ReturnType<PdfJsLib['getDocument']>['promise']>, pageNumber: number) {
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to render PDF page preview.');
  }

  await page.render({ canvasContext: ctx, viewport }).promise;
  return canvas.toDataURL('image/png');
}

async function loadPdfJs() {
  if (window.pdfjsLib) {
    return window.pdfjsLib;
  }

  const pdfModule = await import(
    /* webpackIgnore: true */ PDF_JS_CDN
  );

  const pdfjsLib = (pdfModule.default ?? pdfModule) as PdfJsLib;
  pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER;
  window.pdfjsLib = pdfjsLib;
  return pdfjsLib;
}

function getCardTypeLabel(cardType: CardType) {
  switch (cardType) {
    case 'aadhaar':
      return 'Aadhaar Card';
    case 'pan':
      return 'PAN Card';
    case 'eshram':
      return 'E-Shram Card';
    case 'voter':
      return 'Voter ID';
    case 'ayushman':
      return 'Ayushman Card';
    case 'custom':
      return 'Custom Card';
    default:
      return 'Card';
  }
}

function getLayoutLabel(layout: PrintLayout) {
  switch (layout) {
    case 'photo-4x6':
      return '4x6 Photo Paper';
    case 'a4':
      return 'A4 Sheet';
    case 'pvc':
      return 'PVC Card Size';
    default:
      return 'Print Layout';
  }
}

function drawContainImage(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  const offsetX = x + (width - drawWidth) / 2;
  const offsetY = y + (height - drawHeight) / 2;
  ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
}

function getHandleRects(rect: PixelRect) {
  const half = HANDLE_SIZE / 2;
  return [
    { name: 'nw' as const, x: rect.x - half, y: rect.y - half },
    { name: 'n' as const, x: rect.x + rect.width / 2 - half, y: rect.y - half },
    { name: 'ne' as const, x: rect.x + rect.width - half, y: rect.y - half },
    { name: 'e' as const, x: rect.x + rect.width - half, y: rect.y + rect.height / 2 - half },
    { name: 'se' as const, x: rect.x + rect.width - half, y: rect.y + rect.height - half },
    { name: 's' as const, x: rect.x + rect.width / 2 - half, y: rect.y + rect.height - half },
    { name: 'sw' as const, x: rect.x - half, y: rect.y + rect.height - half },
    { name: 'w' as const, x: rect.x - half, y: rect.y + rect.height / 2 - half },
  ];
}

function hitTestHandle(pointX: number, pointY: number, rect: PixelRect): HandleName | null {
  for (const handle of getHandleRects(rect)) {
    if (pointX >= handle.x && pointX <= handle.x + HANDLE_SIZE && pointY >= handle.y && pointY <= handle.y + HANDLE_SIZE) {
      return handle.name;
    }
  }
  return null;
}

function pointInsideRect(pointX: number, pointY: number, rect: PixelRect) {
  return pointX >= rect.x && pointX <= rect.x + rect.width && pointY >= rect.y && pointY <= rect.y + rect.height;
}

function normalizedToPixel(rect: CropRectState, size: EditorSize): PixelRect {
  return {
    x: rect.x * size.width,
    y: rect.y * size.height,
    width: rect.width * size.width,
    height: rect.height * size.height,
  };
}

function pixelToNormalized(rect: PixelRect, size: EditorSize) {
  return {
    x: rect.x / size.width,
    y: rect.y / size.height,
    width: rect.width / size.width,
    height: rect.height / size.height,
  };
}

function createDefaultRect(sourceId: string, size: EditorSize): CropRectState {
  const maxWidth = Math.min(size.width * 0.72, size.height * CARD_RATIO * 0.72);
  const widthPx = Math.max(MIN_CROP_WIDTH, maxWidth);
  const heightPx = widthPx / CARD_RATIO;
  return {
    sourceId,
    ...pixelToNormalized(
      {
        x: (size.width - widthPx) / 2,
        y: (size.height - heightPx) / 2,
        width: widthPx,
        height: heightPx,
      },
      size,
    ),
  };
}

export function AadhaarPrintTool() {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const editorImageRef = useRef<HTMLImageElement | null>(null);
  const editorOverlayRef = useRef<HTMLDivElement | null>(null);
  const previousSourcesRef = useRef<SourceItem[]>([]);
  const dragStateRef = useRef<DragState | null>(null);

  const [cardType, setCardType] = useState<CardType>('aadhaar');
  const [layout, setLayout] = useState<PrintLayout>('photo-4x6');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfPassword, setPdfPassword] = useState('');
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [frontRect, setFrontRect] = useState<CropRectState | null>(null);
  const [backRect, setBackRect] = useState<CropRectState | null>(null);
  const [activeRect, setActiveRect] = useState<CropSide>('front');
  const [frontCrop, setFrontCrop] = useState<AssignedCrop | null>(null);
  const [backCrop, setBackCrop] = useState<AssignedCrop | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isRenderingPdf, setIsRenderingPdf] = useState(false);
  const [editorSize, setEditorSize] = useState<EditorSize>({ width: 0, height: 0 });
  const [lockRatio, setLockRatio] = useState(true);
  const [activeTab, setActiveTab] = useState<ToolTab>('upload');
  const [infoMessage, setInfoMessage] = useState<string | null>('All processing happens in your browser. Files are not uploaded.');
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      for (const source of previousSourcesRef.current) {
        revokeIfBlob(source.url);
      }
      revokeIfBlob(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    const previousSources = previousSourcesRef.current;
    const currentUrls = new Set(sources.map((source) => source.url));

    for (const source of previousSources) {
      if (!currentUrls.has(source.url)) {
        revokeIfBlob(source.url);
      }
    }

    previousSourcesRef.current = sources;
  }, [sources]);

  const selectedSource = useMemo(() => sources.find((source) => source.id === selectedSourceId) ?? null, [selectedSourceId, sources]);
  const currentFrontRect = frontRect && frontRect.sourceId === selectedSourceId ? frontRect : null;
  const currentBackRect = backRect && backRect.sourceId === selectedSourceId ? backRect : null;
  const canRender = useMemo(() => Boolean(frontCrop && backCrop), [frontCrop, backCrop]);

  const syncEditorSize = useCallback(() => {
    const image = editorImageRef.current;
    if (!image) {
      return;
    }

    const width = image.clientWidth;
    const height = image.clientHeight;
    if (width && height) {
      setEditorSize({ width, height });
    }
  }, []);

  useEffect(() => {
    syncEditorSize();
    window.addEventListener('resize', syncEditorSize);
    return () => window.removeEventListener('resize', syncEditorSize);
  }, [syncEditorSize]);

  const ensureRectForSide = useCallback(
    (side: CropSide) => {
      if (!selectedSourceId || !editorSize.width || !editorSize.height) {
        return;
      }

      const nextRect = createDefaultRect(selectedSourceId, editorSize);
      if (side === 'front') {
        setFrontRect((current) => (current && current.sourceId === selectedSourceId ? current : nextRect));
      } else {
        setBackRect((current) => (current && current.sourceId === selectedSourceId ? current : nextRect));
      }
    },
    [editorSize, selectedSourceId],
  );

  useEffect(() => {
    if (selectedSourceId && editorSize.width && editorSize.height) {
      ensureRectForSide(activeRect);
    }
  }, [activeRect, editorSize, ensureRectForSide, selectedSourceId]);

  const handlePdfUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0] ?? null;
    setPdfFile(nextFile);
    setWarningMessage(null);

    if (!nextFile) {
      return;
    }

    if (!nextFile.type.includes('pdf') && !nextFile.name.toLowerCase().endsWith('.pdf')) {
      setWarningMessage('Please choose a PDF file for the PDF workflow, or use the image fallback inputs below.');
      return;
    }

    setInfoMessage('PDF selected. Enter the Aadhaar e-PDF password if your file is protected, then render the pages.');
  };

  const handleImageUpload = (event: ChangeEvent<HTMLInputElement>, side: CropSide) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) {
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    const sourceId = `image-${side}-${Date.now()}`;

    setSources((previous) => [
      ...previous.filter((source) => !(source.origin === 'image' && source.label === `${side === 'front' ? 'Front' : 'Back'} upload`)),
      {
        id: sourceId,
        label: `${side === 'front' ? 'Front' : 'Back'} upload`,
        url: objectUrl,
        origin: 'image',
      },
    ]);
    setSelectedSourceId(sourceId);
    setActiveRect(side);
    setActiveTab('crop');
    setWarningMessage(null);
    setInfoMessage('Image uploaded. Adjust the crop boxes in the center workspace.');
  };

  const handleRenderPdf = async () => {
    if (!pdfFile) {
      setWarningMessage('Upload a PDF first to render the available pages.');
      return;
    }

    setIsRenderingPdf(true);
    setWarningMessage(null);

    try {
      const pdfjsLib = await loadPdfJs();
      const fileData = new Uint8Array(await pdfFile.arrayBuffer());
      const loadingTask = pdfjsLib.getDocument({
        data: fileData,
        password: pdfPassword.trim() || undefined,
      });
      const pdf = await loadingTask.promise;
      const pdfSources: SourceItem[] = [];

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const pageUrl = await renderPdfPageToDataUrl(pdf, pageNumber);
        pdfSources.push({
          id: `pdf-page-${pageNumber}-${Date.now()}`,
          label: `PDF Page ${pageNumber}`,
          url: pageUrl,
          origin: 'pdf',
        });
      }

      setSources((previous) => [...previous.filter((source) => source.origin !== 'pdf'), ...pdfSources]);
      setSelectedSourceId(pdfSources[0]?.id ?? null);
      setActiveTab('crop');
      setInfoMessage('PDF pages rendered. Click a page thumbnail, adjust the crop boxes, then set Front and Back.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to open the PDF file.';
      setWarningMessage(`PDF could not be rendered. ${message}`);
    } finally {
      setIsRenderingPdf(false);
    }
  };

  const resetCurrentPageRects = () => {
    if (!selectedSourceId || !editorSize.width || !editorSize.height) {
      return;
    }

    const nextRect = createDefaultRect(selectedSourceId, editorSize);
    setFrontRect((current) => (current?.sourceId === selectedSourceId ? nextRect : current));
    setBackRect((current) => (current?.sourceId === selectedSourceId ? nextRect : current));
  };

  const fitActiveRect = () => {
    ensureRectForSide(activeRect);
    if (!selectedSourceId || !editorSize.width || !editorSize.height) {
      return;
    }

    const nextRect = createDefaultRect(selectedSourceId, editorSize);
    if (activeRect === 'front') {
      setFrontRect(nextRect);
    } else {
      setBackRect(nextRect);
    }
  };

  const getPointerPoint = (event: PointerEvent<HTMLDivElement>) => {
    const container = editorOverlayRef.current?.getBoundingClientRect() ?? event.currentTarget.getBoundingClientRect();
    return {
      x: event.clientX - container.left,
      y: event.clientY - container.top,
    };
  };

  const updateActiveRect = (nextRect: PixelRect) => {
    if (!selectedSourceId || !editorSize.width || !editorSize.height) {
      return;
    }

    const normalized = { sourceId: selectedSourceId, ...pixelToNormalized(nextRect, editorSize) };
    if (activeRect === 'front') {
      setFrontRect(normalized);
    } else {
      setBackRect(normalized);
    }
  };

  const getActivePixelRect = useCallback((): PixelRect | null => {
    const normalized = activeRect === 'front' ? currentFrontRect : currentBackRect;
    if (!normalized || !editorSize.width || !editorSize.height) {
      return null;
    }
    return normalizedToPixel(normalized, editorSize);
  }, [activeRect, currentBackRect, currentFrontRect, editorSize]);

  const applyMove = (rect: PixelRect, pointX: number, pointY: number, dragState: Extract<DragState, { mode: 'move' }>) => {
    const deltaX = pointX - dragState.startX;
    const deltaY = pointY - dragState.startY;
    const nextX = clamp(dragState.startRect.x + deltaX, 0, editorSize.width - dragState.startRect.width);
    const nextY = clamp(dragState.startRect.y + deltaY, 0, editorSize.height - dragState.startRect.height);
    return {
      ...rect,
      x: nextX,
      y: nextY,
    };
  };

  const applyResize = (rect: PixelRect, pointX: number, pointY: number, handle: HandleName) => {
    let left = rect.x;
    let top = rect.y;
    let right = rect.x + rect.width;
    let bottom = rect.y + rect.height;

    if (handle.includes('w')) left = clamp(pointX, 0, right - MIN_CROP_WIDTH);
    if (handle.includes('e')) right = clamp(pointX, left + MIN_CROP_WIDTH, editorSize.width);
    if (handle.includes('n')) top = clamp(pointY, 0, bottom - MIN_CROP_WIDTH / CARD_RATIO);
    if (handle.includes('s')) bottom = clamp(pointY, top + MIN_CROP_WIDTH / CARD_RATIO, editorSize.height);

    let width = right - left;
    let height = bottom - top;

    if (lockRatio) {
      if (handle === 'n' || handle === 's') {
        height = bottom - top;
        width = Math.max(MIN_CROP_WIDTH, height * CARD_RATIO);
        const centerX = rect.x + rect.width / 2;
        left = clamp(centerX - width / 2, 0, editorSize.width - width);
        right = left + width;
      } else {
        width = right - left;
        height = Math.max(MIN_CROP_WIDTH / CARD_RATIO, width / CARD_RATIO);
        if (handle.includes('n')) {
          top = bottom - height;
        } else if (handle.includes('s')) {
          bottom = top + height;
        } else {
          const centerY = rect.y + rect.height / 2;
          top = clamp(centerY - height / 2, 0, editorSize.height - height);
          bottom = top + height;
        }
      }

      width = right - left;
      height = bottom - top;

      if (bottom > editorSize.height) {
        bottom = editorSize.height;
        top = bottom - height;
      }
      if (right > editorSize.width) {
        right = editorSize.width;
        left = right - width;
      }
      if (top < 0) {
        top = 0;
        bottom = height;
      }
      if (left < 0) {
        left = 0;
        right = width;
      }
    }

    return {
      x: clamp(left, 0, editorSize.width - Math.max(width, MIN_CROP_WIDTH)),
      y: clamp(top, 0, editorSize.height - Math.max(height, MIN_CROP_WIDTH / CARD_RATIO)),
      width: Math.max(width, MIN_CROP_WIDTH),
      height: Math.max(height, lockRatio ? MIN_CROP_WIDTH / CARD_RATIO : 60),
    };
  };

  const handleEditorPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const activePixelRect = getActivePixelRect();
    if (!activePixelRect) {
      return;
    }

    event.preventDefault();
    const point = getPointerPoint(event);
    const handle = hitTestHandle(point.x, point.y, activePixelRect);

    if (handle) {
      dragStateRef.current = { mode: 'resize', handle, startRect: activePixelRect, startX: point.x, startY: point.y };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    if (pointInsideRect(point.x, point.y, activePixelRect)) {
      dragStateRef.current = {
        mode: 'move',
        startRect: activePixelRect,
        startX: point.x,
        startY: point.y,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const handleEditorPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState) {
      return;
    }

    event.preventDefault();
    // During pointer-capture drags, rely on the rect as it was at drag start.
    // This avoids "stuck" drag when React state updates lag behind pointer events.
    const activePixelRect = dragState.startRect;
    const point = getPointerPoint(event);
    const nextRect =
      dragState.mode === 'move'
        ? applyMove(activePixelRect, point.x, point.y, dragState)
        : applyResize(activePixelRect, point.x, point.y, dragState.handle);

    updateActiveRect(nextRect);
  };

  const handleEditorPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragStateRef.current = null;
  };

  const cropDimensionsLabel = useMemo(() => {
    const rect = getActivePixelRect();
    const image = editorImageRef.current;
    if (!rect || !image || !editorSize.width || !editorSize.height) {
      return 'Not set';
    }

    const widthPx = Math.round((rect.width / editorSize.width) * image.naturalWidth);
    const heightPx = Math.round((rect.height / editorSize.height) * image.naturalHeight);
    return `${widthPx} x ${heightPx} px`;
  }, [editorSize, getActivePixelRect]);

  const cropSourceToDataUrl = async (rect: CropRectState) => {
    const source = sources.find((item) => item.id === rect.sourceId);
    if (!source) {
      return null;
    }

    const image = await loadImage(source.url);
    const cropX = Math.round(rect.x * image.naturalWidth);
    const cropY = Math.round(rect.y * image.naturalHeight);
    const cropWidth = Math.max(1, Math.round(rect.width * image.naturalWidth));
    const cropHeight = Math.max(1, Math.round(rect.height * image.naturalHeight));

    const canvas = document.createElement('canvas');
    canvas.width = cropWidth;
    canvas.height = cropHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }

    ctx.drawImage(image, cropX, cropY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
    return canvas.toDataURL('image/png');
  };

  const handleSetFront = async () => {
    if (!currentFrontRect) {
      return;
    }

    const url = await cropSourceToDataUrl(currentFrontRect);
    if (!url) {
      return;
    }

    setFrontCrop({
      sourceId: currentFrontRect.sourceId,
      label: `${selectedSource?.label ?? 'Selected source'} (Front)`,
      url,
    });
    setActiveRect('back');
    ensureRectForSide('back');
    setInfoMessage('Front crop updated. Now position the Back crop.');
  };

  const handleSetBack = async () => {
    if (!currentBackRect) {
      return;
    }

    const url = await cropSourceToDataUrl(currentBackRect);
    if (!url) {
      return;
    }

    setBackCrop({
      sourceId: currentBackRect.sourceId,
      label: `${selectedSource?.label ?? 'Selected source'} (Back)`,
      url,
    });
    setInfoMessage('Back crop updated. Review the result in the Preview tab.');
  };

  useEffect(() => {
    if (!canRender || !previewCanvasRef.current || !frontCrop?.url || !backCrop?.url) {
      setPreviewUrl((previous) => {
        revokeIfBlob(previous);
        return null;
      });
      return;
    }

    Promise.all([loadImage(frontCrop.url), loadImage(backCrop.url)]).then(([frontImage, backImage]) => {
      const canvas = previewCanvasRef.current;
      if (!canvas) {
        return;
      }

      if (layout === 'photo-4x6') {
        canvas.width = 1800;
        canvas.height = 1200;
      } else if (layout === 'a4') {
        canvas.width = 2480;
        canvas.height = 3508;
      } else {
        canvas.width = 1200;
        canvas.height = 760;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const headerHeight = layout === 'a4' ? 220 : 120;
      const margin = layout === 'a4' ? 120 : 80;
      const gap = layout === 'pvc' ? 36 : layout === 'photo-4x6' ? 60 : 100;
      const panelY = headerHeight + 20;

      const maxPanelWidth = (canvas.width - margin * 2 - gap) / 2;
      const maxPanelHeight = canvas.height - panelY - margin;
      let panelWidth = maxPanelWidth;
      let panelHeight = panelWidth / CARD_RATIO;

      if (panelHeight > maxPanelHeight) {
        panelHeight = maxPanelHeight;
        panelWidth = panelHeight * CARD_RATIO;
      }

      const leftX = margin + (maxPanelWidth - panelWidth) / 2;
      const rightX = margin + maxPanelWidth + gap + (maxPanelWidth - panelWidth) / 2;

      ctx.fillStyle = '#0f172a';
      ctx.font = layout === 'a4' ? 'bold 64px Segoe UI' : 'bold 48px Segoe UI';
      ctx.fillText(`${getCardTypeLabel(cardType)} Print Layout`, margin, layout === 'a4' ? 92 : 72);
      ctx.fillStyle = '#475569';
      ctx.font = layout === 'a4' ? '34px Segoe UI' : '26px Segoe UI';
      ctx.fillText(getLayoutLabel(layout), margin, layout === 'a4' ? 144 : 106);

      const panels = [
        { label: 'Front', image: frontImage, x: leftX },
        { label: 'Back', image: backImage, x: rightX },
      ];

      for (const panel of panels) {
        ctx.fillStyle = '#eff6ff';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 4;
        ctx.fillRect(panel.x, panelY, panelWidth, panelHeight);
        ctx.strokeRect(panel.x, panelY, panelWidth, panelHeight);
        ctx.fillStyle = '#1e3a8a';
        ctx.font = layout === 'a4' ? 'bold 42px Segoe UI' : 'bold 32px Segoe UI';
        ctx.fillText(panel.label, panel.x + 24, panelY - 18);
        drawContainImage(ctx, panel.image, panel.x + 24, panelY + 24, panelWidth - 48, panelHeight - 48);
      }

      canvas.toBlob((blob) => {
        if (!blob) {
          return;
        }

        setPreviewUrl((previous) => {
          revokeIfBlob(previous);
          return URL.createObjectURL(blob);
        });
      }, 'image/png');
    });
  }, [backCrop?.url, canRender, cardType, frontCrop?.url, layout]);

  const handlePrint = () => {
    if (!previewUrl) {
      return;
    }

    const printWindow = window.open('', '_blank', 'width=1200,height=900');
    if (!printWindow) {
      return;
    }

    printWindow.document.write(`
      <html>
        <head><title>${getCardTypeLabel(cardType)} Print Layout</title></head>
        <body style="margin:0;display:flex;justify-content:center;background:#e2e8f0;">
          <img src="${previewUrl}" style="max-width:100%;height:auto;" onload="window.print();window.close();" />
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const renderRectOverlay = (side: CropSide, rectState: CropRectState | null, colorClasses: string, label: string) => {
    if (!rectState || rectState.sourceId !== selectedSourceId || !editorSize.width || !editorSize.height) {
      return null;
    }

    const rect = normalizedToPixel(rectState, editorSize);
    const isActive = activeRect === side;
    const handleRects = getHandleRects(rect);

    return (
      <div
        className={`pointer-events-none absolute border-[3px] ${colorClasses} ${isActive ? 'shadow-[0_0_0_9999px_rgba(15,23,42,0.22)]' : 'opacity-90'}`}
        style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
      >
        <span className={`absolute -left-[3px] -top-8 rounded-md px-2 py-1 text-xs font-semibold text-white ${side === 'front' ? 'bg-emerald-600' : 'bg-sky-600'}`}>
          {label}
        </span>
        {isActive
          ? handleRects.map((handle) => (
              <span
                key={handle.name}
                className="absolute rounded-sm border border-slate-200 bg-white"
                style={{ left: handle.x - rect.x, top: handle.y - rect.y, width: HANDLE_SIZE, height: HANDLE_SIZE }}
              />
            ))
          : null}
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap gap-3">
            {[
              { key: 'upload', label: 'Upload' },
              { key: 'crop', label: 'Crop' },
              { key: 'preview', label: 'Preview' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as ToolTab)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  activeTab === tab.key ? 'bg-sky-600 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'upload' ? (
        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">1. Upload Source</p>
          <h4 className="mt-2 text-lg font-semibold text-slate-900">Source Files</h4>
          <p className="mt-2 text-sm text-slate-600">Upload Aadhaar or card PDF pages first. You can also use front/back images as fallback.</p>

          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">PDF Upload</p>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handlePdfUpload}
                className="mt-3 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-600 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
              />
              <label className="mt-3 block">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Optional PDF Password</span>
                <input
                  type="password"
                  value={pdfPassword}
                  onChange={(event) => setPdfPassword(event.target.value)}
                  placeholder="Enter ePDF password if required"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                />
              </label>
              <button
                type="button"
                onClick={handleRenderPdf}
                disabled={!pdfFile || isRenderingPdf}
                className="mt-3 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isRenderingPdf ? 'Rendering PDF Pages...' : 'Render PDF Pages'}
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Fallback Images</p>
              <div className="mt-3 grid gap-3">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Front Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => handleImageUpload(event, 'front')}
                    className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-600 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Back Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => handleImageUpload(event, 'back')}
                    className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-600 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
              All processing happens in your browser. Files are not uploaded.
            </div>

            {infoMessage ? <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-3 text-sm text-sky-800">{infoMessage}</div> : null}
            {warningMessage ? <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-3 text-sm text-amber-800">{warningMessage}</div> : null}
          </div>
        </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Page Thumbnails</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {sources.length ? (
              sources.map((source) => (
                <button
                  key={source.id}
                  type="button"
                  onClick={() => setSelectedSourceId(source.id)}
                  className={`rounded-2xl border p-3 text-left transition ${
                    selectedSourceId === source.id
                      ? 'border-sky-300 bg-sky-50 shadow-sm'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={source.url} alt={source.label} className="h-28 w-full object-contain bg-slate-50" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-900">{source.label}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.14em] text-slate-500">{source.origin === 'pdf' ? 'Rendered Page' : 'Uploaded Image'}</p>
                </button>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-sm text-slate-500">
                Render PDF pages or upload fallback images to populate source thumbnails.
              </div>
            )}
          </div>
          </div>
        </section>
        ) : null}

        {activeTab === 'crop' ? (
      <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">2. Crop Front & Back</p>
        <div className="mt-2 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]">
          <div>
            <h4 className="text-xl font-semibold text-slate-900">Large Crop Workspace</h4>
            <p className="mt-2 text-sm text-slate-600">Drag box to move. Drag corners or edges to resize. Then click Set Front or Set Back.</p>
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap justify-start gap-2 lg:justify-end">
              <button
                type="button"
                onClick={() => {
                  setActiveRect('front');
                  ensureRectForSide('front');
                }}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  activeRect === 'front' ? 'bg-emerald-600 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Front Crop
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveRect('back');
                  ensureRectForSide('back');
                }}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  activeRect === 'back' ? 'bg-sky-600 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Back Crop
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Page Thumbnails</p>
              <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                {sources.length ? (
                  sources.map((source) => (
                    <button
                      key={source.id}
                      type="button"
                      onClick={() => setSelectedSourceId(source.id)}
                      className={`min-w-[7.5rem] rounded-2xl border p-2 text-left transition ${
                        selectedSourceId === source.id ? 'border-sky-300 bg-sky-50 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={source.url} alt={source.label} className="h-16 w-full object-contain bg-slate-50" />
                      </div>
                      <p className="mt-2 truncate text-xs font-semibold text-slate-900">{source.label}</p>
                    </button>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-5 text-sm text-slate-500">
                    No pages yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveRect('front');
                ensureRectForSide('front');
              }}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeRect === 'front' ? 'bg-emerald-600 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Front Crop
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveRect('back');
                ensureRectForSide('back');
              }}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeRect === 'back' ? 'bg-sky-600 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Back Crop
            </button>
            <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
              <input
                type="checkbox"
                checked={lockRatio}
                onChange={(event) => setLockRatio(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              Lock 3:2 ratio
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="rounded-xl border border-slate-200 bg-white px-3 py-2">
              Crop size: <span className="font-semibold text-slate-900">{cropDimensionsLabel}</span>
            </span>
            <button
              type="button"
              onClick={fitActiveRect}
              disabled={!selectedSourceId}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Fit crop
            </button>
            <button
              type="button"
              onClick={resetCurrentPageRects}
              disabled={!selectedSourceId}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reset crop boxes
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSetFront}
              disabled={!currentFrontRect}
              className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Use selection as Front
            </button>
            <button
              type="button"
              onClick={handleSetBack}
              disabled={!currentBackRect}
              className="rounded-xl bg-sky-600 px-4 py-2 font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Use selection as Back
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-5">
          {selectedSource ? (
            <div className="flex min-h-[34rem] items-center justify-center overflow-auto rounded-xl border border-slate-200 bg-white p-4">
              <div className="relative inline-block touch-none select-none" style={{ touchAction: 'none' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={editorImageRef}
                  src={selectedSource.url}
                  alt={selectedSource.label}
                  onLoad={syncEditorSize}
                  className="pointer-events-none block max-h-[70vh] max-w-full select-none"
                  draggable={false}
                  style={{ touchAction: 'none' }}
                />
                <div
                  ref={editorOverlayRef}
                  className="absolute inset-0"
                  style={{ touchAction: 'none' }}
                  onPointerDown={handleEditorPointerDown}
                  onPointerMove={handleEditorPointerMove}
                  onPointerUp={handleEditorPointerUp}
                  onPointerCancel={handleEditorPointerUp}
                />
                {renderRectOverlay('front', currentFrontRect, 'border-emerald-500', 'Front')}
                {renderRectOverlay('back', currentBackRect, 'border-sky-500', 'Back')}
              </div>
            </div>
          ) : (
            <div className="flex min-h-[34rem] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center text-sm text-slate-500">
              Select a rendered page or uploaded image to start cropping.
            </div>
          )}
        </div>
      </section>
        ) : null}

        {activeTab === 'preview' ? (
      <section className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">3. Print Layout</p>
          <h4 className="mt-2 text-lg font-semibold text-slate-900">Output Preview</h4>

          <div className="mt-5 space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Front</p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${frontCrop ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {frontCrop ? 'Set' : 'Not set'}
                  </span>
                </div>
                <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {frontCrop ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={frontCrop.url} alt="Front crop preview" className="h-36 w-full object-contain bg-slate-50" />
                  ) : (
                    <div className="flex h-36 items-center justify-center text-sm text-slate-500">Front crop preview will appear here.</div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Back</p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${backCrop ? 'bg-sky-100 text-sky-700' : 'bg-slate-200 text-slate-600'}`}>
                    {backCrop ? 'Set' : 'Not set'}
                  </span>
                </div>
                <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {backCrop ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={backCrop.url} alt="Back crop preview" className="h-36 w-full object-contain bg-slate-50" />
                  ) : (
                    <div className="flex h-36 items-center justify-center text-sm text-slate-500">Back crop preview will appear here.</div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Card Type</span>
                <select value={cardType} onChange={(event) => setCardType(event.target.value as CardType)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                  <option value="aadhaar">Aadhaar</option>
                  <option value="pan">PAN</option>
                  <option value="eshram">E-Shram</option>
                  <option value="voter">Voter</option>
                  <option value="ayushman">Ayushman</option>
                  <option value="custom">Custom card</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Print Layout</span>
                <select value={layout} onChange={(event) => setLayout(event.target.value as PrintLayout)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                  <option value="photo-4x6">4x6 Photo Paper</option>
                  <option value="a4">A4 Sheet</option>
                  <option value="pvc">PVC Card Size</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Printable Sheet</p>
              <p className="mt-2 text-sm text-slate-600">
                {previewUrl ? `${getLayoutLabel(layout)} preview is ready.` : 'The final printable sheet will appear after both front and back are set.'}
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5">
            {previewUrl ? (
              <div className="mx-auto max-w-[30rem] rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt={`${getCardTypeLabel(cardType)} printable layout preview`} className="w-full rounded-xl border border-slate-200 bg-white" />
              </div>
            ) : (
              <div className="flex min-h-[20rem] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center text-sm text-slate-500">
                Final printable preview will appear here after both crop previews are ready.
              </div>
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={!previewUrl || !canRender}
              className="rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Print
            </button>
            <a
              href={previewUrl ?? undefined}
              download={`${cardType}-${layout}-layout.png`}
              className={`flex items-center justify-center rounded-xl border px-4 py-3 text-sm font-semibold transition ${previewUrl && canRender ? 'border-slate-200 text-slate-700 hover:bg-slate-50' : 'pointer-events-none border-slate-200 text-slate-400'}`}
            >
              Download PNG
            </a>
          </div>
        </div>

        <canvas ref={previewCanvasRef} className="hidden" />
      </section>
        ) : null}
      </div>
    </div>
  );
}
