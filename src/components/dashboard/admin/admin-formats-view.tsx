'use client';

import React, { useState, useEffect } from 'react';
import { 
  FileSignature, 
  Plus, 
  Trash2, 
  Edit2, 
  X, 
  Save, 
  Eye, 
  EyeOff, 
  Sparkles,
  ArrowLeft,
  Settings,
  FileText,
  Loader2,
  Printer
} from 'lucide-react';
import Link from 'next/link';
import { 
  createFormatAction, 
  updateFormatAction, 
  toggleFormatAction, 
  deleteFormatAction 
} from '@/app/(dashboard)/dashboard/admin/formats/actions';

export type FormatField = {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date';
  placeholder?: string;
  defaultValue?: string;
};

export type DocumentFormatRecord = {
  id: string;
  title: string;
  description: string;
  header: string;
  templateText: string;
  fields: unknown; // Prisma Json
  stampSpacing: number;
  isActive: boolean;
};

type AdminFormatsViewProps = {
  formats: DocumentFormatRecord[];
};

// Paginate text FOR PRINTING ONLY (not preview).
// A4 printable region = 297mm total height.
// Usable area = 297 - 20 (top margin) - 20 (bottom margin) = 257mm.
// At 13.5pt font, 1.6 line-height => ~6.35mm per line (at 96dpi screen) 
// but at 72dpi printer => ~7.62mm. Use 26 lines to be safe and avoid overflow gaps.
function paginateForPrint(text: string, stampSpacing: number): string[] {
  const lines = text.split('\n');
  const pages: string[][] = [[]];

  // Remaining height on page 1 after stamp spacer and title
  const page1UsableHeight = Math.max(50, 257 - stampSpacing - 20); // -20 for title
  const page1MaxLines = Math.max(5, Math.floor(page1UsableHeight / 7.62));
  const normalPageMaxLines = 26;

  let currentPageMax = page1MaxLines;
  let currentLineCount = 0;
  let pageIdx = 0;

  for (const line of lines) {
    const wraps = Math.max(1, Math.ceil((line.length || 1) / 80));
    if (currentLineCount + wraps > currentPageMax) {
      pages.push([]);
      pageIdx++;
      currentPageMax = normalPageMaxLines;
      currentLineCount = 0;
    }
    pages[pageIdx].push(line);
    currentLineCount += wraps;
  }

  return pages.map(p => p.join('\n'));
}

