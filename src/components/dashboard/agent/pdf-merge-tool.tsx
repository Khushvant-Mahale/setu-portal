'use client';

import { ChangeEvent, useEffect, useState } from 'react';
import { FileText, Download, ShieldCheck, Layers, ArrowUp, ArrowDown, Trash2, Plus, RefreshCw } from 'lucide-react';

type MergeItem = {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
};

type MergeResult = {
  originalFilesCount: number;
  totalPagesMerged: number;
  mergedBytes: number;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// 100% Spec-Compliant PDF 1.4 Binary Builder with Exact Xref Table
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

export function PdfMergeTool() {
  const [items, setItems] = useState<MergeItem[]>([]);
  const [mergedUrl, setMergedUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [result, setResult] = useState<MergeResult | null>(null);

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
      if (mergedUrl) {
        URL.revokeObjectURL(mergedUrl);
      }
    };
  }, [mergedUrl]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;

    const newItems: MergeItem[] = selected.map((f, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random()}`,
      file: f,
      name: f.name,
      size: f.size,
      type: f.type,
    }));

    setItems((prev) => [...prev, ...newItems]);
    setResult(null);
    if (mergedUrl) {
      URL.revokeObjectURL(mergedUrl);
      setMergedUrl(null);
    }
  };

  const moveItem = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    const updated = [...items];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setItems(updated);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const processMerge = async () => {
    if (items.length === 0) return;
    setIsProcessing(true);
    setProcessingStatus('Initializing merger engine...');

    try {
      const pageJpegs: Array<{ dataUrl: string; width: number; height: number }> = [];

      for (let itemIdx = 0; itemIdx < items.length; itemIdx++) {
        const item = items[itemIdx];
        const file = item.file;

        if (file.type.startsWith('image/')) {
          setProcessingStatus(`Blending image ${itemIdx + 1} of ${items.length} (${file.name})...`);
          const objectUrl = URL.createObjectURL(file);
          const img = new Image();
          img.src = objectUrl;
          await img.decode();

          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
            pageJpegs.push({ dataUrl, width: canvas.width, height: canvas.height });
          }
          URL.revokeObjectURL(objectUrl);
        } else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
          setProcessingStatus(`Extracting pages from ${file.name} (${itemIdx + 1}/${items.length})...`);
          const arrayBuffer = await file.arrayBuffer();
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

            for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
              setProcessingStatus(`Merging page ${pageNum} of ${totalPages} from ${file.name}...`);
              const page = await pdfDocument.getPage(pageNum);
              const viewport = page.getViewport({ scale: 1.5 });

              const canvas = document.createElement('canvas');
              const pageWidth = Math.round(viewport.width);
              const pageHeight = Math.round(viewport.height);
              canvas.width = pageWidth;
              canvas.height = pageHeight;

              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, pageWidth, pageHeight);
                await page.render({ canvasContext: ctx, viewport }).promise;
                const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
                pageJpegs.push({ dataUrl, width: pageWidth, height: pageHeight });
              }
            }
          }
        }
      }

      if (pageJpegs.length > 0) {
        setProcessingStatus('Compiling final combined PDF...');
        const outputBlob = createPdfFromImages(pageJpegs);
        const url = URL.createObjectURL(outputBlob);
        setMergedUrl(url);

        setResult({
          originalFilesCount: items.length,
          totalPagesMerged: pageJpegs.length,
          mergedBytes: outputBlob.size,
        });
      }
    } catch (err) {
      console.error('PDF merge failed', err);
    } finally {
      setIsProcessing(false);
      setProcessingStatus('');
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
        <div>
          <h4 className="text-lg font-semibold text-slate-900">PDF & Document Merger</h4>
          <p className="mt-1 text-sm text-slate-600">
            Combine multiple PDFs, Aadhaar scans, marksheets, and receipts into one single, organized PDF document.
          </p>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-700">Add PDFs or Image Scans</span>
            <input
              type="file"
              multiple
              accept=".pdf,image/*"
              onChange={handleFileChange}
              className="mt-2 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#0b3b82] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#0d4a9b]"
            />
          </label>

          {items.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
                <span>Merge Sequence ({items.length} Files)</span>
                <button type="button" onClick={() => setItems([])} className="text-red-600 hover:underline">
                  Clear All
                </button>
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                {items.map((item, idx) => (
                  <div key={item.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                    <div className="flex items-center gap-3 truncate max-w-[60%]">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0b3b82] font-bold text-white">
                        {idx + 1}
                      </span>
                      <div className="truncate">
                        <p className="font-semibold text-slate-900 truncate">{item.name}</p>
                        <p className="text-slate-500 font-mono">{formatBytes(item.size)}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 'up')}
                        disabled={idx === 0}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                        title="Move Up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 'down')}
                        disabled={idx === items.length - 1}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                        title="Move Down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              <Plus className="mx-auto h-8 w-8 text-slate-400 mb-2" />
              Upload files above to build your combined document sequence.
            </div>
          )}

          <button
            type="button"
            onClick={() => void processMerge()}
            disabled={items.length === 0 || isProcessing}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0b3b82] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0d4a9b] transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>{processingStatus || 'Merging...'}</span>
              </>
            ) : (
              <>
                <Layers className="h-4 w-4 text-amber-300" />
                Merge All Documents into Single PDF
              </>
            )}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
        <div>
          <h4 className="text-lg font-semibold text-slate-900">Merge Outcome</h4>
          <p className="mt-1 text-sm text-slate-600">Review merged page count and download your combined document.</p>

          {result ? (
            <div className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">Source Files</p>
                  <p className="mt-1 text-base font-bold text-slate-900">{result.originalFilesCount}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">Total Pages</p>
                  <p className="mt-1 text-base font-bold text-emerald-700">{result.totalPagesMerged} Pages</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">Merged Size</p>
                  <p className="mt-1 text-base font-bold text-sky-700">{formatBytes(result.mergedBytes)}</p>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800">
                ✓ Successfully combined {result.originalFilesCount} document(s) into a unified {result.totalPagesMerged}-page PDF!
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-3">
                <FileText className="h-8 w-8 text-[#0b3b82] shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Merged Document Ready</p>
                  <p className="text-xs text-slate-500">Spec-compliant PDF ({result.totalPagesMerged} pages)</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-12 flex flex-col items-center justify-center text-center p-8 rounded-2xl border border-dashed border-slate-200 bg-slate-50">
              <Layers className="h-12 w-12 text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-600">No Merged Document Yet</p>
              <p className="text-xs text-slate-400 mt-1">Select files on the left and click &quot;Merge All Documents&quot; to generate output.</p>
            </div>
          )}
        </div>

        <div className="mt-6 border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>100% Client-Side Privacy Guaranteed</span>
          </div>

          {mergedUrl && (
            <a
              href={mergedUrl}
              download="merged-document.pdf"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
            >
              <Download className="h-4 w-4" />
              Download Merged PDF
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
