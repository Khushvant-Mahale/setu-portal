'use client';

import { ChangeEvent, useEffect, useState } from 'react';
import { FileImage, FileText, Download, ShieldCheck, RefreshCw, Layers, ArrowUp, ArrowDown, Trash2, CheckCircle2, Archive } from 'lucide-react';
import JSZip from 'jszip';

type ConvertMode = 'image-to-pdf' | 'pdf-to-image';

type ImageItem = {
  id: string;
  file: File;
  name: string;
  size: number;
  previewUrl: string;
};

type ExtractedPageImage = {
  pageNum: number;
  dataUrl: string;
  width: number;
  height: number;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// 100% Spec-Compliant PDF 1.4 Binary Builder
function createPdfFromImages(pageJpegs: Array<{ dataUrl: string; width: number; height: number }>): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];

  function addString(str: string) {
    chunks.push(encoder.encode(str));
  }

  function addBytes(bytes: Uint8Array) {
    chunks.push(bytes);
  }

  function getCurrentOffset(): number {
    return chunks.reduce((acc, chunk) => acc + chunk.byteLength, 0);
  }

  addString('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  const xrefOffsets: number[] = [];
  xrefOffsets[1] = getCurrentOffset();
  addString('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  const totalPages = pageJpegs.length;
  const pageObjNumbers: number[] = [];
  let nextObjNum = 3;

  for (let i = 0; i < totalPages; i++) {
    pageObjNumbers.push(nextObjNum);
    nextObjNum += 3;
  }

  xrefOffsets[2] = getCurrentOffset();
  addString(`2 0 obj\n<< /Type /Pages /Kids [${pageObjNumbers.map((n) => `${n} 0 R`).join(' ')}] /Count ${totalPages} >>\nendobj\n`);

  let currentObjNum = 3;
  for (let i = 0; i < totalPages; i++) {
    const page = pageJpegs[i];
    const base64Data = page.dataUrl.split(',')[1];
    const binaryStr = atob(base64Data);
    const imgBytes = new Uint8Array(binaryStr.length);
    for (let j = 0; j < binaryStr.length; j++) {
      imgBytes[j] = binaryStr.charCodeAt(j);
    }

    const pageObjNum = currentObjNum;
    const imgObjNum = currentObjNum + 1;
    const contentObjNum = currentObjNum + 2;
    currentObjNum += 3;

    xrefOffsets[imgObjNum] = getCurrentOffset();
    addString(`${imgObjNum} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
    addBytes(imgBytes);
    addString('\nendstream\nendobj\n');

    const streamContent = `q ${page.width} 0 0 ${page.height} 0 0 cm /Img${imgObjNum} Do Q\n`;
    const streamLen = encoder.encode(streamContent).byteLength;
    xrefOffsets[contentObjNum] = getCurrentOffset();
    addString(`${contentObjNum} 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamContent}endstream\nendobj\n`);

    xrefOffsets[pageObjNum] = getCurrentOffset();
    addString(`${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width} ${page.height}] /Resources << /XObject << /Img${imgObjNum} ${imgObjNum} 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`);
  }

  const startXref = getCurrentOffset();
  const maxObj = currentObjNum;
  addString(`xref\n0 ${maxObj}\n0000000000 65535 f \n`);
  for (let i = 1; i < maxObj; i++) {
    const off = xrefOffsets[i] || 0;
    const offStr = String(off).padStart(10, '0');
    addString(`${offStr} 00000 n \n`);
  }

  addString(`trailer\n<< /Size ${maxObj} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`);

  return new Blob(chunks as unknown as BlobPart[], { type: 'application/pdf' });
}

export function PdfImageConvertTool() {
  const [mode, setMode] = useState<ConvertMode>('image-to-pdf');
  const [images, setImages] = useState<ImageItem[]>([]);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [pdfResultUrl, setPdfResultUrl] = useState<string | null>(null);
  const [extractedImages, setExtractedImages] = useState<ExtractedPageImage[]>([]);
  const [isZipping, setIsZipping] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as Record<string, unknown>;
    if (win.pdfjsLib) return;

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      const pdfjs = (window as unknown as Record<string, unknown>).pdfjsLib as { GlobalWorkerOptions: { workerSrc: string } };
      if (pdfjs) {
        pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }
    };
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    return () => {
      if (pdfResultUrl) {
        URL.revokeObjectURL(pdfResultUrl);
      }
      images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
  }, [images, pdfResultUrl]);

  const handleImageSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;

    const newItems: ImageItem[] = selected.map((f, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random()}`,
      file: f,
      name: f.name,
      size: f.size,
      previewUrl: URL.createObjectURL(f),
    }));

    setImages((prev) => [...prev, ...newItems]);
    if (pdfResultUrl) {
      URL.revokeObjectURL(pdfResultUrl);
      setPdfResultUrl(null);
    }
  };

  const handlePdfSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    if (!selected) return;
    setPdfFile(selected);
    setExtractedImages([]);
  };

  const moveImage = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const updated = [...images];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setImages(updated);
  };

  const removeImage = (index: number) => {
    const item = images[index];
    if (item) URL.revokeObjectURL(item.previewUrl);
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const convertImagesToPdf = async () => {
    if (images.length === 0) return;
    setIsProcessing(true);
    setProcessingStatus('Converting images to PDF pages...');

    try {
      const pageJpegs: Array<{ dataUrl: string; width: number; height: number }> = [];

      for (let i = 0; i < images.length; i++) {
        const item = images[i];
        setProcessingStatus(`Rendering page ${i + 1} of ${images.length} (${item.name})...`);
        const img = new Image();
        img.src = item.previewUrl;
        await img.decode();

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
          pageJpegs.push({ dataUrl, width: canvas.width, height: canvas.height });
        }
      }

      if (pageJpegs.length > 0) {
        setProcessingStatus('Assembling final PDF document...');
        const outputBlob = createPdfFromImages(pageJpegs);
        const url = URL.createObjectURL(outputBlob);
        setPdfResultUrl(url);
      }
    } catch (err) {
      console.error('Image to PDF failed', err);
    } finally {
      setIsProcessing(false);
      setProcessingStatus('');
    }
  };

  const convertPdfToImages = async () => {
    if (!pdfFile) return;
    setIsProcessing(true);
    setProcessingStatus('Reading PDF document...');

    try {
      const arrayBuffer = await pdfFile.arrayBuffer();
      const win = window as unknown as Record<string, unknown>;
      const pdfjsLib = win.pdfjsLib as {
        getDocument: (params: { data: ArrayBuffer }) => {
          promise: Promise<{
            numPages: number;
            getPage: (pageNum: number) => Promise<{
              getViewport: (params: { scale: number }) => { width: number; height: number };
              render: (params: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> };
            }>;
          }>;
        };
      };

      if (pdfjsLib) {
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdfDocument = await loadingTask.promise;
        const totalPages = pdfDocument.numPages;
        const extracted: ExtractedPageImage[] = [];

        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
          setProcessingStatus(`Extracting high-res image for page ${pageNum} of ${totalPages}...`);
          const page = await pdfDocument.getPage(pageNum);
          const viewport = page.getViewport({ scale: 2.0 });

          const canvas = document.createElement('canvas');
          const width = Math.round(viewport.width);
          const height = Math.round(viewport.height);
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, height);
            await page.render({ canvasContext: ctx, viewport }).promise;
            const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
            extracted.push({ pageNum, dataUrl, width, height });
          }
        }
        setExtractedImages(extracted);
      }
    } catch (err) {
      console.error('PDF to Image failed', err);
    } finally {
      setIsProcessing(false);
      setProcessingStatus('');
    }
  };

  const downloadAllZip = async () => {
    if (extractedImages.length === 0) return;
    setIsZipping(true);

    try {
      const zip = new JSZip();
      const folderName = pdfFile ? pdfFile.name.replace(/\.[^/.]+$/, '') : 'extracted-pages';
      const imgFolder = zip.folder(folderName) || zip;

      for (const img of extractedImages) {
        const base64Data = img.dataUrl.split(',')[1];
        imgFolder.file(`page-${img.pageNum}.jpg`, base64Data, { base64: true });
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${folderName}-all-pages.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('ZIP packaging failed', err);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h4 className="text-lg font-semibold text-slate-900">Document Converter Suite</h4>
          <p className="mt-0.5 text-sm text-slate-600">Switch between Image-to-PDF compilation and PDF page image extraction.</p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode('image-to-pdf')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              mode === 'image-to-pdf' ? 'bg-[#0b3b82] text-white shadow-sm' : 'text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileImage className="h-4 w-4" />
            <span>Image(s) ➔ PDF</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('pdf-to-image')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              mode === 'pdf-to-image' ? 'bg-[#0b3b82] text-white shadow-sm' : 'text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>PDF ➔ Image(s)</span>
          </button>
        </div>
      </div>

      {mode === 'image-to-pdf' ? (
        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
            <div>
              <h4 className="text-lg font-semibold text-slate-900">Images to PDF Compiler</h4>
              <p className="mt-1 text-sm text-slate-600">Upload multiple photo scans and arrange them into a clean, combined PDF document.</p>
            </div>

            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-700">Select Image Scans</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="mt-2 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#0b3b82] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#0d4a9b]"
                />
              </label>

              {images.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <span>Page Order ({images.length} Images)</span>
                    <button type="button" onClick={() => setImages([])} className="text-red-600 hover:underline">
                      Clear All
                    </button>
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                    {images.map((imgItem, idx) => (
                      <div key={imgItem.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs">
                        <div className="flex items-center gap-3 truncate max-w-[60%]">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0b3b82] font-bold text-white">
                            {idx + 1}
                          </span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={imgItem.previewUrl} alt={imgItem.name} className="h-10 w-10 rounded-lg object-cover border border-slate-300" />
                          <div className="truncate">
                            <p className="font-semibold text-slate-900 truncate">{imgItem.name}</p>
                            <p className="text-slate-500 font-mono">{formatBytes(imgItem.size)}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 'up')}
                            disabled={idx === 0}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 'down')}
                            disabled={idx === images.length - 1}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-500">
                  Select image files above to build your PDF page sequence.
                </div>
              )}

              <button
                type="button"
                onClick={() => void convertImagesToPdf()}
                disabled={images.length === 0 || isProcessing}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0b3b82] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0d4a9b] transition disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>{processingStatus || 'Converting...'}</span>
                  </>
                ) : (
                  <>
                    <FileText className="h-4 w-4 text-amber-300" />
                    Convert Images to PDF
                  </>
                )}
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
            <div>
              <h4 className="text-lg font-semibold text-slate-900">Generated PDF Outcome</h4>
              <p className="mt-1 text-sm text-slate-600">Download your compiled PDF document.</p>

              {pdfResultUrl ? (
                <div className="mt-6 space-y-4">
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    <span>Successfully generated {images.length}-page PDF document!</span>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-3">
                    <FileText className="h-10 w-10 text-[#0b3b82] shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">converted-document.pdf</p>
                      <p className="text-xs text-slate-500">Contains {images.length} full-resolution image pages</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-12 flex flex-col items-center justify-center text-center p-8 rounded-2xl border border-dashed border-slate-200 bg-slate-50">
                  <FileText className="h-12 w-12 text-slate-300 mb-2" />
                  <p className="text-sm font-medium text-slate-600">No PDF Compiled Yet</p>
                  <p className="text-xs text-slate-400 mt-1">Select images on the left and click &quot;Convert Images to PDF&quot;.</p>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>100% Browser Local Conversion</span>
              </div>

              {pdfResultUrl && (
                <a
                  href={pdfResultUrl}
                  download="converted-document.pdf"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </a>
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
            <div>
              <h4 className="text-lg font-semibold text-slate-900">PDF to Image Extractor</h4>
              <p className="mt-1 text-sm text-slate-600">Upload a PDF document to extract every page as a high-resolution JPEG image.</p>
            </div>

            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-700">Select PDF File</span>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handlePdfSelect}
                  className="mt-2 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#0b3b82] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#0d4a9b]"
                />
              </label>

              {pdfFile && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3 truncate">
                    <FileText className="h-6 w-6 text-[#0b3b82] shrink-0" />
                    <div className="truncate">
                      <p className="font-semibold text-slate-900 truncate">{pdfFile.name}</p>
                      <p className="text-slate-500 font-mono">{formatBytes(pdfFile.size)}</p>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => void convertPdfToImages()}
                disabled={!pdfFile || isProcessing}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0b3b82] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0d4a9b] transition disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>{processingStatus || 'Extracting...'}</span>
                  </>
                ) : (
                  <>
                    <FileImage className="h-4 w-4 text-amber-300" />
                    Extract PDF Pages to Images
                  </>
                )}
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                <div>
                  <h4 className="text-lg font-semibold text-slate-900">Extracted Page Images</h4>
                  <p className="mt-0.5 text-sm text-slate-600">Download extracted standalone high-res images for each page.</p>
                </div>

                {extractedImages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void downloadAllZip()}
                    disabled={isZipping}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition disabled:opacity-50"
                  >
                    {isZipping ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        <span>Packing ZIP...</span>
                      </>
                    ) : (
                      <>
                        <Archive className="h-3.5 w-3.5" />
                        <span>Download All (ZIP)</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {extractedImages.length > 0 ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2 max-h-96 overflow-y-auto pr-1">
                  {extractedImages.map((img) => (
                    <div key={img.pageNum} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>Page {img.pageNum}</span>
                        <span className="text-[10px] text-slate-500 font-mono">{img.width}x{img.height}</span>
                      </div>
                      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white h-36 flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img.dataUrl} alt={`Page ${img.pageNum}`} className="h-full w-full object-contain" />
                      </div>
                      <a
                        href={img.dataUrl}
                        download={`page-${img.pageNum}.jpg`}
                        className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download Page {img.pageNum}</span>
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-12 flex flex-col items-center justify-center text-center p-8 rounded-2xl border border-dashed border-slate-200 bg-slate-50">
                  <Layers className="h-12 w-12 text-slate-300 mb-2" />
                  <p className="text-sm font-medium text-slate-600">No Pages Extracted Yet</p>
                  <p className="text-xs text-slate-400 mt-1">Select a PDF on the left and click &quot;Extract PDF Pages to Images&quot;.</p>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>100% Browser Local Extraction</span>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