export function AdminFormatsView({ formats }: AdminFormatsViewProps) {
  const [activeTab, setActiveTab] = useState<'list' | 'create'>('list');
  const [editingFormat, setEditingFormat] = useState<DocumentFormatRecord | null>(null);
  const [variables, setVariables] = useState<FormatField[]>([]);
  
  // Bound form states
  const [formTitle, setFormTitle] = useState('');
  const [formHeader, setFormHeader] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formTemplateText, setFormTemplateText] = useState('');
  const [stampSpacing, setStampSpacing] = useState(50); // top spacing in mm

  // Preview zoom level (0.2 – 1.0)
  const [previewZoom, setPreviewZoom] = useState(0.43);

  // Whether formTemplateText holds HTML (from mammoth)
  const isHtmlContent = formTemplateText.trim().startsWith('<');

  // Local file parser states
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  // Listen for changes posted back from the editor popup tab
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'format-editor-text' && e.newValue !== null) {
        setFormTemplateText(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Synchronize variables dynamically when template text changes (keeps customizations)
  useEffect(() => {
    const regex = /\{+([a-zA-Z0-9_]+)\}+/g;
    const foundKeys = new Set<string>();
    let match;
    while ((match = regex.exec(formTemplateText)) !== null) {
      const key = match[1];
      if (key !== 'place' && key !== 'date') {
        foundKeys.add(key);
      }
    }

    setVariables(prev => {
      const prevMap = new Map(prev.map(v => [v.key, v]));
      
      const newVars = Array.from(foundKeys).map(key => {
        if (prevMap.has(key)) {
          return prevMap.get(key)!;
        }
        const label = key
          .replace(/([A-Z])/g, ' $1')
          .replace(/^./, str => str.toUpperCase());
        const isNum = key.toLowerCase().includes('age') || key.toLowerCase().includes('num') || key.toLowerCase().includes('year') || key.toLowerCase().includes('income');
        return {
          key,
          label,
          type: isNum ? 'number' as const : 'text' as const,
          placeholder: `Enter ${label.toLowerCase()}`,
          defaultValue: ''
        };
      });

      const placeField = prevMap.get('place') || { key: 'place', label: 'Place / ठिकाण', type: 'text' as const, placeholder: 'e.g. Dhule', defaultValue: 'Dhule' };
      const dateField = prevMap.get('date') || { key: 'date', label: 'Date / दिनांक', type: 'date' as const, defaultValue: new Date().toISOString().split('T')[0] };

      return [...newVars, placeField, dateField];
    });
  }, [formTemplateText]);

  // Load variables and state when editing starts
  const startEdit = (fmt: DocumentFormatRecord) => {
    setEditingFormat(fmt);
    setFormTitle(fmt.title);
    setFormHeader(fmt.header);
    setFormDescription(fmt.description);
    setFormTemplateText(fmt.templateText);
    setStampSpacing(fmt.stampSpacing || 50);
    
    setImportError(null);
    setImportSuccess(null);

    let parsedFields: FormatField[] = [];
    try {
      parsedFields = typeof fmt.fields === 'string' ? JSON.parse(fmt.fields) : (fmt.fields as FormatField[]) || [];
    } catch {
      parsedFields = [];
    }
    setVariables(parsedFields);
    setActiveTab('list'); // switch off create tab
  };

  const startCreate = () => {
    setEditingFormat(null);
    setFormTitle('');
    setFormHeader('');
    setFormDescription('');
    setFormTemplateText('');
    setStampSpacing(50);
    setImportError(null);
    setImportSuccess(null);

    setVariables([
      { key: 'fullName', label: 'Full Name / संपूर्ण नाव', type: 'text', placeholder: 'e.g. Ramesh Kumar Patil', defaultValue: 'Ramesh Kumar Patil' },
      { key: 'age', label: 'Age / वय', type: 'number', placeholder: 'e.g. 35', defaultValue: '35' },
      { key: 'relativeName', label: 'Father/Husband Name / वडील/पतीचे नाव', type: 'text', placeholder: 'e.g. Kumar Patil', defaultValue: 'Kumar Patil' },
      { key: 'address', label: 'Full Address / पत्ता', type: 'text', placeholder: 'e.g. Dhule', defaultValue: 'Dhule' }
    ]);
    setActiveTab('create');
  };

  const addVariableField = () => {
    setVariables([...variables, { key: '', label: '', type: 'text', placeholder: '', defaultValue: '' }]);
  };

  const updateVariableField = (index: number, key: keyof FormatField, value: string) => {
    const updated = [...variables];
    updated[index] = { ...updated[index], [key]: value } as FormatField;
    setVariables(updated);
  };

  const removeVariableField = (index: number) => {
    setVariables(variables.filter((_, i) => i !== index));
  };

  // Helper to parse placeholders like {placeholderKey} or {{placeholderKey}}
  const scanPlaceholders = (text: string) => {
    const regex = /\{+([a-zA-Z0-9_]+)\}+/g;
    const matches = new Set<string>();
    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.add(match[1]);
    }
    
    if (matches.size > 0) {
      const newVars: FormatField[] = Array.from(matches)
        .filter(key => key !== 'place' && key !== 'date') // standard footer variables
        .map(key => {
          const label = key
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase());
          
          return {
            key,
            label,
            type: key.toLowerCase().includes('age') || key.toLowerCase().includes('year') || key.toLowerCase().includes('income') ? 'number' : 'text',
            placeholder: `Enter ${label.toLowerCase()}`,
            defaultValue: ''
          };
        });
      
      const placeField = { key: 'place', label: 'Place / ठिकाण', type: 'text' as const, placeholder: 'e.g. Dhule', defaultValue: 'Dhule' };
      const dateField = { key: 'date', label: 'Date / दिनांक', type: 'date' as const, defaultValue: new Date().toISOString().split('T')[0] };
      
      setVariables([...newVars, placeField, dateField]);
      return newVars.length;
    }
    return 0;
  };

  // File Upload Handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportError(null);
    setImportSuccess(null);

    try {
      let extractedText = '';
      let isHtml = false;

      if (file.name.endsWith('.docx')) {
        const arrayBuffer = await file.arrayBuffer();
        // Dynamically import mammoth to avoid Turbopack browser-bundling issues
        const mammoth = (await import('mammoth')).default;
        // Use mammoth to convert DOCX → HTML, preserving all formatting
        const result = await mammoth.convertToHtml({ arrayBuffer });
        if (!result.value || result.value.trim() === '') {
          throw new Error('No content found in the Word document.');
        }
        extractedText = result.value;
        isHtml = true;

      } else if (file.name.endsWith('.pdf')) {
        const arrayBuffer = await file.arrayBuffer();
        const pdfjsLib = await import('pdfjs-dist');
        
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
        
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
        const pdf = await loadingTask.promise;
        let fullText = '';

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const textContent = await page.getTextContent();
          
          const items = textContent.items as Array<{ str?: string; transform?: number[] }>;
          let lastY: number | null = null;
          let pageText = '';

          for (const item of items) {
            if (lastY !== null && item.transform && Math.abs(item.transform[5] - lastY) > 5) {
              pageText += '\n';
            }
            pageText += (item.str || '') + ' ';
            if (item.transform) {
              lastY = item.transform[5];
            }
          }

          fullText += pageText + '\n\n';
        }
        extractedText = fullText.trim();
      } else {
        throw new Error('Unsupported format. Please upload a Word (.docx) or PDF document.');
      }

      if (!extractedText) {
        throw new Error('No content extracted. Make sure the file has readable content.');
      }

      const sanitized = isHtml
        ? extractedText  // keep HTML as-is from mammoth
        : extractedText.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();

      setFormTemplateText(sanitized);
      const varCount = !isHtml ? scanPlaceholders(sanitized) : 0;
      
      setImportSuccess(
        isHtml
          ? `Word document imported with formatting! Use "Edit in Full View" to add {{fieldName}} placeholders.`
          : `Imported (${file.name}). Found ${varCount} variable placeholders.`
      );
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Error occurred while reading the file.';
      setImportError(message);
    } finally {
      setIsImporting(false);
      e.target.value = '';
    }
  };


  // Open full-size editor in a popup tab
  const openEditorTab = () => {
    const title = formHeader || 'Document';
    const place = variables.find(v => v.key === 'place')?.defaultValue || 'Dhule';
    const date = variables.find(v => v.key === 'date')?.defaultValue || '_______________';
    const isHtml = formTemplateText.trim().startsWith('<');
    const STORAGE_KEY = 'format-editor-text';

    const win = window.open('about:blank', '_blank', 'width=960,height=900,toolbar=1,scrollbars=1,resizable=1');
    if (!win) { alert('Popup blocked. Please allow popups for this site.'); return; }

    let html = '';
    html += '<!DOCTYPE html><html><head><meta charset="UTF-8">';
    html += '<title>Edit: ' + title + '</title>';
    html += '<style>';
    html += 'body { margin: 0; background: #e2e8f0; font-family: sans-serif; }';
    html += '.sticky-header { position: sticky; top: 0; z-index: 100; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }';
    html += '.toolbar { background: #1e293b; color: #fff; display: flex; align-items: center; justify-content: space-between; padding: 8px 16px; gap: 12px; }';
    html += '.toolbar h3 { margin: 0; font-size: 13px; font-weight: 700; white-space: nowrap; }';
    html += '.field-bar { background: #0f172a; padding: 8px 16px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; border-top: 1px solid #334155; }';
    html += '.field-bar-label { font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.08em; white-space: nowrap; margin-right: 4px; }';
    html += '.field-btn { background: #3b82f6; color: #fff; border: none; border-radius: 6px; padding: 4px 12px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 4px; }';
    html += '.field-btn:hover { background: #2563eb; }';
    html += '.field-btn-number { background: #ec4899; } .field-btn-number:hover { background: #db2777; }';
    html += '.field-btn-date { background: #8b5cf6; } .field-btn-date:hover { background: #7c3aed; }';
    html += '.placeholder-tag { display: inline-block; background: #dbeafe; color: #1e40af; border: 1px solid #93c5fd; border-radius: 4px; padding: 1px 6px; font-family: monospace; font-size: 12.5px; font-weight: 700; cursor: default; white-space: nowrap; margin: 0 2px; }';
    html += '.btn { padding: 6px 14px; border: none; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; }';
    html += '.btn-save { background: #16a34a; color: #fff; } .btn-save:hover { background: #15803d; }';
    html += '.btn-print { background: #2563eb; color: #fff; } .btn-print:hover { background: #1d4ed8; }';
    html += '.page-wrap { display: flex; justify-content: center; padding: 24px 24px 0 24px; }';
    html += '.page-wrap-last { padding-bottom: 40px; }';
    html += '.a4-doc { background: #fff; width: 210mm; min-height: 297mm; box-sizing: border-box; padding: 20mm; padding-top: 0; font-family: "Times New Roman", Times, serif; font-size: 13.5pt; line-height: 1.6; color: #111; position: relative; box-shadow: 0 4px 20px rgba(0,0,0,0.15); }';
    html += '.a4-doc::before { content: ""; position: absolute; top: 0; left: 0; right: 0; bottom: 0; background-image: repeating-linear-gradient(to bottom, transparent 0, transparent calc(297mm - 2px), #cbd5e1 calc(297mm - 2px), #cbd5e1 297mm); background-size: 100% 297mm; background-position: top left; pointer-events: none; z-index: 0; }';
    html += '.a4-content { position: relative; z-index: 1; }';
    html += '.stamp { border: 2px dashed #34d399; background: #f0fdf4; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #047857; margin-bottom: 6mm; border-radius: 6px; }';
    html += '.doc-header { text-align: center; font-weight: bold; text-decoration: underline; text-transform: uppercase; font-size: 16pt; margin-bottom: 8mm; }';
    html += '.doc-body { outline: none; caret-color: #2563eb; text-align: justify; }';
    html += '.doc-body.plain { white-space: pre-wrap; }';
    html += '.doc-body:focus { background: #fafbff; border-radius: 4px; }';
    html += '.sig-row { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 15mm; border-top: 1px solid #ddd; padding-top: 4mm; font-size: 11pt; }';
    html += '.sig-box { border-top: 1px dotted #000; padding-top: 2mm; min-width: 120px; text-align: center; }';
    html += '.page-hint { position: absolute; right: 20mm; font-size: 8pt; font-family: sans-serif; color: #94a3b8; pointer-events: none; }';
    html += '@media print {';
    html += '  @page { size: A4; margin: 20mm; }';
    html += '  @page :first { margin-top: 0mm; }';
    html += '  .sticky-header { display: none !important; }';
    html += '  body { background: #fff; }';
    html += '  .page-wrap, .page-wrap-last { padding: 0 !important; }';
    html += '  .a4-doc { box-shadow: none; width: 100%; padding: 0 !important; }';
    html += '  .a4-doc::before { display: none !important; }';
    html += '  .stamp { border: none !important; background: transparent !important; }';
    html += '  .page-hint { display: none !important; }';
    html += '  p, li, h1, h2, h3, h4 { orphans: 3; widows: 3; }';
    html += '}';
    html += '</style></head>';
    html += '<body>';
    html += '<div class="sticky-header">';
    html += '<div class="toolbar">';
    html += '<div><h3>📝 Full View Editor: ' + title + '</h3></div>';
    html += '<div style="display:flex;gap:8px">';
    html += '<button class="btn btn-save" onclick="saveChanges()">✓ Save & Sync</button>';
    html += '<button class="btn btn-print" onclick="window.print()">🖨 Print</button>';
    html += '</div></div>';
    html += '<div class="field-bar">';
    html += '<span class="field-bar-label">Add Field:</span>';
    html += '<button class="field-btn" onclick="insertNewField(\'text\')">➕ Text Box</button>';
    html += '<button class="field-btn field-btn-number" onclick="insertNewField(\'number\')">➕ Number Box</button>';
    html += '<button class="field-btn field-btn-date" onclick="insertNewField(\'date\')">➕ Date Box</button>';
    html += '</div></div>';
    
    html += '<div id="editor-pages-container"></div>';

    html += '<script>';
    html += 'var STORAGE_KEY = "' + STORAGE_KEY + '";';
    html += 'var isHtml = ' + JSON.stringify(isHtml) + ';';
    html += 'var templateText = ' + JSON.stringify(formTemplateText) + ';';
    html += 'var stampSpacing = ' + stampSpacing + ';';
    html += 'var title = ' + JSON.stringify(title) + ';';
    html += 'var place = ' + JSON.stringify(place) + ';';
    html += 'var date = ' + JSON.stringify(date) + ';';
    html += 'var fieldCounters = { text: 1, number: 1, date: 1 };';


    // Render single flowing document editor
    html += 'function renderEditor() {';
    html += '  var container = document.getElementById("editor-pages-container");';
    html += '  container.innerHTML = "";';
    html += '  var wrap = document.createElement("div");';
    html += '  wrap.className = "page-wrap page-wrap-last";';
    html += '  var a4 = document.createElement("div");';
    html += '  a4.className = "a4-doc";';
    html += '  var inner = document.createElement("div");';
    html += '  inner.className = "a4-content";';
    html += '  var stamp = document.createElement("div");';
    html += '  stamp.className = "stamp";';
    html += '  stamp.style.height = stampSpacing + "mm";';
    html += '  stamp.innerHTML = "<span style=\'font-size:10px;font-weight:700;text-transform:uppercase\'>Stamp Area</span><span style=\'font-size:14px;font-weight:800\'>"+stampSpacing+"mm</span>";';
    html += '  inner.appendChild(stamp);';
    html += '  var header = document.createElement("div");';
    html += '  header.className = "doc-header";';
    html += '  header.textContent = title;';
    html += '  inner.appendChild(header);';
    html += '  var body = document.createElement("div");';
    html += '  body.className = "doc-body " + (isHtml ? "html-mode" : "plain") + " page-content";';
    html += '  body.id = "body_0";';
    html += '  body.setAttribute("contenteditable", "true");';
    html += '  if (isHtml) { body.innerHTML = templateText; } else { body.innerText = templateText; }';
    html += '  inner.appendChild(body);';
    html += '  var sigRow = document.createElement("div");';
    html += '  sigRow.className = "sig-row";';
    html += '  sigRow.innerHTML = "<div><strong>Place / \u0920\u093f\u0915\u093e\u0923:</strong> "+place+"<br><strong>Date / \u0926\u093f\u0928\u093e\u0902\u0915:</strong> "+date+"</div><div><div class=\'sig-box\'>Signature of Deponent</div></div>";';
    html += '  inner.appendChild(sigRow);';
    html += '  a4.appendChild(inner);';
    html += '  wrap.appendChild(a4);';
    html += '  container.appendChild(wrap);';
    html += '  function addPageHints() {';
    html += '    var existing = document.querySelectorAll(".page-hint");';
    html += '    existing.forEach(function(e) { e.remove(); });';
    html += '    var docHeight = a4.scrollHeight;';
    html += '    var pageH = 297 * 3.779;';
    html += '    var pageCount = Math.ceil(docHeight / pageH);';
    html += '    for (var p = 1; p < pageCount; p++) {';
    html += '      var hint = document.createElement("div");';
    html += '      hint.className = "page-hint";';
    html += '      hint.textContent = "\u2014 Page " + p + " / " + pageCount + " \u2014";';
    html += '      hint.style.top = (p * 297) + "mm";';
    html += '      a4.appendChild(hint);';
    html += '    }';
    html += '  }';
    html += '  body.addEventListener("input", function() { setTimeout(addPageHints, 200); });';
    html += '  setTimeout(addPageHints, 100);';
    html += '}';
    html += 'renderEditor();';

    // Insert Field
    html += 'function insertNewField(type) {';
    html += '  var key = type + "_" + fieldCounters[type];';
    html += '  var content = getContent();';
    html += '  while (content.indexOf("{" + key + "}") !== -1) {';
    html += '    fieldCounters[type]++;';
    html += '    key = type + "_" + fieldCounters[type];';
    html += '  }';
    html += '  var activeBody = document.activeElement;';
    html += '  if (!activeBody || !activeBody.classList.contains("page-content")) {';
    html += '    activeBody = document.getElementById("body_0");';
    html += '  }';
    html += '  activeBody.focus();';
    html += '  var tag = document.createElement("span");';
    html += '  tag.className = "placeholder-tag";';
    html += '  tag.setAttribute("contenteditable", "false");';
    html += '  tag.textContent = "{" + key + "}";';
    html += '  var sel = window.getSelection();';
    html += '  if (sel && sel.rangeCount > 0) {';
    html += '    var range = sel.getRangeAt(0); range.deleteContents(); range.insertNode(tag);';
    html += '    range.setStartAfter(tag); range.collapse(true); sel.removeAllRanges(); sel.addRange(range);';
    html += '  } else { activeBody.appendChild(tag); }';
    html += '  fieldCounters[type]++;';
    html += '}';

    // Get unified content
    html += 'function getContent() {';
    html += '  var contents = [];';
    html += '  var bodies = document.querySelectorAll(".page-content");';
    html += '  bodies.forEach(function(b) {';
    html += '    contents.push(isHtml ? b.innerHTML : b.innerText);';
    html += '  });';
    html += '  return isHtml ? contents.join("") : contents.join("\\n");';
    html += '}';

    // Save changes
    html += 'function saveChanges() {';
    html += '  var content = getContent();';
    html += '  try { localStorage.setItem(STORAGE_KEY, content); } catch(e) {}';
    html += '  if (window.opener && !window.opener.closed) {';
    html += '    try { window.opener.postMessage({ type: "format-editor-save", text: content }, "*"); } catch(e) {}';
    html += '  }';
    html += '  document.title = "✓ Saved!"; setTimeout(function() { document.title = "Edit: " + title; }, 2000);';
    html += '}';

    html += 'window.addEventListener("beforeunload", function() {';
    html += '  var content = getContent();';
    html += '  try { localStorage.setItem(STORAGE_KEY, content); } catch(e) {}';
    html += '  if (window.opener && !window.opener.closed) { try { window.opener.postMessage({ type: "format-editor-save", text: content }, "*"); } catch(e) {} }';
    html += '});';
    html += '<\/script>';
    html += '</body></html>';

    win.document.write(html);
    win.document.close();

    // Listen for postMessage from the editor tab
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'format-editor-save' && typeof e.data.text === 'string') {
        setFormTemplateText(e.data.text);
      }
    };
    window.addEventListener('message', onMsg);
    setTimeout(() => window.removeEventListener('message', onMsg), 30 * 60 * 1000);
  };

  // Print format layout from Admin
  const handlePrint = () => {
    const title = formHeader || 'Document Template';
    const isHtml = formTemplateText.trim().startsWith('<');

    // Grab default values or names for placeholder inputs
    const values: Record<string, string> = {};
    variables.forEach(v => {
      values[v.key] = v.defaultValue || `[${v.label.split('/')[0].trim()}]`;
    });

    const place = values.place || 'Dhule';
    const date = values.date || '_______________';
    const deponent = values.fullName || '_______________';

    const printWindow = window.open('about:blank', '_blank', 'width=800,height=900,toolbar=0,scrollbars=1');
    if (!printWindow) return;

    let html = '';
    html += '<html><head><title>' + title + '</title>';
    html += '<style>';
    html += '@page { size: A4; margin: 20mm; }';
    html += '@page :first { margin-top: 0mm; }';
    html += 'body { font-family: "Times New Roman", Times, serif; font-size: 13.5pt; line-height: 1.6; color: #000; margin: 0; padding: 0; background: none; }';
    html += '.stamp-spacer { height: ' + stampSpacing + 'mm; width: 100%; box-sizing: border-box; }';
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
      // Flow layout for rich HTML documents. Let the browser print engine paginate content naturally.
      html += '<div class="stamp-spacer"></div>';
      html += '<div class="header">' + title + '</div>';
      html += '<div class="content html-mode">' + formTemplateText + '</div>';
      
      html += '<div class="footer-table">';
      html += '<div class="meta-column"><strong>Place / ठिकाण:</strong> ' + place + '<br/><strong>Date / दिनांक:</strong> ' + date + '</div>';
      html += '<div class="signature-column"><div class="deponent-title">Signature of Declarant / Deponent</div>';
      html += '<div style="margin-top: 5px; font-size: 10pt; color: #555;">(' + deponent + ')</div></div>';
      html += '</div>';
    } else {
      // Plain text paginated pages
      const documentPages = paginateForPrint(formTemplateText, stampSpacing);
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




  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 p-6 text-white shadow-lg border border-white/10">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-400/20 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300 border border-white/20 mb-2">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Admin Services Settings</span>
            </div>
            <h2 className="text-2xl font-bold text-white leading-tight">Ready Formats Builder</h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-200">
              Manage affidavit and declaration document formats. Setup print templates and form variables for agents.
            </p>
          </div>

          <Link
            href="/dashboard/admin"
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-bold text-white border border-white/20 transition backdrop-blur-md shrink-0 w-fit"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </header>

      {/* Action Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => {
            setActiveTab('list');
            setEditingFormat(null);
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'list' && !editingFormat
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Settings className="h-4 w-4" />
          <span>Configured Formats ({formats.length})</span>
        </button>

        <button
          onClick={startCreate}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'create' && !editingFormat
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Plus className="h-4 w-4" />
          <span>Add Custom Format</span>
        </button>
      </div>

      {/* Editing Workspace */}
      {editingFormat && (
        <section className="rounded-2xl border border-blue-200 bg-blue-50/50 p-6 shadow-sm space-y-4 relative">
          <div className="flex items-center justify-between border-b border-blue-200/80 pb-3">
            <h3 className="text-lg font-bold text-blue-900 flex items-center gap-2">
              <Edit2 className="h-5 w-5 text-blue-600" />
              Edit Format Template: {editingFormat.title}
            </h3>
            <button
              onClick={() => setEditingFormat(null)}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-white/50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form action={updateFormatAction} className="space-y-4">
            <input type="hidden" name="id" value={editingFormat.id} />
            <input type="hidden" name="fieldsJson" value={JSON.stringify(variables)} />
            <input type="hidden" name="stampSpacing" value={stampSpacing} />

            {/* Split Screen Grid */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left Column: Editor controls */}
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-600 mb-1">Format Title</label>
                  <input
                    type="text"
                    name="title"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-600 mb-1">Stamp Paper Header (Legal Title)</label>
                  <input
                    type="text"
                    name="header"
                    value={formHeader}
                    onChange={(e) => setFormHeader(e.target.value)}
                    required
                    placeholder="e.g. SELF DECLARATION OF INCOME"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-600 mb-1">Description</label>
                  <input
                    type="text"
                    name="description"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>

                {/* Stamp Top Spacing Slider */}
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700">Stamp Paper Top Spacing</label>
                    <span className="text-xs font-bold text-emerald-600">{stampSpacing}mm</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="200"
                    value={stampSpacing}
                    onChange={(e) => setStampSpacing(parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                  />
                  <p className="text-[9px] text-slate-500 leading-relaxed">
                    Leaves empty space at the top of the A4 printout to overlay correctly on physical stamp papers (Adjustable up to 200mm).
                  </p>
                </div>

                {/* Document File Uploader */}
                <div className="grid gap-2 border border-slate-200 rounded-xl p-3 bg-white">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-blue-600" /> Quick Import Template text
                  </div>
                  
                  <label className="border border-dashed border-slate-300 rounded-lg p-3 bg-slate-50 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-100 transition-colors text-center">
                    {isImporting ? (
                      <div className="flex items-center gap-2 py-1">
                        <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
                        <span className="text-xs font-semibold text-slate-600">Extracting...</span>
                      </div>
                    ) : (
                      <div>
                        <span className="text-xs font-bold text-slate-700 block">Upload Word (.docx) or PDF</span>
                        <span className="text-[9px] text-slate-400">Scans text and auto-creates placeholders</span>
                      </div>
                    )}
                    <input 
                      type="file" 
                      accept=".docx,.pdf" 
                      className="hidden" 
                      disabled={isImporting} 
                      onChange={handleFileUpload} 
                    />
                  </label>

                  {importError && <p className="text-[10px] font-bold text-red-655 mt-1">⚠️ {importError}</p>}
                  {importSuccess && <p className="text-[10px] font-bold text-emerald-655 mt-1">✓ {importSuccess}</p>}
                </div>

                 {/* Textarea Input */}
                 <div>
                   <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-600 mb-1">Template Text Body</label>
                   {isHtmlContent ? (
                     <div className="bg-slate-50 border border-dashed border-slate-350 rounded-xl p-4 text-center space-y-2">
                       <p className="text-[11px] text-slate-500 leading-relaxed">
                         This template contains formatted Word layout content (HTML). Code view is hidden to prevent styling breakages.
                       </p>
                       <button
                         type="button"
                         onClick={openEditorTab}
                         className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-750 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
                       >
                         <Edit2 className="h-3.5 w-3.5" />
                         Edit Document Layout
                       </button>
                     </div>
                   ) : (
                     <textarea
                       name="templateText"
                       rows={8}
                       value={formTemplateText}
                       onChange={(e) => setFormTemplateText(e.target.value)}
                       required
                       className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 font-mono text-xs leading-relaxed"
                     />
                   )}
                 </div>

                {/* Variable Fields Editor */}
                <div className="border border-slate-200 rounded-xl p-3.5 bg-white space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Variables Layout</h4>
                    <button
                      type="button"
                      onClick={addVariableField}
                      className="inline-flex items-center gap-1 text-[9px] font-bold uppercase rounded-lg border border-blue-250 bg-blue-50 px-2 py-0.5 text-blue-700 hover:bg-blue-100"
                    >
                      <Plus className="h-3 w-3" /> Add
                    </button>
                  </div>

                  {variables.length === 0 ? (
                    <p className="text-[10px] text-slate-400 text-center py-2">No variables configured.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {variables.map((field, idx) => (
                        <div key={idx} className="flex gap-1.5 items-center bg-slate-50 p-1.5 rounded-lg border border-slate-200">
                          <input
                            type="text"
                            placeholder="Key"
                            value={field.key}
                            onChange={(e) => updateVariableField(idx, 'key', e.target.value)}
                            className="w-1/4 rounded border border-slate-300 px-1.5 py-0.5 text-xs outline-none focus:border-blue-500 font-mono"
                          />
                          <input
                            type="text"
                            placeholder="Label"
                            value={field.label}
                            onChange={(e) => updateVariableField(idx, 'label', e.target.value)}
                            className="w-1/3 rounded border border-slate-300 px-1.5 py-0.5 text-xs outline-none focus:border-blue-500"
                          />
                          <select
                            value={field.type}
                            onChange={(e) => updateVariableField(idx, 'type', e.target.value as 'text' | 'number' | 'date')}
                            className="w-1/5 rounded border border-slate-300 px-0.5 py-0.5 text-[10px] outline-none focus:border-blue-500 font-semibold"
                          >
                            <option value="text">Text</option>
                            <option value="number">Num</option>
                            <option value="date">Date</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removeVariableField(idx)}
                            className="text-red-500 hover:text-red-700 p-0.5 rounded shrink-0 ml-auto"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700"
                  >
                    <Save className="h-4 w-4" /> Save Format
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingFormat(null)}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {/* Right Column: Live A4 preview editable */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between bg-slate-50 border border-slate-200/80 p-2.5 rounded-xl">
                  <div>
                    <h4 className="font-bold text-slate-700 text-xs">Document Preview</h4>
                    <p className="text-[9px] text-slate-400 mt-0.5">Scroll or zoom · Click &quot;Edit in Full View&quot; to edit</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {/* Zoom controls */}
                    <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-1.5 py-1">
                      <button type="button" onClick={() => setPreviewZoom(z => Math.max(0.2, parseFloat((z - 0.1).toFixed(2))))} className="text-slate-600 hover:text-slate-900 font-bold text-xs w-5 h-5 flex items-center justify-center rounded">−</button>
                      <span className="text-[10px] font-bold text-slate-600 w-9 text-center">{Math.round(previewZoom * 100)}%</span>
                      <button type="button" onClick={() => setPreviewZoom(z => Math.min(1.5, parseFloat((z + 0.1).toFixed(2))))} className="text-slate-600 hover:text-slate-900 font-bold text-xs w-5 h-5 flex items-center justify-center rounded">+</button>
                      <button type="button" onClick={() => setPreviewZoom(0.43)} className="text-[9px] font-bold text-slate-400 hover:text-slate-700 ml-1">Fit</button>
                    </div>
                    <button
                      type="button"
                      onClick={openEditorTab}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 px-2.5 py-1.5 text-[11px] font-bold text-white shadow transition-colors cursor-pointer"
                    >
                      <Edit2 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white shadow transition-colors cursor-pointer"
                    >
                      <Printer className="h-3 w-3" />
                      Print
                    </button>
                  </div>
                </div>

                {/* Scrollable + Zoomable A4 thumbnail */}
                <div
                  className="bg-slate-350 rounded-xl overflow-auto border border-slate-200 shadow-inner"
                  style={{ height: 'calc(100vh - 240px)', minHeight: '680px' }}
                >
                  <div style={{
                    width: `${Math.round(794 * previewZoom)}px`,
                    height: `${Math.round(1122 * previewZoom)}px`,
                    minWidth: '100%',
                    position: 'relative',
                  }}>
                    <div style={{
                      position: 'absolute',
                      top: 0, left: 0,
                      width: '794px',
                      minHeight: '1122px',
                      transform: `scale(${previewZoom})`,
                      transformOrigin: 'top left',
                      fontFamily: "'Times New Roman', Times, serif",
                      fontSize: '13.5pt',
                      lineHeight: '1.6',
                      background: '#fff',
                      backgroundImage: 'linear-gradient(to bottom, #fff 0%, #fff 1118px, #cbd5e1 1118px, #cbd5e1 1122px, #fff 1122px)',
                      backgroundSize: '100% 1122px',
                      padding: '76px',
                      paddingTop: '0',
                      boxSizing: 'border-box',
                      boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                      pointerEvents: 'none',
                      userSelect: 'none',
                    } as React.CSSProperties}>
                      {/* Stamp spacer */}
                      <div style={{
                        height: `${stampSpacing * 3.779}px`,
                        border: '2px dashed #34d399',
                        background: '#f0fdf4',
                        borderRadius: '6px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#047857',
                        marginBottom: '22px',
                        fontFamily: 'sans-serif',
                      }}>
                        <span style={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '10px' }}>Stamp Area</span>
                        <span style={{ fontWeight: 800, fontSize: '13px' }}>{stampSpacing}mm</span>
                      </div>
                      {/* Title */}
                      <div style={{ textAlign: 'center', fontWeight: 'bold', textDecoration: 'underline', textTransform: 'uppercase', fontSize: '16pt', marginBottom: '30px', color: '#111' }}>
                        {formHeader || '[ DOCUMENT TITLE ]'}
                      </div>
                      {/* Body — HTML or plain text */}
                      {isHtmlContent ? (
                        <div dangerouslySetInnerHTML={{ __html: formTemplateText }} style={{ color: '#111', minHeight: '200px' }} />
                      ) : (
                        <div style={{ whiteSpace: 'pre-wrap', textAlign: 'justify', color: '#111', minHeight: '200px' }}>
                          {formTemplateText || '[ Template text will appear here ]'}
                        </div>
                      )}
                      {/* Footer */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '55px', borderTop: '1px solid #ddd', paddingTop: '14px', fontSize: '11pt' }}>
                        <div>
                          <div><strong>Place / ठिकाण:</strong> {variables.find(v => v.key === 'place')?.defaultValue || 'Dhule'}</div>
                          <div><strong>Date / दिनांक:</strong> {variables.find(v => v.key === 'date')?.defaultValue || '___'}</div>
                        </div>
                        <div style={{ borderTop: '1px dotted #000', paddingTop: '6px', minWidth: '120px', textAlign: 'center' }}>
                          Signature of Deponent
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Main Panel Content */}
      {!editingFormat && (
        <div>
          {/* Configured Formats Catalog list */}
          {activeTab === 'list' && (
            <div className="grid gap-4 md:grid-cols-2">
              {formats.length === 0 ? (
                <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                  {"No document formats created in the database yet. Click 'Add Custom Format' to add one."}
                </div>
              ) : (
                formats.map((fmt) => (
                  <article key={fmt.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 flex flex-col justify-between transition hover:shadow-md">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full ${
                            fmt.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {fmt.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {/* Toggle active form */}
                          <form action={toggleFormatAction}>
                            <input type="hidden" name="id" value={fmt.id} />
                            <input type="hidden" name="nextIsActive" value={fmt.isActive ? 'false' : 'true'} />
                            <button
                              type="submit"
                              className={`p-1.5 rounded-lg border transition ${
                                fmt.isActive 
                                  ? 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900' 
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                              title={fmt.isActive ? 'Deactivate format' : 'Activate format'}
                            >
                              {fmt.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </form>

                          {/* Edit trigger */}
                          <button
                            onClick={() => startEdit(fmt)}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            title="Edit template details"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>

                          {/* Delete Form */}
                          <form action={deleteFormatAction} onSubmit={(e) => {
                            if (!confirm('Are you sure you want to delete this document format?')) e.preventDefault();
                          }}>
                            <input type="hidden" name="id" value={fmt.id} />
                            <button
                              type="submit"
                              className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                              title="Delete template"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </form>
                        </div>
                      </div>

                      <h4 className="mt-3 text-base font-bold text-slate-900 flex items-center gap-2">
                        <FileSignature className="h-4.5 w-4.5 text-blue-600 shrink-0" />
                        <span>{fmt.title}</span>
                      </h4>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed font-medium">{fmt.description}</p>
                    </div>

                    <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-500">
                      <span><strong>Header:</strong> {fmt.header} (Spacer: {fmt.stampSpacing || 50}mm)</span>
                      <span>{fmt.templateText.split('\n')[0].substring(0, 30)}...</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* Creation Form Tab */}
          {activeTab === 'create' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                <FileSignature className="h-5 w-5 text-blue-600" /> Create Document Format
              </h3>

              <form action={createFormatAction} className="space-y-4">
                <input type="hidden" name="fieldsJson" value={JSON.stringify(variables)} />
                <input type="hidden" name="stampSpacing" value={stampSpacing} />

                {/* Split Screen Grid */}
                <div className="grid gap-6 lg:grid-cols-12">
                  {/* Left Column: Form inputs */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-600 mb-1">Format Title</label>
                        <input
                          type="text"
                          name="title"
                          value={formTitle}
                          onChange={(e) => setFormTitle(e.target.value)}
                          required
                          placeholder="e.g. Gap Certificate"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-600 mb-1">Stamp Header</label>
                        <input
                          type="text"
                          name="header"
                          value={formHeader}
                          onChange={(e) => setFormHeader(e.target.value)}
                          required
                          placeholder="e.g. AFFIDAVIT FOR EDUCATIONAL GAP"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 font-semibold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-600 mb-1">Description</label>
                      <input
                        type="text"
                        name="description"
                        value={formDescription}
                        onChange={(e) => setFormDescription(e.target.value)}
                        placeholder="Brief outline explaining when this format is used."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                      />
                    </div>

                    {/* Stamp Spacing Slider */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                      <div className="flex justify-between items-center">
                        <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700">Stamp Paper Top Spacing</label>
                        <span className="text-xs font-bold text-emerald-600">{stampSpacing}mm</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="200"
                        value={stampSpacing}
                        onChange={(e) => setStampSpacing(parseInt(e.target.value, 10))}
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                      />
                      <p className="text-[9px] text-slate-500 leading-relaxed">
                        Leaves empty space at the top of the A4 page for printing on physical stamp paper (Adjustable up to 200mm).
                      </p>
                    </div>

                    {/* Document File Uploader */}
                    <div className="grid gap-2 border border-slate-200 rounded-xl p-3 bg-slate-50/20">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-blue-600" /> Quick Import Template text
                      </div>
                      
                      <label className="border border-dashed border-slate-350 rounded-lg p-3 bg-white flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors text-center">
                        {isImporting ? (
                          <div className="flex items-center gap-2 py-1">
                            <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
                            <span className="text-xs font-semibold text-slate-600">Extracting...</span>
                          </div>
                        ) : (
                          <div>
                            <span className="text-xs font-bold text-slate-700 block">Upload Word (.docx) or PDF</span>
                            <span className="text-[9px] text-slate-400">Scans text and auto-creates placeholders</span>
                          </div>
                        )}
                        <input 
                          type="file" 
                          accept=".docx,.pdf" 
                          className="hidden" 
                          disabled={isImporting} 
                          onChange={handleFileUpload} 
                    />
                  </label>

                  {importError && <p className="text-[10px] font-bold text-red-655 mt-1">⚠️ {importError}</p>}
                  {importSuccess && <p className="text-[10px] font-bold text-emerald-655 mt-1">✓ {importSuccess}</p>}
                </div>

                 <div>
                   <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-600 mb-1">Template Text Body</label>
                   {isHtmlContent ? (
                     <div className="bg-slate-50 border border-dashed border-slate-350 rounded-xl p-4 text-center space-y-2">
                       <p className="text-[11px] text-slate-500 leading-relaxed">
                         This template contains formatted Word layout content (HTML). Code view is hidden to prevent styling breakages.
                       </p>
                       <button
                         type="button"
                         onClick={openEditorTab}
                         className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-750 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
                       >
                         <Edit2 className="h-3.5 w-3.5" />
                         Edit Document Layout
                       </button>
                     </div>
                   ) : (
                     <textarea
                       name="templateText"
                       rows={8}
                       value={formTemplateText}
                       onChange={(e) => setFormTemplateText(e.target.value)}
                       required
                       placeholder="Enter template text here..."
                       className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 font-mono text-xs leading-relaxed"
                     />
                   )}
                 </div>

                {/* Variable Fields Editor */}
                <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Variables Layout</h4>
                    <button
                      type="button"
                      onClick={addVariableField}
                      className="inline-flex items-center gap-1 text-[10px] font-bold uppercase rounded-lg border border-blue-200 bg-blue-50 px-2 py-0.5 text-blue-700 hover:bg-blue-100"
                    >
                      <Plus className="h-3 w-3" /> Add Variable
                    </button>
                  </div>

                  {variables.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-2">No variable fields configured.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {variables.map((field, idx) => (
                        <div key={idx} className="flex gap-1.5 items-center bg-white p-1.5 rounded-lg border border-slate-200">
                          <input
                            type="text"
                            placeholder="Key"
                            value={field.key}
                            onChange={(e) => updateVariableField(idx, 'key', e.target.value)}
                            className="w-1/4 rounded border border-slate-300 px-1.5 py-0.5 text-xs outline-none focus:border-blue-500 font-mono"
                          />
                          <input
                            type="text"
                            placeholder="Label"
                            value={field.label}
                            onChange={(e) => updateVariableField(idx, 'label', e.target.value)}
                            className="w-1/3 rounded border border-slate-300 px-1.5 py-0.5 text-xs outline-none focus:border-blue-500"
                          />
                          <select
                            value={field.type}
                            onChange={(e) => updateVariableField(idx, 'type', e.target.value as 'text' | 'number' | 'date')}
                            className="w-1/5 rounded border border-slate-300 px-0.5 py-0.5 text-[10px] outline-none focus:border-blue-500 font-semibold"
                          >
                            <option value="text">Text</option>
                            <option value="number">Num</option>
                            <option value="date">Date</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removeVariableField(idx)}
                            className="text-red-500 hover:text-red-700 p-0.5 rounded shrink-0 ml-auto"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4" /> Create Format
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('list')}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {/* Right Column: Document Preview */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between bg-slate-50 border border-slate-200/80 p-2.5 rounded-xl">
                  <div>
                    <h4 className="font-bold text-slate-700 text-xs">Document Preview</h4>
                    <p className="text-[9px] text-slate-400 mt-0.5">Scroll or zoom · Click &quot;Edit in Full View&quot; to edit</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {/* Zoom controls */}
                    <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-1.5 py-1">
                      <button type="button" onClick={() => setPreviewZoom(z => Math.max(0.2, parseFloat((z - 0.1).toFixed(2))))} className="text-slate-600 hover:text-slate-900 font-bold text-xs w-5 h-5 flex items-center justify-center rounded">−</button>
                      <span className="text-[10px] font-bold text-slate-600 w-9 text-center">{Math.round(previewZoom * 100)}%</span>
                      <button type="button" onClick={() => setPreviewZoom(z => Math.min(1.5, parseFloat((z + 0.1).toFixed(2))))} className="text-slate-600 hover:text-slate-900 font-bold text-xs w-5 h-5 flex items-center justify-center rounded">+</button>
                      <button type="button" onClick={() => setPreviewZoom(0.43)} className="text-[9px] font-bold text-slate-400 hover:text-slate-700 ml-1">Fit</button>
                    </div>
                    <button
                      type="button"
                      onClick={openEditorTab}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 px-2.5 py-1.5 text-[11px] font-bold text-white shadow transition-colors cursor-pointer"
                    >
                      <Edit2 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white shadow transition-colors cursor-pointer"
                    >
                      <Printer className="h-3 w-3" />
                      Print
                    </button>
                  </div>
                </div>

                {/* Scrollable + Zoomable A4 thumbnail */}
                <div
                  className="bg-slate-355 rounded-xl overflow-auto border border-slate-200 shadow-inner"
                  style={{ height: 'calc(100vh - 240px)', minHeight: '680px' }}
                >
                  <div style={{
                    width: `${Math.round(794 * previewZoom)}px`,
                    height: `${Math.round(1122 * previewZoom)}px`,
                    minWidth: '100%',
                    position: 'relative',
                  }}>
                    <div style={{
                      position: 'absolute',
                      top: 0, left: 0,
                      width: '794px',
                      minHeight: '1122px',
                      transform: `scale(${previewZoom})`,
                      transformOrigin: 'top left',
                      fontFamily: "'Times New Roman', Times, serif",
                      fontSize: '13.5pt',
                      lineHeight: '1.6',
                      background: '#fff',
                      backgroundImage: 'linear-gradient(to bottom, #fff 0%, #fff 1118px, #cbd5e1 1118px, #cbd5e1 1122px, #fff 1122px)',
                      backgroundSize: '100% 1122px',
                      padding: '76px',
                      paddingTop: '0',
                      boxSizing: 'border-box',
                      boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                      pointerEvents: 'none',
                      userSelect: 'none',
                    } as React.CSSProperties}>
                      {/* Stamp spacer */}
                      <div style={{
                        height: `${stampSpacing * 3.779}px`,
                        border: '2px dashed #34d399',
                        background: '#f0fdf4',
                        borderRadius: '6px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#047857',
                        marginBottom: '22px',
                        fontFamily: 'sans-serif',
                      }}>
                        <span style={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '10px' }}>Stamp Area</span>
                        <span style={{ fontWeight: 800, fontSize: '13px' }}>{stampSpacing}mm</span>
                      </div>
                      {/* Title */}
                      <div style={{ textAlign: 'center', fontWeight: 'bold', textDecoration: 'underline', textTransform: 'uppercase', fontSize: '16pt', marginBottom: '30px', color: '#111' }}>
                        {formHeader || '[ DOCUMENT TITLE ]'}
                      </div>
                      {/* Body — HTML or plain text */}
                      {isHtmlContent ? (
                        <div dangerouslySetInnerHTML={{ __html: formTemplateText }} style={{ color: '#111', minHeight: '200px' }} />
                      ) : (
                        <div style={{ whiteSpace: 'pre-wrap', textAlign: 'justify', color: '#111', minHeight: '200px' }}>
                          {formTemplateText || '[ Template text will appear here ]'}
                        </div>
                      )}
                      {/* Footer */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '55px', borderTop: '1px solid #ddd', paddingTop: '14px', fontSize: '11pt' }}>
                        <div>
                          <div><strong>Place / ठिकाण:</strong> {variables.find(v => v.key === 'place')?.defaultValue || 'Dhule'}</div>
                          <div><strong>Date / दिनांक:</strong> {variables.find(v => v.key === 'date')?.defaultValue || '___'}</div>
                        </div>
                        <div style={{ borderTop: '1px dotted #000', paddingTop: '6px', minWidth: '120px', textAlign: 'center' }}>
                          Signature of Deponent
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  )}
</div>
  );
}
