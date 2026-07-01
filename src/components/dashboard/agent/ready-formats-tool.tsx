'use client';

import React, { useState, useEffect } from 'react';
import { 
  Printer, 
  RotateCcw, 
  Copy, 
  Check, 
  Scale, 
  GraduationCap, 
  IndianRupee, 
  Home, 
  Info,
  Edit3,
  FileSignature,
  LayoutGrid,
  X,
  Lock
} from 'lucide-react';

type FormatField = {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date';
  placeholder?: string;
  defaultValue?: string;
};

type DocumentFormat = {
  id: string;
  title: string;
  description: string;
  header: string;
  templateText: string;
  fields: FormatField[];
  stampSpacing: number;
};

type OpenTab = {
  id: string; // matches format.id
  title: string;
  header: string;
  templateText: string;
  fields: FormatField[];
  values: Record<string, string>;
  text: string;
  stampSpacing: number;
};

type ReadyFormatsToolProps = {
  formats: DocumentFormat[];
};

const CARD_GRADIENTS = [
  'from-blue-600 via-indigo-600 to-violet-700 shadow-blue-500/10',
  'from-fuchsia-600 via-purple-650 to-indigo-700 shadow-purple-500/10',
  'from-emerald-600 via-teal-650 to-cyan-750 shadow-emerald-500/10',
  'from-amber-500 via-orange-600 to-red-650 shadow-orange-500/10',
  'from-rose-600 via-pink-650 to-purple-750 shadow-rose-500/10',
  'from-cyan-600 via-sky-650 to-blue-750 shadow-cyan-500/10'
];

const CARD_ICONS = [Scale, GraduationCap, IndianRupee, Home, FileSignature];

// Stable hash-based random gradient selection
const getFormatGradient = (id: string, index: number) => {
  if (!id) return CARD_GRADIENTS[index % CARD_GRADIENTS.length];
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  const idx = Math.abs(hash) % CARD_GRADIENTS.length;
  return CARD_GRADIENTS[idx];
};

// Stable hash-based random icon selection
const getFormatIcon = (id: string, index: number) => {
  if (!id) return CARD_ICONS[index % CARD_ICONS.length];
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  const idx = Math.abs(hash) % CARD_ICONS.length;
  return CARD_ICONS[idx];
};

