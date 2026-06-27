import { PdfCompressTool } from '@/components/dashboard/agent/pdf-compress-tool';
import { ToolPageShell } from '@/components/dashboard/agent/tool-page-shell';

export default function PdfCompressToolPage() {
  return (
    <ToolPageShell
      eyebrow="Utility Tools"
      title="PDF Compression & Optimizer"
      description="Compress PDF documents and scanned images directly in your browser to meet official portal upload size limits."
      privacyNote="Files are processed entirely inside your browser and are never uploaded to any external server."
    >
      <PdfCompressTool />
    </ToolPageShell>
  );
}
