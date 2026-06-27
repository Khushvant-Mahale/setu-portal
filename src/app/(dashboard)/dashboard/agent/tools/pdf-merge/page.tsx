import { PdfMergeTool } from '@/components/dashboard/agent/pdf-merge-tool';
import { ToolPageShell } from '@/components/dashboard/agent/tool-page-shell';

export default function PdfMergeToolPage() {
  return (
    <ToolPageShell
      eyebrow="Utility Tools"
      title="PDF & Document Merger"
      description="Merge multiple PDF files and scanned image documents into a single, organized PDF file directly in your browser."
      privacyNote="Files are processed entirely inside your browser and are never uploaded to any external server."
    >
      <PdfMergeTool />
    </ToolPageShell>
  );
}