// Helper to sanitize double newlines and trailing spaces
function sanitizeTextContent(text: string): string {
  if (!text) return '';
  return text.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

// Page splitting logic for A4 HTML documents using browser height measurements
export function paginateHtml(html: string, stampSpacingMm: number): string[] {
  if (typeof window === 'undefined') {
    return [html];
  }

  const BLOCK_TAGS = ['P','H1','H2','H3','H4','H5','H6','UL','OL','TABLE','BLOCKQUOTE','PRE','HR','FIGURE','IMG','DL'];

  function flattenBlocks(el: Element): Element[] {
    const result: Element[] = [];
    const ch = Array.from(el.children);
    for (const c of ch) {
      if (BLOCK_TAGS.includes(c.tagName)) {
        result.push(c);
      } else {
        const inner = flattenBlocks(c);
        if (inner.length > 0) result.push(...inner);
        else result.push(c);
      }
    }
    return result.length > 0 ? result : Array.from(el.children);
  }

  const container = document.createElement('div');
  container.style.cssText = "position:absolute;visibility:hidden;width:642px;font-family:'Times New Roman',Times,serif;font-size:13.5pt;line-height:1.6;text-align:justify;";
  document.body.appendChild(container);
  container.innerHTML = html;

  const children = flattenBlocks(container);
  if (children.length === 0) {
    document.body.removeChild(container);
    return [html];
  }

  const page1MaxPx = Math.max(150, Math.floor((258 - stampSpacingMm) * 3.779));
  const normalPageMaxPx = Math.floor(253 * 3.779);

  const pages: string[] = [];
  let currentPageElements: string[] = [];
  let currentPageMaxPx = page1MaxPx;

  const measureContainer = document.createElement('div');
  measureContainer.style.cssText = "position:absolute;visibility:hidden;width:642px;font-family:'Times New Roman',Times,serif;font-size:13.5pt;line-height:1.6;";
  document.body.appendChild(measureContainer);

  for (const child of children) {
    const clone = child.cloneNode(true) as HTMLElement;
    measureContainer.appendChild(clone);
    const currentHeight = measureContainer.offsetHeight;

    if (currentHeight > currentPageMaxPx && currentPageElements.length > 0) {
      pages.push(currentPageElements.join(''));
      currentPageElements = [child.outerHTML];
      measureContainer.innerHTML = '';
      measureContainer.appendChild(clone.cloneNode(true));
      currentPageMaxPx = normalPageMaxPx;
    } else {
      currentPageElements.push(child.outerHTML);
    }
  }

  if (currentPageElements.length > 0) {
    pages.push(currentPageElements.join(''));
  }

  document.body.removeChild(container);
  document.body.removeChild(measureContainer);
  return pages;
}

// Page splitting logic for A4 documents
export function paginateText(text: string, stampSpacing: number): string[] {
  if (text.trim().startsWith('<')) {
    return paginateHtml(text, stampSpacing);
  }
  const lines = text.split('\n');
  const pages: string[][] = [[]];
  
  // Total printable height = 297mm - 40mm (margins) = 257mm.
  // Average line height is about 7.62mm (font size 13.5pt, line-height 1.6).
  // Use 26 lines per page to prevent overflow and large bottom gaps.
  const page1MaxLines = Math.max(5, Math.floor((257 - stampSpacing - 20) / 7.62));
  const normalPageMaxLines = 26;

  let currentPageMax = page1MaxLines;
  let currentLineCount = 0;
  let pageIdx = 0;

  for (const line of lines) {
    // Wrap estimation: A4 fits roughly 85 characters per line
    const wraps = Math.max(1, Math.ceil(line.length / 85));
    const linesNeeded = wraps;

    if (currentLineCount + linesNeeded > currentPageMax) {
      pages.push([]);
      pageIdx++;
      currentPageMax = normalPageMaxLines;
      currentLineCount = 0;
    }

    pages[pageIdx].push(line);
    currentLineCount += linesNeeded + (line.trim() === '' ? 0.5 : 1);
  }

  return pages.map(p => p.join('\n'));
}

// Helper to interpolate variables in template text
function generateDocumentText(templateText: string, values: Record<string, string>) {
  let result = templateText;
  Object.keys(values).forEach((key) => {
    const val = values[key] || '';
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), val);
    result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), val);
  });
  return sanitizeTextContent(result);
}

export function ReadyFormatsTool({ formats }: ReadyFormatsToolProps) {
  const [activeTabId, setActiveTabId] = useState<string>('browse');
  const [openTabs, setOpenTabs] = useState<OpenTab[]>([]);
  const [copied, setCopied] = useState<boolean>(false);
  const [previewPages, setPreviewPages] = useState<string[]>([]);

  // Add format to open tabs and activate it
  const openFormatInTab = (format: DocumentFormat) => {
    const isAlreadyOpen = openTabs.find((tab) => tab.id === format.id);
    if (!isAlreadyOpen) {
      const defaults: Record<string, string> = {};
      format.fields.forEach((field) => {
        defaults[field.key] = field.defaultValue || '';
      });
      const text = generateDocumentText(format.templateText, defaults);
      const newTab: OpenTab = {
        id: format.id,
        title: format.title,
        header: format.header,
        templateText: format.templateText,
        fields: format.fields,
        values: defaults,
        text: text,
        stampSpacing: format.stampSpacing || 50
      };
      setOpenTabs([...openTabs, newTab]);
    }
    setActiveTabId(format.id);
  };

  // Close tab
  const closeTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedTabs = openTabs.filter((tab) => tab.id !== tabId);
    setOpenTabs(updatedTabs);
    if (activeTabId === tabId) {
      if (updatedTabs.length > 0) {
        setActiveTabId(updatedTabs[updatedTabs.length - 1].id);
      } else {
        setActiveTabId('browse');
      }
    }
  };

  // Get active tab object
  const activeTab = openTabs.find((tab) => tab.id === activeTabId);

  // Update input values
  const handleInputChange = (key: string, value: string) => {
    if (!activeTab) return;
    const updatedValues = { ...activeTab.values, [key]: value };
    const updatedText = generateDocumentText(activeTab.templateText, updatedValues);
    
    setOpenTabs(openTabs.map((tab) => 
      tab.id === activeTab.id 
        ? { ...tab, values: updatedValues, text: updatedText }
        : tab
    ));
  };

  // Re-paginate whenever the active tab content or stamp spacing changes (client-side only)
  useEffect(() => {
    if (!activeTab) {
      setPreviewPages([]);
      return;
    }
    // Run pagination after mount / on content change
    const pages = paginateText(activeTab.text, activeTab.stampSpacing);
    setPreviewPages(pages);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab?.text, activeTab?.stampSpacing]);

  // Reset to original template
  const handleReset = () => {
    if (!activeTab) return;
    const text = generateDocumentText(activeTab.templateText, activeTab.values);
    setOpenTabs(openTabs.map((tab) => 
      tab.id === activeTab.id ? { ...tab, text } : tab
    ));
  };

  // Copy to clipboard
  const handleCopy = () => {
    if (!activeTab || !isTabFilled) return;
    navigator.clipboard.writeText(activeTab.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Print deponent text
  const handlePrint = () => {
    if (!activeTab || !isTabFilled) return;
    const title = activeTab.header;
    const place = activeTab.values.place || 'Dhule';
    const date = activeTab.values.date ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(activeTab.values.date)) : '_______________';
    const deponent = activeTab.values.fullName || '_______________';
    const isHtml = activeTab.text.trim().startsWith('<');

    const printWindow = window.open('about:blank', '_blank', 'width=800,height=900,toolbar=0,scrollbars=1');
    if (!printWindow) return;

    let html = '';
    html += '<html><head><title>' + title + '</title>';
    html += '<style>';
    html += '@page { size: A4; margin: 20mm; }';
    html += '@page :first { margin-top: 0mm; }';
    html += 'body { font-family: "Times New Roman", Times, serif; font-size: 13.5pt; line-height: 1.6; color: #000; margin: 0; padding: 0; background: none; }';
    html += '.stamp-spacer { height: ' + activeTab.stampSpacing + 'mm; width: 100%; box-sizing: border-box; }';
    html += '.top-spacer { height: 20mm; width: 100%; }';
    html += '.header { text-align: center; font-weight: bold; font-size: 16pt; margin-bottom: 25px; text-decoration: underline; text-transform: uppercase; }';
    html += '.content { text-align: justify; word-break: break-word; }';
    html += '.content.plain { white-space: pre-wrap; }';
    html += '.footer-table { display: table; width: 100%; margin-top: 15mm; margin-bottom: 5mm; page-break-inside: avoid; }';
    html += '.meta-column { display: table-cell; width: 50%; text-align: left; vertical-align: bottom; font-size: 11pt; }';
    html += '.signature-column { display: table-cell; width: 50%; text-align: right; vertical-align: bottom; font-size: 11pt; }';
    html += '.deponent-title { font-weight: bold; margin-top: 30px; border-top: 1px dotted #000; display: inline-block; padding-top: 3px; min-width: 150px; text-align: center; }';
    html += '.print-page { width: 210mm; height: 297mm; box-sizing: border-box; padding: 0mm 20mm 20mm 20mm; page-break-after: always; position: relative; display: flex; flex-direction: column; justify-content: space-between; }';
    html += '.page-number { position: absolute; bottom: 10mm; right: 20mm; font-size: 9.5pt; font-family: sans-serif; color: #555; }';
    html += '</style></head>';
    html += '<body onload="window.print(); window.close();">';
    
    if (isHtml) {
      html += '<div class="stamp-spacer"></div>';
      html += '<div class="header">' + title + '</div>';
      html += '<div class="content html-mode">' + activeTab.text + '</div>';
      
      html += '<div class="footer-table">';
      html += '<div class="meta-column"><strong>Place / ठिकाण:</strong> ' + place + '<br/><strong>Date / दिनांक:</strong> ' + date + '</div>';
      html += '<div class="signature-column"><div class="deponent-title">Signature of Declarant / Deponent</div>';
      html += '<div style="margin-top: 5px; font-size: 10pt; color: #555;">(' + deponent + ')</div></div>';
      html += '</div>';
    } else {
      // Set A4 container mode with exact margins for plain text pages
      const documentPages = paginateText(activeTab.text, activeTab.stampSpacing);
      documentPages.forEach((pageText, pageIndex) => {
        html += '<div class="print-page"><div>';
        if (pageIndex === 0) {
          html += '<div class="stamp-spacer"></div>';
          html += '<div class="header">' + title + '</div>';
        } else {
          html += '<div class="top-spacer"></div>';
        }
        html += '<div class="content plain">' + pageText + '</div></div>';
        
        if (pageIndex === documentPages.length - 1) {
          html += '<div class="footer-table">';
          html += '<div class="meta-column"><strong>Place / ठिकाण:</strong> ' + place + '<br/><strong>Date / दिनांक:</strong> ' + date + '</div>';
          html += '<div class="signature-column"><div class="deponent-title">Signature of Declarant / Deponent</div>';
          html += '<div style="margin-top: 5px; font-size: 10pt; color: #555;">(' + deponent + ')</div></div>';
          html += '</div>';
        }
        
        html += '<div class="page-number">Page ' + (pageIndex + 1) + ' of ' + documentPages.length + '</div>';
        html += '</div>';
      });
    }

    html += '</body></html>';

    printWindow.document.write(html);
    printWindow.document.close();
  };



  // Validation checking: form is filled when all fields have non-empty values
  const isTabFilled = activeTab ? activeTab.fields.every(f => activeTab.values[f.key] && activeTab.values[f.key].trim() !== '') : false;

  return (
    <div className="space-y-6">
      {/* Vibrant page header */}
      <header className="rounded-2xl bg-gradient-to-r from-[#0b3b82] via-[#1a73e8] to-indigo-800 p-6 shadow-md text-white border-b-4 border-b-blue-500">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/15 p-2.5 text-white shadow-inner">
            <FileSignature className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold tracking-wide">Affidavit & Declaration Format Editor</h3>
            <p className="mt-1 text-sm text-blue-100/90 font-medium">Select templates, fill variables, edit legal text in place, and print directly on Stamp or Plain paper.</p>
          </div>
        </div>
      </header>

      {/* Tabs navigation list */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-2">
        {/* Browse catalog tab */}
        <button
          onClick={() => setActiveTabId('browse')}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTabId === 'browse'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>Browse Formats Catalog</span>
        </button>

        {/* Opened format tabs */}
        {openTabs.map((tab) => (
          <div
            key={tab.id}
            onClick={() => setActiveTabId(tab.id)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold border transition cursor-pointer ${
              activeTabId === tab.id
                ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="truncate max-w-[150px]">{tab.title.split('/')[0]}</span>
            <button
              onClick={(e) => closeTab(tab.id, e)}
              className="p-0.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Render Browse Formats Tab */}
      {activeTabId === 'browse' && (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {formats.map((tmpl, idx) => {
            const TmplIcon = getFormatIcon(tmpl.id, idx);
            const gradientClass = getFormatGradient(tmpl.id, idx);
            return (
              <button
                key={tmpl.id}
                onClick={() => openFormatInTab(tmpl)}
                className={`flex flex-col text-left rounded-2xl p-5 shadow-lg border-0 transition-transform duration-200 hover:-translate-y-0.5 hover:scale-[1.01] bg-gradient-to-br ${gradientClass} text-white cursor-pointer group`}
              >
                <div className="rounded-xl bg-white/20 p-3 text-white w-fit shadow-inner backdrop-blur-sm group-hover:scale-105 transition-transform">
                  <TmplIcon className="h-6 w-6" />
                </div>
                <h4 className="mt-5 font-bold text-lg leading-snug drop-shadow-sm">{tmpl.title}</h4>
                <p className="mt-2 text-xs text-white/85 leading-relaxed font-medium line-clamp-3 flex-grow">{tmpl.description}</p>
                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] uppercase font-bold tracking-wider text-white/90">
                  <span>Open Format</span>
                  <span className="text-xs">→</span>
                </div>
              </button>
            );
          })}
        </section>
      )}

      {/* Render Active Form Tab Workspace */}
      {activeTab && (
        <section className="grid gap-6 lg:grid-cols-12 animate-fadeIn">
          {/* Left Side: Form variables Editor */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Edit3 className="h-5 w-5 text-blue-600" />
              <h4 className="font-bold text-slate-900">Fill Variables</h4>
            </div>

            <div className="grid gap-4 max-h-[60vh] overflow-y-auto pr-1">
              {activeTab.fields.map((field) => (
                <label key={field.key} className="text-xs text-slate-700 font-semibold block">
                  <span className="mb-1.5 block uppercase tracking-[0.06em] text-slate-500">{field.label}</span>
                  <input
                    type={field.type}
                    value={activeTab.values[field.key] || ''}
                    onChange={(e) => handleInputChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    required
                    className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 outline-none transition focus:ring-1 ${
                      !activeTab.values[field.key]
                        ? 'border-amber-300 bg-amber-50/10 focus:border-amber-500 focus:ring-amber-500'
                        : 'border-slate-300 bg-white focus:border-blue-500 focus:ring-blue-500'
                    }`}
                  />
                </label>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 text-xs text-slate-600 flex items-start gap-2.5">
              <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Attention:</strong> To prevent empty template distribution, copy/print actions are locked until all yellow-tinted variable inputs are filled with customer details.
              </p>
            </div>
          </div>

          {/* Right Side: Stamp Paper Legal Preview */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200/80 p-2.5 rounded-xl">
              <h4 className="font-bold text-slate-800 flex items-center gap-2 text-xs">
                <span>Stamp Paper Live Preview</span>
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[9px] font-semibold text-slate-600 uppercase tracking-wider">A4 Sheets</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={handleReset}
                  className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
                <button
                  onClick={handleCopy}
                  disabled={!isTabFilled}
                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    isTabFilled
                      ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed opacity-60'
                  }`}
                  title={!isTabFilled ? 'Please fill all variables on the left first' : 'Copy document text'}
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied!' : 'Copy Text'}
                </button>
                <button
                  onClick={handlePrint}
                  disabled={!isTabFilled}
                  className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition shadow-sm cursor-pointer ${
                    isTabFilled
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-slate-400 cursor-not-allowed opacity-60'
                  }`}
                  title={!isTabFilled ? 'Please fill all variables on the left first' : 'Print format'}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>

              </div>
            </div>

            {/* Stamp paper preview container */}
            <div className="rounded-2xl border border-slate-200 bg-slate-200 p-4 sm:p-5 flex flex-col items-center gap-6 shadow-inner relative max-h-[85vh] overflow-y-auto">
              
              {/* Validation Lock Overlay if not filled */}
              {!isTabFilled && (
                <div className="absolute inset-0 bg-slate-800/15 backdrop-blur-[1px] rounded-2xl flex flex-col items-center justify-center p-6 text-center z-10">
                  <div className="bg-white/95 rounded-2xl p-6 shadow-xl border border-slate-200 max-w-sm space-y-3 flex flex-col items-center">
                    <div className="rounded-full bg-amber-100 p-3 text-amber-600">
                      <Lock className="h-6 w-6 animate-pulse" />
                    </div>
                    <h5 className="font-bold text-slate-900 text-sm">Download Lock Enabled</h5>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      To prevent downloading blank/original formats, you must first fill in all variables on the left to unlock copy and print operations.
                    </p>
                  </div>
                </div>
              )}

              {/* Style block for Canva-like PDF export styling */}
              <style>{`
                .pdf-export-mode.pdf-wrapper {
                  gap: 0 !important;
                }
                .pdf-export-mode .stamp-page-sheet {
                  box-shadow: none !important;
                  border: none !important;
                  margin: 0 !important;
                  padding: 20mm !important;
                  width: 210mm !important;
                  height: 297mm !important;
                  page-break-after: always !important;
                  break-after: page !important;
                }
                .pdf-export-mode .stamp-page-sheet:first-child {
                  padding-top: 0 !important;
                }
                .pdf-export-mode .stamp-paper-area {
                  border: none !important;
                  background: transparent !important;
                }
                .pdf-export-mode .stamp-helper-text {
                  display: none !important;
                }
              `}</style>

              {/* Paginated Sheets wrapped inside export wrapper */}
              <div id="pdf-export-wrapper" className="w-full flex flex-col items-center gap-6 pdf-wrapper">
                {previewPages.map((pageText, pageIdx) => (
                  <div 
                    key={pageIdx}
                    className={`bg-white border border-slate-300 shadow-md w-full max-w-[210mm] h-[297mm] overflow-hidden flex flex-col select-text relative transition-transform stamp-page-sheet p-[20mm] ${
                      pageIdx === 0 ? 'pt-0' : ''
                    }`}
                    style={{ fontFamily: "'Times New Roman', Times, serif" }}
                  >
                    <div>
                      {/* Page 1: Stamp paper area */}
                      {pageIdx === 0 && (
                        <div 
                          className="border-2 border-dashed border-emerald-600 bg-emerald-50/50 rounded-xl p-4 text-center mb-6 flex flex-col items-center justify-center text-emerald-800 transition-all select-none overflow-hidden stamp-paper-area"
                          style={{ minHeight: `${activeTab.stampSpacing}mm`, height: `${activeTab.stampSpacing}mm` }}
                        >
                          <div className="text-[9px] uppercase font-bold tracking-[0.16em] text-emerald-700 stamp-helper-text">भारत सरकार / Government of India</div>
                          <div className="text-sm font-extrabold uppercase tracking-wide mt-0.5 stamp-helper-text">Stamp Paper Area / स्टॅम्प पेपर जागा</div>
                          <div className="text-[9px] text-emerald-600 mt-1 font-semibold stamp-helper-text">
                            Height: {activeTab.stampSpacing}mm (Adjusted by Admin)
                          </div>
                        </div>
                      )}

                    {/* Page 2+: Top space */}
                    {pageIdx > 0 && (
                      <div style={{ height: '20mm' }} className="w-full" />
                    )}

                    {/* Page 1: Legal Header */}
                    {pageIdx === 0 && (
                      <h2 className="text-center font-bold text-md text-slate-900 underline mb-6 uppercase tracking-wide">
                        {activeTab.header}
                      </h2>
                    )}

                    {/* Legal Body text — read-only, pagination handles page split */}
                    <div
                      className={`text-slate-900 text-sm leading-relaxed text-justify outline-none p-1 rounded cursor-default select-text ${activeTab && !activeTab.text.trim().startsWith('<') ? 'whitespace-pre-wrap' : ''}`}
                    >
                      {activeTab && activeTab.text.trim().startsWith('<') ? (
                        <div dangerouslySetInnerHTML={{ __html: pageText }} />
                      ) : (
                        pageText
                      )}
                    </div>
                  </div>

                  {/* Last Page: Legal Footer signatures */}
                  {pageIdx === previewPages.length - 1 && (
                    <div className="mt-6 pt-4 border-t border-slate-100 flex justify-between items-end text-xs text-slate-700">
                      <div className="space-y-1">
                        <p><strong>Place / ठिकाण:</strong> {activeTab.values.place || 'Dhule'}</p>
                        <p><strong>Date / दिनांक:</strong> {activeTab.values.date ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(activeTab.values.date)) : '_______________'}</p>
                      </div>
                      <div className="text-right space-y-10">
                        <div className="font-bold border-t border-dotted border-slate-950 pt-1 min-w-[150px] text-center">
                          Signature of Deponent / Declarant
                        </div>
                        <div className="text-[10px] text-slate-500">({activeTab.values.fullName || 'Deponent'})</div>
                      </div>
                    </div>
                  )}

                  {/* Page indicator tag */}
                  <div className="absolute bottom-3 right-4 text-[9px] font-bold text-slate-400 uppercase">
                    Page {pageIdx + 1} of {previewPages.length}
                  </div>
                </div>
              ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
